import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newProject,moveSibling} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {groupSelection,ungroup,layerEntries,toggleLayer,assertLocked,layerDestinations,reparentLayer} from '../apps/studio/src/layers.ts';
import {defaultGroup} from '../packages/design/index.ts';
import {fromPortable,toPortable,buildWebsite} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {validateTrial} from '../apps/studio/src/trial.ts';
test('layout grouping keeps stable IDs, supports ungroup and enforces lock protection',()=>{
 const p=newProject('cafe',defaultBrand),ids=p.data.content.filter(b=>b.type==='Hero'||b.type==='Menu').map(b=>b.props.id);
 assert.equal(ids.length,2);
 const grouped=groupSelection(p.data,ids),group=grouped.content.find(b=>b.type==='Group')!;
 assert.equal(group.type,'Group');assert.deepEqual(group.props.children.map(b=>b.props.id),ids);
 assert.deepEqual(ungroup(grouped,group.props.id),p.data);
 const locked=toggleLayer(grouped,ids[0]!,'locked');
 assert.throws(()=>assertLocked(locked,moveSibling(locked,ids[0]!,1)),/Unlock/);
 assert.throws(()=>ungroup(locked,group.props.id),/Unlock/);
 assert.throws(()=>toggleLayer(locked,ids[0]!,'hidden'),/Unlock/);
 const unlocked=toggleLayer(locked,ids[0]!,'locked');assert.deepEqual(unlocked,grouped);
 const nested=structuredClone(grouped);const g=nested.content.find(b=>b.type==='Group')!;
 assert.equal(g.type,'Group');let kids=g.props.children;for(let i=0;i<3;i++)kids=[{type:'Group',props:{id:'nested-'+i,layout:defaultGroup,children:kids}}];g.props.children=kids;
 assert.throws(()=>validateTrial(nested),/nest|depth/i);
});
test('hidden nested layers remain portable but do not publish their content or ordering assets',async()=>{
 const p=newProject('cafe',defaultBrand),ids=p.data.content.filter(b=>b.type==='Hero'||b.type==='Menu').map(b=>b.props.id);
 p.data=groupSelection(p.data,ids);p.exportOptions={basket:true,message:false,destination:''};
 const full=renderStatic(toPortable(p));assert.ok(full.features.some(f=>f.id==='basket'));assert.match(full.files.get('index.html')!,/Masala dosa/);
 p.data=toggleLayer(p.data,ids[1]!,'hidden');p.data=toggleLayer(p.data,ids[0]!,'locked');
 const portable=toPortable(p),back=fromPortable(portable),e=layerEntries(back.data);
 assert.ok(e.find(n=>n.block.type==='Menu')?.block.props.hidden);assert.ok(e.find(n=>n.block.type==='Hero')?.block.props.locked);
 const rendered=renderStatic(portable);assert.ok(!rendered.features.some(f=>f.id==='basket'));assert.doesNotMatch(rendered.files.get('index.html')!,/Masala dosa/);
 assert.match(rendered.files.get('index.html')!,/visual-group/);await buildWebsite(portable);
});

test('cross-slot keyboard movement preserves IDs, rejects incompatible/cyclic destinations and protected ancestry',()=>{
 const p=newProject('cafe',defaultBrand),ids=p.data.content.filter(b=>b.type==='Hero'||b.type==='Menu').map(b=>b.props.id);
 const grouped=groupSelection(p.data,ids),group=grouped.content.find(b=>b.type==='Group')!;
 assert.equal(group.type,'Group');
 const locked=toggleLayer(grouped,ids[0]!,'locked');
 assert.throws(()=>assertLocked(locked,moveSibling(locked,group.props.id,-1)),/Unlock/);
 assert.throws(()=>reparentLayer(locked,group.props.id,'root'),/Unlock/);
 assert.throws(()=>reparentLayer(grouped,group.props.id,group.props.id+':children'),/compatible/);
 assert.throws(()=>reparentLayer(grouped,ids[0]!,'header:logo'),/compatible/);
 const moved=reparentLayer(grouped,ids[0]!,'root');
 assert.ok(moved.content.some(b=>b.props.id===ids[0]));assert.equal(layerEntries(moved).length,layerEntries(grouped).length);
 assert.ok(layerDestinations(moved,ids[0]!).some(d=>d.key===group.props.id+':children'));
 const returned=reparentLayer(moved,ids[0]!,group.props.id+':children');
 assert.equal(layerEntries(returned).find(e=>e.id===ids[0])?.parent,group.props.id+':children');
});

test('empty and fully hidden menu records have an explicit empty state and reproducible static builds',async()=>{
 const p=newProject('cafe',defaultBrand);const menu=p.data.content.find(b=>b.type==='Menu')!;
 assert.equal(menu.type,'Menu');for(const item of menu.props.items)item.props.hidden=true;
 const portable=toPortable(p),r=renderStatic(portable);
 assert.match(r.files.get('index.html')!,/Menu items are currently unavailable/);
 assert.doesNotMatch(r.files.get('index.html')!,/Masala dosa|Filter coffee/);
 const a=await buildWebsite(portable),b=await buildWebsite(portable);
 assert.deepEqual(a.zip,b.zip);assert.deepEqual(a.manifest,b.manifest);
});
