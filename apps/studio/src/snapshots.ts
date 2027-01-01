import {validateProject,type WorkspaceProject} from './projects.ts';
import {pageList,siteOf} from './pages.ts';
export const snapshotLimit=10;
export const snapshotBudget=30_000_000;
export type ProjectSnapshot={id:string;name:string;createdAt:number;project:WorkspaceProject};
export function validateSnapshots(input:unknown,projectId:string):ProjectSnapshot[]{
 if(!Array.isArray(input)||input.length>snapshotLimit)throw new Error('Invalid snapshot list');
 const records=input.map((raw:unknown)=>{
  if(!raw||typeof raw!=='object')throw new Error('Invalid snapshot');
  const s=raw as ProjectSnapshot;
  if(typeof s.id!=='string'||!s.id||s.id.length>120||typeof s.name!=='string'||!s.name.trim()||s.name.length>100||!Number.isSafeInteger(s.createdAt)||s.createdAt<0)throw new Error('Invalid snapshot metadata');
  const project=validateProject(s.project);if(project.id!==projectId)throw new Error('Snapshot belongs to a different project');
  return {id:s.id,name:s.name.trim(),createdAt:s.createdAt,project};
 });
 if(new Set(records.map(s=>s.id)).size!==records.length)throw new Error('Duplicate snapshot ID');
 if(new TextEncoder().encode(JSON.stringify(records)).length>snapshotBudget)throw new Error('Snapshot storage limit reached. Download or delete an older snapshot first.');
 return records;
}
export function appendSnapshot(list:ProjectSnapshot[],project:WorkspaceProject,name:string,now=Date.now()){
 if(list.length>=snapshotLimit)throw new Error('Save up to 10 snapshots per project. Delete an older snapshot first.');
 return validateSnapshots([...list,{id:crypto.randomUUID(),name:name.trim(),createdAt:now,project:validateProject(project)}],project.id);
}
export function restoreSnapshot(current:WorkspaceProject,snapshot:ProjectSnapshot,now=Date.now()){
 if(current.id!==snapshot.project.id)throw new Error('Snapshot belongs to a different project');
 return validateProject({...snapshot.project,id:current.id,updated:Math.max(current.updated+1,now)});
}
export function compareSnapshots(before:WorkspaceProject,after:WorkspaceProject){
 const a=pageList(before),b=pageList(after),routes=[...new Set([...a.map(p=>p.path),...b.map(p=>p.path)])];
 const same=(x:unknown,y:unknown)=>JSON.stringify(x)===JSON.stringify(y);
 return {pages:routes.map(path=>{const x=a.find(p=>p.path===path),y=b.find(p=>p.path===path);return {path,before:x?.id,after:y?.id,state:!x?'Added':!y?'Removed':same(x,y)?'Unchanged':'Changed'};}),brand:!same(before.brand,after.brand),layout:!same(siteOf(before).layout,siteOf(after).layout),media:!same(before.media??[],after.media??[]),fonts:!same(before.fonts??[],after.fonts??[]),options:!same(before.exportOptions,after.exportOptions),projectSettings:!same([before.projectName,before.locale,siteOf(before).origin,before.paragraphStyles,before.sectionLinks],[after.projectName,after.locale,siteOf(after).origin,after.paragraphStyles,after.sectionLinks])};
}
