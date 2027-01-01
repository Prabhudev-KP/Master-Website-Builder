import {tenantEndpoint,tenantLimits,tenantOriginAllowed,tenantRoles,type Principal,type Membership} from '../../../packages/tenant/policy.ts';
import {parseProject} from '../../../packages/schema/index.ts';
import type {DraftSummary,TenantDraft,TenantRecovery} from '../../../packages/tenant/policy.ts';
export async function tenantRequest(path:string,token:string,method:'GET'|'POST'|'PUT',signal:AbortSignal,body?:unknown):Promise<unknown>{
 if(!tenantOriginAllowed(window.location.origin,window.top===window))throw Error('Live fixture worker requires the top-level local builder.');
 if(!/^[a-f0-9]{64}$/.test(token))throw Error('Enter a temporary worker test token.');
 if(!/^\/v1\/(session(?:\/logout)?|tenants\/[a-z][a-z0-9-]{0,63}\/(?:drafts(?:\/draft-[a-f0-9-]{36})?|recovery(?:\/restore)?))$/.test(path))throw Error('Invalid worker route.');
 const headers:Record<string,string>={Authorization:'Bearer '+token};if(body!==undefined)headers['Content-Type']='application/json';
 const deadline=AbortSignal.any([signal,AbortSignal.timeout(10000)]);
 const response=await fetch(tenantEndpoint+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:deadline});
 if(!/^application\/json(?:;|$)/i.test(response.headers.get('content-type')??'')||!response.body)throw Error('Unexpected local worker response.');
 const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let raw='',size=0;
 const cancel=()=>{void reader.cancel().catch(()=>{});};deadline.addEventListener('abort',cancel,{once:true});
 try{for(;;){deadline.throwIfAborted();const {value,done}=await reader.read();deadline.throwIfAborted();if(done)break;size+=value.byteLength;if(size>tenantLimits.requestBytes+64_000)throw Error('Worker response exceeds the local size limit.');raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}
 finally{deadline.removeEventListener('abort',cancel);cancel();reader.releaseLock();}
 const data:unknown=JSON.parse(raw);if(!response.ok){const msg=data&&typeof data==='object'&&'error' in data&&typeof data.error==='string'?data.error.slice(0,200):'Local request failed.';throw Error(response.status+' · '+msg);}return data;
}
function record(value:unknown):Record<string,unknown>{if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Unexpected worker data.');return value as Record<string,unknown>;}
export function readPrincipal(value:unknown):Principal{
 const p=record(value);if(typeof p.id!=='string'||!Array.isArray(p.memberships)||p.memberships.length>12)throw Error('Invalid test session response.');
 const memberships:Membership[]=p.memberships.map(value=>{const m=record(value);if(typeof m.tenantId!=='string'||!/^[a-z][a-z0-9-]{0,63}$/.test(m.tenantId)||typeof m.role!=='string'||!tenantRoles.includes(m.role as Membership['role']))throw Error('Invalid membership response.');return {tenantId:m.tenantId,role:m.role as Membership['role']};});
 return {id:p.id,memberships,...(p.platformRole==='platform-owner'||p.platformRole==='catalogue-maintainer'?{platformRole:p.platformRole}:{})};
}
function readSummary(value:unknown):DraftSummary{
 const d=record(value);if(typeof d.id!=='string'||!/^draft-[a-f0-9-]{36}$/.test(d.id)||typeof d.title!=='string'||typeof d.revision!=='number'||!Number.isSafeInteger(d.revision)||d.revision<0||typeof d.updatedAt!=='string')throw Error('Invalid draft summary.');
 return {id:d.id,title:d.title,revision:d.revision,updatedAt:d.updatedAt};
}
export function readDrafts(value:unknown):DraftSummary[]{const r=record(value);if(!Array.isArray(r.drafts)||r.drafts.length>tenantLimits.draftsPerTenant)throw Error('Invalid drafts response.');return r.drafts.map(readSummary);}
export function readDraft(value:unknown):TenantDraft{const r=record(value),summary=readSummary(r),project=parseProject(r.project);if(project.projectId!==summary.id||project.revision!==summary.revision)throw Error('Draft identity mismatch.');return {...summary,project};}
export function readRecovery(value:unknown,tenant:string):TenantRecovery{
 const r=record(value);if(r.format!=='mwb-tenant-recovery'||r.version!==1||r.tenantId!==tenant||typeof r.exportedAt!=='string'||!Array.isArray(r.projects)||r.projects.length>tenantLimits.draftsPerTenant)throw Error('Invalid recovery bundle.');
 return {format:r.format,version:r.version,tenantId:tenant,exportedAt:r.exportedAt,projects:r.projects.map(parseProject)};
}
