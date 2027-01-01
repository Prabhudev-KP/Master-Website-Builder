// Local SQLite adapter. All public data operations take a server-authenticated
// principal, perform tenant authorization, and scope SQL by tenant and object ID.
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {parseProject,type Project} from '../schema/index.ts';
import {TenantFault,requireTenantPermission,tenantLimits,type Principal,type DraftSummary,type TenantDraft,type TenantRecovery,type TenantDraftBackend} from './policy.ts';
export {TenantFault} from './policy.ts';
type Row={id:string;title:string;revision:number;updated_at:string;payload:string};
const summary=(row:Row):DraftSummary=>({id:row.id,title:row.title,revision:row.revision,updatedAt:row.updated_at});
function validPayload(input:unknown):Project{
 try{const raw=JSON.stringify(input);if(!raw||Buffer.byteLength(raw)>tenantLimits.draftBytes)throw Error();const project=parseProject(input);if(Buffer.byteLength(JSON.stringify(project))>tenantLimits.draftBytes)throw Error();return project;}catch{throw new TenantFault(400,'Invalid or oversized portable draft (256 KB maximum).');}
}
export class TenantStore implements TenantDraftBackend{
 readonly #db:DatabaseSync;
 constructor(path=':memory:'){
  this.#db=new DatabaseSync(path);
  this.#db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS tenant_drafts (tenant_id TEXT NOT NULL,id TEXT NOT NULL,title TEXT NOT NULL,revision INTEGER NOT NULL CHECK(revision>=0),updated_at TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(tenant_id,id)) STRICT;');
 }
 close(){this.#db.close();}
 #transaction<T>(action:()=>T):T{this.#db.exec('BEGIN IMMEDIATE');try{const result=action();this.#db.exec('COMMIT');return result;}catch(e){this.#db.exec('ROLLBACK');throw e;}}
 #rows(tenant:string):Row[]{return this.#db.prepare('SELECT id,title,revision,updated_at,payload FROM tenant_drafts WHERE tenant_id=? ORDER BY id').all(tenant) as unknown as Row[];}
 #row(tenant:string,id:string):Row{const row=this.#db.prepare('SELECT id,title,revision,updated_at,payload FROM tenant_drafts WHERE tenant_id=? AND id=?').get(tenant,id) as unknown as Row|undefined;if(!row)throw new TenantFault(404,'Resource not found.');return row;}
 #insert(tenant:string,project:Project):TenantDraft{
  const id='draft-'+randomUUID(),updatedAt=new Date().toISOString(),normalized=validPayload({...project,projectId:id,revision:0});
  this.#db.prepare('INSERT INTO tenant_drafts(tenant_id,id,title,revision,updated_at,payload) VALUES(?,?,?,?,?,?)').run(tenant,id,normalized.title,0,updatedAt,JSON.stringify(normalized));
  return {id,title:normalized.title,revision:0,updatedAt,project:normalized};
 }
 #capacity(tenant:string,add:number){const r=this.#db.prepare('SELECT count(*) AS n FROM tenant_drafts WHERE tenant_id=?').get(tenant) as {n:number};if(r.n+add>tenantLimits.draftsPerTenant)throw new TenantFault(409,'Tenant draft limit reached.');}
 list(p:Principal,t:string):DraftSummary[]{requireTenantPermission(p,t,'draft:list');return this.#rows(t).map(summary);}
 read(p:Principal,t:string,id:string):TenantDraft{requireTenantPermission(p,t,'draft:read');const row=this.#row(t,id);return {...summary(row),project:validPayload(JSON.parse(row.payload))};}
 create(p:Principal,t:string,input:unknown):TenantDraft{
  requireTenantPermission(p,t,'draft:create');const project=validPayload(input);return this.#transaction(()=>{this.#capacity(t,1);return this.#insert(t,project);});
 }
 update(p:Principal,t:string,id:string,expectedRevision:number,input:unknown):TenantDraft{
  requireTenantPermission(p,t,'draft:update');if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0)throw new TenantFault(400,'Valid expected revision required.');
  const candidate=validPayload(input);
  return this.#transaction(()=>{
   const row=this.#row(t,id);if(row.revision!==expectedRevision)throw new TenantFault(409,'Draft revision changed; reload before updating.');
   const project=validPayload({...candidate,projectId:id,revision:expectedRevision+1}),updatedAt=new Date().toISOString();
   const result=this.#db.prepare('UPDATE tenant_drafts SET title=?,revision=?,updated_at=?,payload=? WHERE tenant_id=? AND id=? AND revision=?').run(project.title,project.revision,updatedAt,JSON.stringify(project),t,id,expectedRevision);
   if(result.changes!==1)throw new TenantFault(409,'Draft revision changed; reload before updating.');
   return {id,title:project.title,revision:project.revision,updatedAt,project};
  });
 }
 recovery(p:Principal,t:string):TenantRecovery{
  requireTenantPermission(p,t,'recovery:export');return {format:'mwb-tenant-recovery',version:1,tenantId:t,exportedAt:new Date().toISOString(),projects:this.#rows(t).map(row=>validPayload(JSON.parse(row.payload)))};
 }
 restore(p:Principal,t:string,input:unknown):DraftSummary[]{
  requireTenantPermission(p,t,'recovery:restore');
  if(!input||typeof input!=='object'||Array.isArray(input))throw new TenantFault(400,'Invalid recovery bundle.');
  const b=input as Partial<TenantRecovery>;
  if(Object.keys(b).sort().join(',')!=='exportedAt,format,projects,tenantId,version'||b.format!=='mwb-tenant-recovery'||b.version!==1||b.tenantId!==t||typeof b.exportedAt!=='string'||!Number.isFinite(Date.parse(b.exportedAt))||!Array.isArray(b.projects)||b.projects.length>tenantLimits.draftsPerTenant)throw new TenantFault(400,'Invalid or different-tenant recovery bundle.');
  const projects=b.projects.map(validPayload);
  return this.#transaction(()=>{this.#capacity(t,projects.length);return projects.map(project=>{const draft=this.#insert(t,project);return {id:draft.id,title:draft.title,revision:draft.revision,updatedAt:draft.updatedAt};});});
 }
}
