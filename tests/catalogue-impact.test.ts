import {test} from 'node:test';
import assert from 'node:assert/strict';
import {saveCatalogueRevision,transitionCatalogue,publishedCatalogue,readCatalogue,type CatalogueDraft,type CatalogueRevision} from '../apps/studio/src/adminCatalogue.ts';
import {catalogueImpact,referencesForProjects,removeCatalogueDraft,planCatalogueMigration} from '../apps/studio/src/catalogueImpact.ts';
import {starterProject} from '../apps/studio/src/featureStore.ts';
import {validateProject} from '../apps/studio/src/projects.ts';
import {appendSnapshot} from '../apps/studio/src/snapshots.ts';
import {toPortable} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
const draft:CatalogueDraft={category:'Food',subtype:'Bakery',preset:'Bakery',sections:['hero','menu','footer'],options:{basket:true,message:false}};
const pin=(version:number)=>({id:'bakery',version});
function memory(){const values=new Map<string,string>();return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};}
function publish(storage:ReturnType<typeof memory>,rows:CatalogueRevision[],version:number){for(const action of ['preview-test','approve','publish'] as const)rows=transitionCatalogue(storage,rows,pin(version),action);return rows;}
function project(version=1){return validateProject({...starterProject('mix',draft.sections,{...draft.options,destination:''}),cataloguePin:pin(version)});}
test('impact includes active and archived pins, snapshots, unresolved references and blocks removal',()=>{
 const storage=memory();const rows=publish(storage,saveCatalogueRevision(storage,[],draft,'bakery'),1);const p=project(),archived=validateProject({...project(),archived:true});
 const snapshot=appendSnapshot([],p,'Origin snapshot')[0]!;
 const refs=referencesForProjects([p,archived,project(9)],[snapshot]);const report=catalogueImpact(rows,pin(1),refs);
 assert.equal(report.projects.length,2);assert.equal(report.snapshots.length,1);assert.equal(report.unresolved.length,1);
 assert.throws(()=>removeCatalogueDraft(storage,rows,pin(1),refs),/never-published/);
});
test('only latest unreferenced draft can be removed; stale stores and referenced drafts rejected',()=>{
 const storage=memory();let rows=saveCatalogueRevision(storage,[],draft,'bakery');rows=saveCatalogueRevision(storage,rows,draft,'bakery');
 assert.throws(()=>removeCatalogueDraft(storage,rows,pin(1),[]),/latest draft/);
 assert.throws(()=>removeCatalogueDraft(storage,rows,pin(2),referencesForProjects([project(2)])),/referenced/);
 const next=removeCatalogueDraft(storage,rows,pin(2),[]);assert.equal(next.length,1);assert.deepEqual(readCatalogue(storage),next);
 assert.throws(()=>removeCatalogueDraft(storage,rows,pin(1),[]),/another tab/);
});
test('emergency disable hides starter, blocks rollback, recovery requires a separate release action',()=>{
 const storage=memory();let rows=publish(storage,saveCatalogueRevision(storage,[],draft,'bakery'),1);
 const p=project(),before=renderStatic(toPortable(p)).files;
 rows=transitionCatalogue(storage,rows,pin(1),'emergency-disable');assert.deepEqual(publishedCatalogue(rows),[]);assert.equal(rows[0]!.status,'disabled');
 assert.throws(()=>transitionCatalogue(storage,rows,pin(1),'rollback'),/Invalid/);
 assert.throws(()=>removeCatalogueDraft(storage,rows,pin(1),[]),/never-published/);
 rows=transitionCatalogue(storage,rows,pin(1),'recover');assert.equal(rows[0]!.status,'retired');assert.deepEqual(publishedCatalogue(rows),[]);
 rows=transitionCatalogue(storage,rows,pin(1),'rollback');assert.equal(publishedCatalogue(rows)[0]!.version,1);
 assert.deepEqual(renderStatic(toPortable(p)).files,before);
});
test('migration preserves project content and original pin; only explicit compatible preferences apply',()=>{
 const storage=memory();let rows=publish(storage,saveCatalogueRevision(storage,[],draft,'bakery'),1);
 rows=publish(storage,saveCatalogueRevision(storage,rows,{...draft,sections:['menu','hero','cta'],theme:{version:1,aesthetic:'cozy',intensity:100},options:{basket:true,message:true}},'bakery'),2);
 const p=project(),before=structuredClone(p);const keep=planCatalogueMigration(rows,p,pin(2),{theme:false,features:false});
 assert.deepEqual(keep.candidate.data,p.data);assert.deepEqual(keep.candidate.brand,p.brand);assert.deepEqual(keep.candidate.exportOptions,p.exportOptions);assert.deepEqual(keep.added,['cta']);assert.deepEqual(keep.removed,['footer']);
 const change=planCatalogueMigration(rows,p,pin(2),{theme:true,features:true});assert.deepEqual(change.candidate.data,p.data);assert.equal(change.candidate.brand.design?.aesthetic,'cozy');assert.equal(change.needsDestination,true);assert.deepEqual(change.candidate.cataloguePin,pin(2));assert.deepEqual(p,before);
 const noMenu=validateProject({...starterProject('mix',['hero'],{basket:false,message:false,destination:''}),cataloguePin:pin(1)});
 assert.throws(()=>planCatalogueMigration(rows,noMenu,pin(2),{theme:false,features:true}),/visible menu/);
 assert.throws(()=>planCatalogueMigration(rows,{...p,brand:{...p.brand,designStudio:{locked:true,saved:[],history:[]}}},pin(2),{theme:true,features:false}),/locked/);
 rows=transitionCatalogue(storage,rows,pin(2),'emergency-disable');
 assert.throws(()=>planCatalogueMigration(rows,p,pin(2),{theme:false,features:false}),/not published/);
});
