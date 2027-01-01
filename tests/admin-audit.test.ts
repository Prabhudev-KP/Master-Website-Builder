import {test} from 'node:test';
import assert from 'node:assert/strict';
import {appendAdminAudit,readAdminAudit,adminAuditKey,auditLimit,type AuditInput} from '../apps/studio/src/adminAudit.ts';
import {saveCatalogueRevision,transitionCatalogue,readCatalogue,type CatalogueDraft} from '../apps/studio/src/adminCatalogue.ts';
function memory(){const values=new Map<string,string>();return {getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>{values.set(k,v);}};}
const event:AuditInput={action:'save-draft',target:'bakery',version:1};
test('audit log records only bounded validated metadata and expires the oldest event',()=>{
 const s=memory();for(let i=0;i<=auditLimit;i++)assert.ok(appendAdminAudit(s,event,new Date(i*1000)));
 const rows=readAdminAudit(s);assert.equal(rows.length,auditLimit);assert.equal(rows[0]!.time,new Date(1000).toISOString());
 const raw=s.getItem(adminAuditKey);assert.equal(appendAdminAudit(s,{...event,privateName:'secret'} as AuditInput),false);assert.equal(s.getItem(adminAuditKey),raw);
 assert.ok(appendAdminAudit(s,{action:'register-manifest',target:'plugin',version:'1.0.0'}));assert.ok(appendAdminAudit(s,{action:'migrate-copy',target:'bakery',version:2,sourceVersion:1}));
 assert.equal(appendAdminAudit(s,{action:'migrate-copy',target:'bakery',version:2}),false);
});
test('corrupt or unavailable audit is not overwritten and does not reverse saved catalogue changes',()=>{
 const s=memory();s.setItem(adminAuditKey,'corrupt');
 assert.throws(()=>readAdminAudit(s),/not been overwritten/);assert.equal(appendAdminAudit(s,event),false);assert.equal(s.getItem(adminAuditKey),'corrupt');
 const draft:CatalogueDraft={category:'Food',subtype:'Private name',preset:'Private preset',sections:['hero'],options:{basket:false,message:false}};
 let rows=saveCatalogueRevision(s,[],draft,'bakery');assert.equal(appendAdminAudit(s,event),false);
 rows=transitionCatalogue(s,rows,{id:'bakery',version:1},'preview-test');
 assert.equal(appendAdminAudit(s,{...event,action:'preview-test'}),false);assert.deepEqual(readCatalogue(s),rows);
 assert.equal(appendAdminAudit({getItem:()=>null,setItem:()=>{throw Error('quota');}},event),false);
});
