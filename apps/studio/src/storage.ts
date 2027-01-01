import {referencesForProjects} from './catalogueImpact.ts';
import {appendSnapshot,restoreSnapshot,validateSnapshots,type ProjectSnapshot} from './snapshots.ts';
import {emptyLibrary,validateLibrary,type ReuseLibrary} from './reuse.ts';
import {loadProjects,validateProject,validateProjects} from './projects.ts';
import type {WorkspaceProject} from './projects.ts';

export const databaseName='mwb-workspace';
const schemaVersion=1;
const migrationKey='legacy-import-v1';
export const backupLimit=50_000_000;
export type WorkspaceBackup={format:'mwb-workspace-backup';version:1;createdAt:string;projects:WorkspaceProject[]};

export function makeBackup(projects:WorkspaceProject[]):WorkspaceBackup{
  return {format:'mwb-workspace-backup',version:1,createdAt:new Date().toISOString(),projects:validateProjects(projects)};
}
export function parseBackup(input:unknown):WorkspaceProject[]{
  if(!input||typeof input!=='object')throw new Error('Invalid workspace backup');
  const b=input as WorkspaceBackup;
  if(b.format!=='mwb-workspace-backup'||b.version!==1)throw new Error('Unsupported workspace backup version');
  if(typeof b.createdAt!=='string'||!Number.isFinite(Date.parse(b.createdAt)))throw new Error('Invalid backup date');
  return validateProjects(b.projects);
}
export function copyProject(p:WorkspaceProject):WorkspaceProject{
  return validateProject({...p,id:crypto.randomUUID(),updated:Date.now()});
}
function request<T>(r:IDBRequest<T>):Promise<T>{
  return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error??new Error('Database request failed'));});
}
function completion(tx:IDBTransaction):Promise<void>{
  return new Promise((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error??new Error('Storage transaction aborted'));tx.onerror=()=>reject(tx.error??new Error('Storage transaction failed'));});
}
function openDatabase():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open(databaseName,schemaVersion);
    let blocked=false;
    r.onblocked=()=>{blocked=true;reject(new Error('Database upgrade blocked. Close other builder tabs and retry.'));};
    r.onupgradeneeded=()=>{const db=r.result;if(!db.objectStoreNames.contains('projects'))db.createObjectStore('projects',{keyPath:'id'});if(!db.objectStoreNames.contains('meta'))db.createObjectStore('meta');};
    r.onerror=()=>reject(r.error??new Error('Cannot open local database'));
    r.onsuccess=()=>{const db=r.result;if(blocked){db.close();return;}db.onversionchange=()=>db.close();resolve(db);};
  });
}
export class StorageConflict extends Error{
  constructor(){super('This project changed in another tab. Your edits are in memory; download a backup or duplicate the project.');this.name='StorageConflict';}
}
export function storageMessage(e:unknown){
  if(e instanceof DOMException&&e.name==='QuotaExceededError')return 'Browser storage is full. Download a workspace backup, free space, then retry.';
  return e instanceof Error?e.message:'Local storage is unavailable. Download a workspace backup to keep your changes.';
}
export class WorkspaceStore{
  private db:IDBDatabase;
  constructor(db:IDBDatabase){this.db=db;}
  close(){this.db.close();}
  async list():Promise<WorkspaceProject[]>{
    const tx=this.db.transaction('projects','readonly');const done=completion(tx);
    const [rows]=await Promise.all([request(tx.objectStore('projects').getAll()),done]);
    return validateProjects(rows).sort((a,b)=>b.updated-a.updated);
  }
  async catalogueReferences(){
    const tx=this.db.transaction(['projects','meta'],'readonly'),done=completion(tx);
    const projects=validateProjects(await request(tx.objectStore('projects').getAll())),meta=tx.objectStore('meta');
    const snapshots=(await Promise.all(projects.map(async p=>validateSnapshots((await request(meta.get('snapshots:'+p.id)))??[],p.id)))).flat();
    await done;return referencesForProjects(projects,snapshots);
  }
  async addMigrationCopy(sourceId:string,expected:number,candidate:WorkspaceProject){
    if(candidate.id!==sourceId)throw Error('Migration candidate belongs to another project.');
    const copy=copyProject({...candidate,archived:false}),tx=this.db.transaction('projects','readwrite'),done=completion(tx),store=tx.objectStore('projects');
    try{const source=await request(store.get(sourceId)) as WorkspaceProject|undefined;
      if(!source||source.updated!==expected||source.archived)throw new StorageConflict();
      if(await request(store.count())>=500)throw new Error('Workspace can hold up to 500 projects.');
      await request(store.add(copy));await done;return copy;
    }catch(e){try{tx.abort();}catch{/* completed */}await done.catch(()=>{});throw e;}
  }
  async readSnapshots(id:string):Promise<ProjectSnapshot[]>{
    const tx=this.db.transaction('meta','readonly'),done=completion(tx);
    const [value]=await Promise.all([request(tx.objectStore('meta').get('snapshots:'+id)),done]);return validateSnapshots(value??[],id);
  }
  async editSnapshots(id:string,expected:number,action:{kind:'create';name:string}|{kind:'delete'|'restore';snapshotId:string}){
    const tx=this.db.transaction(['projects','meta'],'readwrite'),done=completion(tx),projects=tx.objectStore('projects'),meta=tx.objectStore('meta'),key='snapshots:'+id;
    try{
      const current=await request(projects.get(id)) as WorkspaceProject|undefined;
      if(!current||current.updated!==expected)throw new StorageConflict();
      let snapshots=validateSnapshots((await request(meta.get(key)))??[],id);let project:WorkspaceProject|undefined;
      if(action.kind==='create')snapshots=appendSnapshot(snapshots,current,action.name);
      else {const selected=snapshots.find(s=>s.id===action.snapshotId);if(!selected)throw new Error('Snapshot no longer exists. Reopen version history.');
        if(action.kind==='delete')snapshots=snapshots.filter(s=>s.id!==selected.id);
        else {snapshots=appendSnapshot(snapshots,current,'Before restoring '+selected.name.slice(0,80));project=restoreSnapshot(current,selected);await request(projects.put(project));}
      }
      await request(meta.put(snapshots,key));await done;return {snapshots,project};
    }catch(e){try{tx.abort();}catch{/* completed */}await done.catch(()=>{});throw e;}
  }
  async readLibrary():Promise<ReuseLibrary>{
    const tx=this.db.transaction('meta','readonly'),done=completion(tx);
    const [value]=await Promise.all([request(tx.objectStore('meta').get('reuse-library-v1')),done]);
    return validateLibrary(value??emptyLibrary);
  }
  async saveLibrary(next:ReuseLibrary,expected:number){
    const value=validateLibrary(next),tx=this.db.transaction('meta','readwrite'),done=completion(tx),store=tx.objectStore('meta');
    try{const current=validateLibrary((await request(store.get('reuse-library-v1')))??emptyLibrary);if(current.revision!==expected||value.revision!==expected+1)throw new Error('Library changed in another tab. Reopen the library and retry.');await request(store.put(value,'reuse-library-v1'));await done;}
    catch(e){try{tx.abort();}catch{/* completed */}await done.catch(()=>{});throw e;}
    return value;
  }
  // One transaction checks the last committed version and then writes a single draft.
  // No global list is overwritten, so unrelated tabs can safely edit different projects.
  async save(p:WorkspaceProject,expected:number|null){
    const value=validateProject(p);
    const tx=this.db.transaction('projects','readwrite');const done=completion(tx);const store=tx.objectStore('projects');
    try{
      const existing=await request(store.get(value.id)) as WorkspaceProject|undefined;
      if((existing?.updated??null)!==expected)throw new StorageConflict();
      if(expected!==null&&value.updated<=expected)throw new Error('Project revision must advance');
      if(existing===undefined&&await request(store.count())>=500)throw new Error('Workspace can hold up to 500 projects.');
      await request(store.put(value));await done;
    }catch(e){try{tx.abort();}catch{/* already completed */}await done.catch(()=>{});throw e;}
  }
  async addCopies(projects:WorkspaceProject[]){
    const copies=validateProjects(projects).map(copyProject);
    const tx=this.db.transaction('projects','readwrite');const done=completion(tx);
    try{const store=tx.objectStore('projects');const count=await request(store.count());if(count+copies.length>500)throw new Error('Workspace can hold up to 500 projects.');await Promise.all(copies.map(p=>request(store.add(p))));await done;return copies;}
    catch(e){try{tx.abort();}catch{/* already completed */}await done.catch(()=>{});throw e;}
  }
  async remove(id:string,expected:number){
    const tx=this.db.transaction(['projects','meta'],'readwrite');const done=completion(tx);const store=tx.objectStore('projects');
    try{const existing=await request(store.get(id)) as WorkspaceProject|undefined;if(existing?.updated!==expected)throw new StorageConflict();await request(store.delete(id));await request(tx.objectStore('meta').delete('snapshots:'+id));await done;}
    catch(e){try{tx.abort();}catch{/* already completed */}await done.catch(()=>{});throw e;}
  }
}
export async function openWorkspace(){
  const db=await openDatabase();
  try{
    // Migration marker and all imported drafts commit together. Original localStorage stays
    // intact as a recovery source, and the marker prevents resurrecting deleted projects.
    const tx=db.transaction(['projects','meta'],'readwrite');const done=completion(tx);
    let migrated=0;
    try{
      const meta=tx.objectStore('meta');const store=tx.objectStore('projects');
      const marker=await request(meta.get(migrationKey));
      if(marker===undefined){
        const legacy=loadProjects();
        for(const p of legacy){
          if(await request(store.get(p.id))===undefined){await request(store.add(p));migrated++;}
        }
        await request(meta.put({completedAt:Date.now()},migrationKey));
      }
      await done;
    }catch(e){try{tx.abort();}catch{/* already completed */}await done.catch(()=>{});throw e;}
    const store=new WorkspaceStore(db);const projects=await store.list();return {store,projects,migrated};
  }catch(e){db.close();throw e;}
}
// Raw recovery is deliberately separate from validated backups. It never changes storage.
export async function rawRecovery(){
  const legacy:Record<string,string|null>={};
  for(const key of ['mwb-workspace-v2','mwb-editor-lab-v1']){try{legacy[key]=localStorage.getItem(key);}catch{legacy[key]=null;}}
  const payload:{format:string;legacy:typeof legacy;indexedDB?:unknown;error?:string}={format:'mwb-raw-recovery-v1',legacy};
  try{const db=await openDatabase();try{const tx=db.transaction('projects','readonly');const done=completion(tx);const [rows]=await Promise.all([request(tx.objectStore('projects').getAll()),done]);payload.indexedDB=rows;}finally{db.close();}}
  catch(e){payload.error=storageMessage(e);}
  return payload;
}
