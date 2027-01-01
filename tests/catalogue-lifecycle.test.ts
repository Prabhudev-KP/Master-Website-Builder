import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adminCatalogueKey,readCatalogue,saveCatalogueRevision,publishedCatalogue,testCatalogueRevision,transitionCatalogue,cataloguePreset,assertPublishedPin,type CatalogueDraft,type CatalogueRevision} from '../apps/studio/src/adminCatalogue.ts';
import {starterProject} from '../apps/studio/src/featureStore.ts';
import {validateProject} from '../apps/studio/src/projects.ts';
import {makeBackup,parseBackup,copyProject} from '../apps/studio/src/storage.ts';
import {toPortable} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {buildSourceArchive,readSourceArchive} from '../apps/studio/src/sourceArchive.ts';
import {appendSnapshot,restoreSnapshot} from '../apps/studio/src/snapshots.ts';
const draft:CatalogueDraft={category:'Food',subtype:'Bakery',preset:'Bakery starter',sections:['hero','menu','footer'],options:{basket:true,message:false}};
function memory(){const values=new Map<string,string>();return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};}
function publish(storage:ReturnType<typeof memory>,rows:CatalogueRevision[],version:number){const pin={id:'bakery',version};for(const action of ['preview-test','approve','publish'] as const)rows=transitionCatalogue(storage,rows,pin,action);return rows;}
test('draft, inert preview, synthetic test, approval and publication are separate gates',()=>{
 const storage=memory(),pin={id:'bakery',version:1};let rows=saveCatalogueRevision(storage,[],draft,pin.id);
 assert.equal(rows[0]!.status,'draft');assert.deepEqual(publishedCatalogue(rows),[]);
 assert.throws(()=>transitionCatalogue(storage,rows,pin,'publish'),/Invalid/);
 const preview=testCatalogueRevision(rows[0]!);assert.match(preview.html,/Masala dosa/);assert.doesNotMatch(preview.html,/<script| href="/i);assert.ok(preview.features.includes('basket'));assert.deepEqual(readCatalogue(storage),rows);
 rows=transitionCatalogue(storage,rows,pin,'preview-test');assert.equal(rows[0]!.status,'tested');assert.throws(()=>transitionCatalogue(storage,rows,pin,'publish'),/Invalid/);
 rows=transitionCatalogue(storage,rows,pin,'approve');assert.equal(rows[0]!.status,'approved');assert.deepEqual(publishedCatalogue(rows),[]);
 rows=transitionCatalogue(storage,rows,pin,'publish');assert.equal(publishedCatalogue(rows)[0]!.version,1);assertPublishedPin(rows,pin);
});
test('new version remains draft until released, retirement and rollback preserve pinned project',async()=>{
 const storage=memory();let rows=publish(storage,saveCatalogueRevision(storage,[],draft,'bakery'),1);
 const preset=cataloguePreset(publishedCatalogue(rows)[0]!);
 const original=validateProject({...starterProject('mix',preset.sections,{...preset.options,destination:''}),cataloguePin:preset.cataloguePin});
 const before=structuredClone(original);const beforeOutput=renderStatic(toPortable(original)).files;
 rows=saveCatalogueRevision(storage,rows,{...draft,sections:['hero'],options:{basket:false,message:false}},'bakery');
 assert.equal(publishedCatalogue(rows)[0]!.version,1);
 rows=publish(storage,rows,2);assert.equal(publishedCatalogue(rows)[0]!.version,2);assert.equal(rows[0]!.status,'superseded');
 assert.throws(()=>assertPublishedPin(rows,{id:'bakery',version:1}),/no longer published/);
 rows=transitionCatalogue(storage,rows,{id:'bakery',version:2},'retire');assert.deepEqual(publishedCatalogue(rows),[]);
 rows=transitionCatalogue(storage,rows,{id:'bakery',version:1},'rollback');assert.equal(publishedCatalogue(rows)[0]!.version,1);
 assert.deepEqual(original,before);assert.deepEqual(renderStatic(toPortable(original)).files,beforeOutput);
 assert.deepEqual(parseBackup(makeBackup([original]))[0]!.cataloguePin,preset.cataloguePin);
 assert.deepEqual(copyProject(original).cataloguePin,preset.cataloguePin);
 assert.deepEqual((await readSourceArchive(await buildSourceArchive(original))).cataloguePin,preset.cataloguePin);
 const snapshot=appendSnapshot([],original,'Pinned snapshot')[0]!;assert.deepEqual(restoreSnapshot(original,snapshot).cataloguePin,preset.cataloguePin);
 assert.equal(JSON.stringify(toPortable(original)).includes('cataloguePin'),false);
 assert.throws(()=>validateProject({...original,cataloguePin:{id:'bad/id',version:1}}));
});
test('legacy latest revision stays available; earlier versions remain rollback candidates without read-time writes',()=>{
 const storage=memory();const legacy=[{...draft,id:'bakery',version:1},{...draft,id:'bakery',version:2,sections:['hero'],options:{basket:false,message:false}}];
 storage.setItem(adminCatalogueKey,JSON.stringify(legacy));const rows=readCatalogue(storage);assert.equal(rows[0]!.status,'superseded');assert.equal(publishedCatalogue(rows)[0]!.version,2);assert.equal(storage.getItem(adminCatalogueKey),JSON.stringify(legacy));
 const next=transitionCatalogue(storage,rows,{id:'bakery',version:1},'rollback');assert.equal(publishedCatalogue(next)[0]!.version,1);
 assert.throws(()=>transitionCatalogue(storage,rows,{id:'bakery',version:2},'retire'),/another tab/);
});
test('message handoff test uses synthetic fixture without scripts or stored destination',()=>{
 const storage=memory();const rows=saveCatalogueRevision(storage,[],{...draft,options:{basket:true,message:true}},'bakery');
 const result=testCatalogueRevision(rows[0]!);assert.ok(result.features.includes('order.message'));assert.doesNotMatch(result.html,/<script/i);assert.doesNotMatch(storage.getItem(adminCatalogueKey)!,/10000000000/);
});
