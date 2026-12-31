import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultExportOptions} from '../apps/studio/src/projects.ts';
import {featurePlan,selectOption,starterProject,validateLocalPresets,writeLocalPresets,readLocalPresets,presetStorageKey} from '../apps/studio/src/featureStore.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {toPortable,fromPortable} from '../apps/studio/src/portable.ts';
test('feature store resolves required dependencies and removes unselected assets',()=>{
 const enabled=selectOption(defaultExportOptions,'message',true);
 assert.equal(enabled.basket,true);
 const p=starterProject('mix',['menu'],{...enabled,destination:'919876543210'});
 const rows=featurePlan(p,p.exportOptions!);
 assert.equal(rows.find(r=>r.feature.id==='basket')?.required,true);
 assert.equal(rows.find(r=>r.feature.id==='payment')?.selected,false);
 assert.equal(rows.find(r=>r.feature.id==='payment')?.feature.cost,'provider');
 const out=renderStatic(toPortable(p));assert.ok(out.files.has('assets/message.js'));assert.ok(out.files.has('assets/basket.js'));
 const off=selectOption(p.exportOptions!,'basket',false);assert.equal(off.message,false);
 const pruned=renderStatic(toPortable(p,off));assert.equal(pruned.files.has('assets/message.js'),false);assert.equal(pruned.files.has('assets/basket.js'),false);
 assert.equal(fromPortable(toPortable(p)).exportOptions?.message,true);
 assert.equal(starterProject('mix',['hero'],enabled).exportOptions?.basket,false);
});
test('local presets validate, persist, reject stale writes and never store destination',()=>{
 const data=new Map<string,string>();const storage={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
 const preset={id:'cafe-1',name:'Cafe',sections:['menu'] as const,options:{basket:true,message:true,destination:'secret'}};
 const saved=writeLocalPresets(storage,[],[{...preset,sections:[...preset.sections]}]);assert.equal(readLocalPresets(storage)[0]?.name,'Cafe');assert.doesNotMatch(data.get(presetStorageKey)!,/secret|destination/);
 assert.throws(()=>writeLocalPresets(storage,[],[]),/another tab/);assert.throws(()=>validateLocalPresets([preset,{...preset,id:'cafe-2',name:'CAFE'}]),/Duplicate/);
 assert.throws(()=>validateLocalPresets([{...preset,sections:['hero']}]));
 assert.deepEqual(writeLocalPresets(storage,saved,[]),[]);
 data.set(presetStorageKey,'{');assert.throws(()=>readLocalPresets(storage));assert.throws(()=>writeLocalPresets(storage,[],[]));assert.equal(data.get(presetStorageKey),'{');
});
