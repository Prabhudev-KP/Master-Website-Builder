import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {newProject} from '../apps/studio/src/projects.ts';
import {appendSnapshot,compareSnapshots,restoreSnapshot,validateSnapshots,snapshotLimit} from '../apps/studio/src/snapshots.ts';
import {buildSourceArchive,readSourceArchive} from '../apps/studio/src/sourceArchive.ts';
import {buildWebsite,toPortable} from '../apps/studio/src/portable.ts';
import {unzipSync,zipSync,strToU8} from 'fflate';

test('named immutable snapshots restore a newer revision and report route and global changes',()=>{
 const original=newProject('blog',defaultBrand),first=appendSnapshot([],original,'First version',100);
 const changed={...original,brand:{...original.brand,name:'Updated site'},updated:original.updated+10};
 const saved=first[0]!;assert.equal(saved.project.brand.name,original.brand.name);
 const cmp=compareSnapshots(saved.project,changed);assert.equal(cmp.brand,true);assert.equal(cmp.pages.length,2);
 const restored=restoreSnapshot(changed,saved,1);assert.equal(restored.updated,changed.updated+1);assert.deepEqual(restored.brand,original.brand);assert.equal(restored.id,changed.id);
 assert.throws(()=>restoreSnapshot(newProject('blank',defaultBrand),saved),/different project/);
 assert.throws(()=>validateSnapshots([saved,saved],original.id),/Duplicate/);
 let rows=first;while(rows.length<snapshotLimit)rows=appendSnapshot(rows,changed,'Version '+rows.length);assert.throws(()=>appendSnapshot(rows,changed,'Overflow'),/10 snapshots/);
 assert.throws(()=>appendSnapshot([],changed,'   '),/metadata/);
});
test('source ZIP round trips editable draft independently, including incomplete settings; deployment excludes source',async()=>{
 const original=newProject('cafe',defaultBrand);original.exportOptions={basket:true,message:true,destination:''};
 const archive=await buildSourceArchive(original);const files=unzipSync(archive);
 assert.deepEqual(Object.keys(files).sort(),['README.txt','project-backup.json','source-manifest.json']);
 assert.deepEqual(await readSourceArchive(archive),original);
 const valid={...original,exportOptions:{basket:false,message:false,destination:''}};
 const deployed=unzipSync((await buildWebsite(toPortable(valid))).zip);
 assert.ok(deployed['index.html']);assert.ok(!deployed['project-backup.json']);assert.ok(!deployed['source-manifest.json']);assert.ok(!files['index.html']);
});
test('source ZIP rejects unrecognized files, missing entries and checksum tampering',async()=>{
 const source=await buildSourceArchive(newProject('blank',defaultBrand)),files=unzipSync(source);
 await assert.rejects(readSourceArchive(zipSync({...files,'../escaped':strToU8('no')})),/unexpected/);
 await assert.rejects(readSourceArchive(zipSync({...files,'README.txt':strToU8('tampered')})),/checksum/);
 delete files['project-backup.json'];await assert.rejects(readSourceArchive(zipSync(files)),/Incomplete/);
});
