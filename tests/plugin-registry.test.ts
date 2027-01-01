import {test} from 'node:test';
import assert from 'node:assert/strict';
import {composeManifest,parseManifest,readRegistry,registerManifest,registeredConfiguration,registryKey,type PluginManifest} from '../apps/studio/src/pluginRegistry.ts';
import {saveCatalogueRevision,cataloguePreset} from '../apps/studio/src/adminCatalogue.ts';
import {starterProject} from '../apps/studio/src/featureStore.ts';
import {toPortable} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
function memory(){const values=new Map<string,string>();return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};}
const base:PluginManifest={schemaVersion:1,id:'menu-kit',version:'1.0.0',name:'Menu kit',blocks:['menu'],features:['basket'],requires:[],conflicts:[],permissions:['local-basket']};
const child:PluginManifest={schemaVersion:1,id:'bakery-kit',version:'1.0.0',name:'Bakery kit',blocks:['hero','footer'],theme:{version:1,aesthetic:'cozy',intensity:100},features:['order.message'],requires:[{id:'menu-kit',version:'1.0.0'}],conflicts:[],permissions:['local-basket','external-message-handoff']};
test('reviewed registration composes exact dependencies into an actual catalogue starter',()=>{
 const store=memory();let rows=registerManifest(store,[],parseManifest(JSON.stringify(base)));rows=registerManifest(store,rows,child);
 assert.deepEqual(readRegistry(store),rows);
 const config=registeredConfiguration(rows[1]!,rows);assert.deepEqual(config.sections,['hero','menu','footer']);assert.equal(config.theme?.aesthetic,'cozy');assert.deepEqual(config.options,{basket:true,message:true});
 const catalogue=saveCatalogueRevision(store,[],{category:'Food',subtype:'Bakery',preset:'Bakery kit',...config},'bakery');
 const preset=cataloguePreset(catalogue[0]!);assert.deepEqual(preset.theme,child.theme);
 const project=starterProject('mix',preset.sections,{...preset.options,destination:'919876543210'});project.brand.design=preset.theme;
 const out=renderStatic(toPortable(project));assert.ok(out.files.has('assets/basket.js'));assert.ok(out.files.has('assets/message.js'));assert.equal(out.files.has('assets/plugin.js'),false);
 assert.equal(JSON.stringify(toPortable(project)).includes('bakery-kit'),false);
});
test('blocks unknown, executable, provider and unbounded manifest inputs',()=>{
 assert.throws(()=>parseManifest(JSON.stringify({...base,blocks:['script']})));
 assert.throws(()=>parseManifest(JSON.stringify({...base,entrypoint:'https://example.test/script.js'})));
 assert.throws(()=>parseManifest(JSON.stringify({...base,features:['payment']})));
 assert.throws(()=>parseManifest(JSON.stringify({...base,permissions:['network']})));
 assert.throws(()=>parseManifest(' '.repeat(16001)),/16 KB/);
 assert.throws(()=>parseManifest(JSON.stringify({...base,theme:{version:1,aesthetic:'custom-css',intensity:100}})));
});
test('rejects wrong versions, duplicate IDs, dependency cycles and conflicts in effective bundle',()=>{
 assert.throws(()=>composeManifest(child,[]),/Missing exact dependency/);
 assert.throws(()=>composeManifest({...child,requires:[{id:'menu-kit',version:'2.0.0'}]},[base]),/Missing exact dependency/);
 assert.throws(()=>composeManifest(base,[base]),/already registered/);
 assert.throws(()=>composeManifest({...base,requires:[{id:base.id,version:base.version}]},[]),/cycle/);
 assert.throws(()=>composeManifest({...child,conflicts:['menu-kit']},[base]),/Conflicting plugins/);
 assert.throws(()=>composeManifest(child,[{...base,conflicts:['bakery-kit']}]),/Conflicting plugins/);
 assert.throws(()=>composeManifest(child,[{...base,theme:{version:1,aesthetic:'minimal',intensity:100}}]),/Conflicting theme/);
});
test('requires exact permission declarations and functional feature dependencies',()=>{
 assert.throws(()=>composeManifest({...base,permissions:[]},[]),/Permissions/);
 assert.throws(()=>composeManifest({...base,permissions:['local-basket','external-message-handoff']},[]),/Permissions/);
 assert.throws(()=>composeManifest({...child,permissions:['external-message-handoff']},[base]),/Permissions/);
 assert.throws(()=>composeManifest({...base,blocks:['hero']},[]),/menu block/);
 assert.throws(()=>composeManifest({...base,features:['order.message']},[]),/requires basket/);
});
test('stale and malformed stores fail closed without overwriting registered data',()=>{
 const store=memory();const rows=registerManifest(store,[],base);
 assert.throws(()=>registerManifest(store,[],child),/another tab/);assert.deepEqual(readRegistry(store),rows);
 store.setItem(registryKey,'{');assert.throws(()=>registerManifest(store,[],base));assert.equal(store.getItem(registryKey),'{');
});
