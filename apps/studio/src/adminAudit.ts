import {z} from 'zod';
export const adminAuditKey='mwb-admin-audit-v1';
export const auditLimit=200;
export const auditActions=['save-draft','preview-test','approve','publish','retire','rollback','emergency-disable','recover','remove-draft','register-manifest','migrate-copy'] as const;
const id=z.string().regex(/^[a-zA-Z0-9-]{1,80}$/);
const auditEvent=z.strictObject({action:z.enum(auditActions),target:id,version:z.union([z.number().int().min(1).max(100),z.string().regex(/^\d{1,10}\.\d{1,10}\.\d{1,10}$/)]),time:z.string().datetime(),sourceVersion:z.number().int().min(1).max(100).optional()}).refine(e=>e.action==='register-manifest'?typeof e.version==='string'&&e.sourceVersion===undefined:typeof e.version==='number'&&(e.action==='migrate-copy'?e.sourceVersion!==undefined:e.sourceVersion===undefined));
const logSchema=z.array(auditEvent).max(auditLimit);
export type AuditEvent=z.infer<typeof auditEvent>;
export type AuditInput=Omit<AuditEvent,'time'>;
type StorageLike=Pick<Storage,'getItem'|'setItem'>;
export function readAdminAudit(storage:Pick<Storage,'getItem'>):AuditEvent[]{
 const raw=storage.getItem(adminAuditKey);if(raw===null)return [];
 if(raw.length>150000)throw Error('Audit data exceeds its supported size.');
 try{return logSchema.parse(JSON.parse(raw));}catch{throw Error('Audit data could not be validated; it has not been overwritten.');}
}
export function appendAdminAudit(storage:StorageLike,input:AuditInput,now=new Date()):boolean{
 try{const rows=readAdminAudit(storage);const event=auditEvent.parse({...input,time:now.toISOString()});storage.setItem(adminAuditKey,JSON.stringify([...rows,event].slice(-auditLimit)));return true;}catch{return false;}
}
export const auditChanged='mwb-admin-audit-changed';
export function recordAudit(input:AuditInput):string{
 let ok=false;try{ok=appendAdminAudit(localStorage,input);}catch{/* storage access can be denied */}
 window.dispatchEvent(new CustomEvent(auditChanged,{detail:ok}));
 return ok?'':' Change saved, but the local audit record could not be written.';
}
