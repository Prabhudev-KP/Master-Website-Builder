import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {request as httpRequest} from 'node:http';
import {cafe,portfolio} from '../fixtures/projects.ts';
import {fixturePrincipals,tenantAccess,tenantActions,tenantLimits,tenantRoles,roleAllows,type Principal,type TenantDraftBackend,type TenantSessionProvider} from '../packages/tenant/policy.ts';
import {TenantStore,TenantFault} from '../packages/tenant/store.ts';
import {TenantSessions} from '../packages/tenant/sessions.ts';
import {createTenantWorker} from '../packages/tenant/worker.ts';
const [owner,editor,publisher,operator,beta,platform]=fixturePrincipals as [Principal,Principal,Principal,Principal,Principal,Principal];
function status(code:number){return (err:unknown)=>err instanceof TenantFault&&err.status===code;}
test('tenant role matrix denies all cross-tenant access and gives platform administration no tenant access',()=>{
 const permissions=[6,4,2,0];for(const [i,role] of tenantRoles.entries())assert.equal(tenantActions.filter(a=>roleAllows(role,a)).length,permissions[i]);
 for(const p of [owner,editor,publisher,operator])for(const a of tenantActions)assert.equal(tenantAccess(p,'beta',a),'not-found');
 for(const a of tenantActions){assert.equal(tenantAccess(platform,'alpha',a),'not-found');assert.equal(tenantAccess(beta,'alpha',a),'not-found');}
 assert.equal(tenantAccess({...editor,memberships:[...editor.memberships,{tenantId:'alpha',role:'owner'}]},'alpha','draft:read'),'not-found');
 assert.equal(tenantAccess({...editor,memberships:[...editor.memberships,{tenantId:'beta',role:'operator'}]},'beta','draft:read'),'forbidden');
});
test('temporary server-issued sessions expire, revoke and do not trust mutated response memberships',()=>{
 let now=0;const sessions=new TenantSessions(fixturePrincipals,()=>now),token=sessions.issue(editor.id),another=sessions.issue(owner.id);
 assert.match(token,/^[a-f0-9]{64}$/);assert.notEqual(token,another);assert.equal(sessions.authenticate('x'),null);assert.throws(()=>sessions.issue('unknown'));
 const p=sessions.authenticate(token)!;p.memberships[0]!.role='owner';assert.equal(sessions.authenticate(token)!.memberships[0]!.role,'editor');
 sessions.revoke(another);assert.equal(sessions.authenticate(another),null);now=tenantLimits.sessionMs;assert.equal(sessions.authenticate(token),null);
});
test('protected draft CRUD scopes tenant and object IDs, assigns server identities and denies stale revisions',()=>{
 const store=new TenantStore();try{
  const a=store.create(editor,'alpha',portfolio),b=store.create(beta,'beta',cafe);assert.notEqual(a.id,portfolio.projectId);assert.equal(a.project.projectId,a.id);assert.equal(a.project.revision,0);
  assert.deepEqual(store.list(owner,'alpha').map(x=>x.id),[a.id]);assert.equal('project' in store.list(owner,'alpha')[0]!,false);
  assert.equal(store.read(publisher,'alpha',a.id).title,portfolio.title);
  for(const p of [owner,editor,publisher])assert.throws(()=>store.read(p,'beta',b.id),status(404));
  assert.throws(()=>store.read(owner,'alpha',b.id),status(404));assert.throws(()=>store.update(owner,'alpha',b.id,0,cafe),status(404));
  assert.throws(()=>store.create(publisher,'alpha',portfolio),status(403));assert.throws(()=>store.list(operator,'alpha'),status(403));assert.throws(()=>store.list(platform,'alpha'),status(404));
  const updated=store.update(editor,'alpha',a.id,0,{...a.project,title:'Revised original',projectId:b.id,revision:99});
  assert.equal(updated.project.projectId,a.id);assert.equal(updated.project.revision,1);assert.equal(updated.title,'Revised original');assert.throws(()=>store.update(editor,'alpha',a.id,0,a.project),status(409));assert.equal(store.read(beta,'beta',b.id).title,cafe.title);
  assert.throws(()=>store.create(owner,'alpha',{...portfolio,extra:'unknown'}),status(400));assert.throws(()=>store.create(owner,'alpha',{...portfolio,title:'x'.repeat(tenantLimits.draftBytes)}),status(400));
 }finally{store.close();}
});
test('private recovery only lets tenant owners restore validated same-tenant copies atomically; persistence survives reopening',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'mwb-tenant-'));const db=join(dir,'tenant.db');let store=new TenantStore(db);
 try{
  const a=store.create(owner,'alpha',portfolio),b=store.create(beta,'beta',cafe);
  const backup=store.recovery(owner,'alpha');assert.deepEqual(backup.projects.map(p=>p.projectId),[a.id]);assert.doesNotMatch(JSON.stringify(backup),new RegExp(b.id));
  for(const p of [editor,publisher,operator]){assert.throws(()=>store.recovery(p,'alpha'),status(403));assert.throws(()=>store.restore(p,'alpha',backup),status(403));}
  assert.throws(()=>store.restore(beta,'beta',backup),status(400));assert.throws(()=>store.restore(owner,'alpha',{...backup,projects:[a.project,{invalid:true}]}),status(400));assert.equal(store.list(owner,'alpha').length,1);
  const [copy]=store.restore(owner,'alpha',backup);assert.notEqual(copy!.id,a.id);assert.equal(copy!.revision,0);assert.equal(store.read(owner,'alpha',copy!.id).title,a.title);
  const before=store.list(owner,'alpha');assert.throws(()=>store.restore(owner,'alpha',{...backup,projects:Array(tenantLimits.draftsPerTenant).fill(a.project)}),status(409));assert.deepEqual(store.list(owner,'alpha'),before);
  store.close();store=new TenantStore(db);assert.deepEqual(store.list(owner,'alpha'),before);assert.equal(store.read(beta,'beta',b.id).title,cafe.title);
 }finally{store.close();await rm(dir,{recursive:true,force:true});}
});
test('real loopback worker authenticates sessions, enforces cross-tenant and role denial, revision and private recovery',async()=>{
 const port=47832,store=new TenantStore(),sessions=new TenantSessions(fixturePrincipals),ownerToken=sessions.issue(owner.id),editorToken=sessions.issue(editor.id),publisherToken=sessions.issue(publisher.id),betaToken=sessions.issue(beta.id);
 // An asynchronous adapter uses the same contracts; no HTTP change is needed.
 const backend:TenantDraftBackend={list:async(...args)=>store.list(...args),read:async(...args)=>store.read(...args),create:async(...args)=>store.create(...args),update:async(...args)=>store.update(...args),recovery:async(...args)=>store.recovery(...args),restore:async(...args)=>store.restore(...args)};
 const identity:TenantSessionProvider={authenticate:async token=>sessions.authenticate(token),revoke:async token=>sessions.revoke(token)};
 const server=createTenantWorker(backend,identity,port);await new Promise<void>((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',ok);});
 const base='http://127.0.0.1:'+port,origin='http://127.0.0.1:5173';
 const call=(path:string,token:string,method='GET',body?:unknown,overrideOrigin=origin)=>fetch(base+path,{method,headers:{Origin:overrideOrigin,Authorization:'Bearer '+token,...(body!==undefined?{'Content-Type':'application/json'}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 try{
  assert.equal((await call('/v1/session',ownerToken,'GET',undefined,'https://invalid.example')).status,403);assert.equal((await call('/v1/session','0'.repeat(64))).status,401);
  const badHost=await new Promise<number>((ok,fail)=>{const req=httpRequest(base+'/v1/session',{headers:{Host:'attacker.invalid',Origin:origin,Authorization:'Bearer '+ownerToken}},res=>{res.resume();ok(res.statusCode??0);});req.once('error',fail);req.end();});assert.equal(badHost,404);
  const login=await call('/v1/session',editorToken);assert.equal(login.status,200);assert.equal(login.headers.get('cache-control'),'no-store');assert.equal(login.headers.get('access-control-allow-origin'),origin);assert.equal(login.headers.get('access-control-allow-credentials'),null);assert.equal((await login.json() as Principal).memberships[0]!.role,'editor');
  const forbidden=await call('/v1/tenants/beta/drafts',editorToken,'POST',{project:cafe,role:'owner'});assert.equal(forbidden.status,404);
  assert.equal((await call('/v1/tenants/alpha/drafts',editorToken,'POST',{project:portfolio,role:'owner'})).status,400);
  const a=await call('/v1/tenants/alpha/drafts',editorToken,'POST',{project:portfolio});assert.equal(a.status,201);const draft=await a.json() as {id:string;project:typeof portfolio};
  assert.equal((await call('/v1/tenants/beta/drafts/'+draft.id,betaToken)).status,404);assert.equal((await call('/v1/tenants/alpha/drafts',betaToken)).status,404);assert.equal((await call('/v1/tenants/alpha/drafts',publisherToken,'POST',{project:portfolio})).status,403);
  assert.equal((await call('/v1/tenants/alpha/drafts/'+draft.id,editorToken,'PUT',{project:{...draft.project,title:'Edited title'},expectedRevision:0})).status,200);assert.equal((await call('/v1/tenants/alpha/drafts/'+draft.id,editorToken,'PUT',{project:portfolio,expectedRevision:0})).status,409);
  assert.equal((await call('/v1/tenants/alpha/recovery',editorToken)).status,403);const recovery=await call('/v1/tenants/alpha/recovery',ownerToken);assert.equal(recovery.status,200);const bundle=await recovery.json();assert.equal((await call('/v1/tenants/beta/recovery/restore',betaToken,'POST',{bundle})).status,400);assert.equal((await call('/v1/tenants/alpha/recovery/restore',ownerToken,'POST',{bundle})).status,201);
  assert.equal((await call('/v1/session/logout',editorToken,'POST')).status,200);assert.equal((await call('/v1/session',editorToken)).status,401);
 }finally{await new Promise<void>(ok=>server.close(()=>ok()));store.close();}
});
