import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adminCatalogueKey,catalogueCategories,cataloguePreset,currentCatalogue,readCatalogue,saveCatalogueRevision,validateCatalogue,type CatalogueDraft} from '../apps/studio/src/adminCatalogue.ts';
import {starterProject} from '../apps/studio/src/featureStore.ts';
import {toPortable} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
const draft:CatalogueDraft={category:'Food & Hospitality',subtype:'Bakery',preset:'Bakery storefront',sections:['header','hero','menu','footer'],options:{basket:true,message:false}};
function memory(){const values=new Map<string,string>();return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};}
test('admin creates a new subtype and actual starter without application changes',()=>{
 const storage=memory();const rows=saveCatalogueRevision(storage,[],draft,'bakery');
 assert.deepEqual(readCatalogue(storage),rows);assert.ok(catalogueCategories(rows).includes(draft.category));
 const preset=cataloguePreset(rows[0]!);const project=starterProject('mix',preset.sections,{...preset.options,destination:''});
 assert.ok(project.data.content.some(b=>b.type==='Menu'));
 assert.ok(renderStatic(toPortable(project)).files.has('assets/basket.js'));
 assert.equal(renderStatic(toPortable(project)).files.has('assets/message.js'),false);
});
test('new revisions retain history and never mutate an existing materialized project',()=>{
 const storage=memory();const rows=saveCatalogueRevision(storage,[],draft,'bakery');
 const preset=cataloguePreset(rows[0]!);const p=starterProject('mix',preset.sections,{...preset.options,destination:''});const before=structuredClone(p);
 const next=saveCatalogueRevision(storage,rows,{...draft,sections:['hero'],options:{basket:false,message:false}},'bakery');
 assert.equal(currentCatalogue(next)[0]?.version,2);assert.deepEqual(next[0],rows[0]);assert.deepEqual(p,before);
 assert.deepEqual(cataloguePreset(next[0]!).sections,draft.sections);assert.deepEqual(cataloguePreset(next[1]!).sections,['hero']);
 assert.throws(()=>saveCatalogueRevision(storage,rows,draft,'other'),/another tab/);
});
test('reject duplicate subtype, unknown blocks, invalid dependencies and revision gaps',()=>{
 const storage=memory();const rows=saveCatalogueRevision(storage,[],draft,'bakery');
 assert.throws(()=>saveCatalogueRevision(storage,rows,{...draft,category:'food & hospitality',subtype:'BAKERY'},'another'),/Duplicate/);
 assert.throws(()=>validateCatalogue([{...rows[0],version:2}]),/sequence/);
 assert.throws(()=>validateCatalogue([{...rows[0],sections:['script']}]));
 assert.throws(()=>saveCatalogueRevision(storage,rows,{...draft,sections:['hero']},'bakery'));
 assert.throws(()=>validateCatalogue([{...rows[0],url:'https://example.test'}]));
 assert.deepEqual(readCatalogue(storage),rows);
});
test('malformed storage is not destroyed',()=>{
 const storage=memory();storage.setItem(adminCatalogueKey,'{');
 assert.throws(()=>readCatalogue(storage));assert.throws(()=>saveCatalogueRevision(storage,[],draft,'bakery'));assert.equal(storage.getItem(adminCatalogueKey),'{');
});
