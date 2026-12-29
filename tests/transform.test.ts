import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxSchema,boxAt,boxCss,resizeRect,defaultPlacement,defaultGroup} from '../packages/design/index.ts';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {updateBox,updatePlacement,layerEntries,toggleLayer,groupSelection} from '../apps/studio/src/layers.ts';
import {toPortable,fromPortable} from '../apps/studio/src/portable.ts';
test('transform length validation, inheritance and free geometry authority',()=>{
 assert.throws(()=>BoxSchema.parse({width:'100px; color:red'}));
 assert.throws(()=>BoxSchema.parse({width:'101%'}));
 assert.throws(()=>BoxSchema.parse({scale:0}));
 const d={box:{width:'400px',height:'auto',rotation:10},tablet:{box:{width:'50%',flipX:true}},mobile:{box:{width:'12rem',rotation:0}}};
 assert.deepEqual(boxAt(d,'mobile'),{width:'12rem',height:'auto',rotation:0,flipX:true});
 assert.match(boxCss('test',d,'mobile'),/width:12rem!important/);
 const p={...d,placement:defaultPlacement};
 assert.doesNotMatch(boxCss('test',p,'desktop'),/width:/);
 assert.match(boxCss('test',p,'desktop'),/rotate\(10deg\)/);
 assert.match(boxCss('test',p,'mobile'),/width:12rem/);
});
test('eight handles resize the expected axes and preserve aspect ratio when requested',()=>{
 assert.deepEqual(resizeRect(200,100,30,20,'se',false),{width:230,height:120,dx:0,dy:0});
 assert.deepEqual(resizeRect(200,100,30,20,'nw',false),{width:170,height:80,dx:30,dy:20});
 assert.deepEqual(resizeRect(200,100,30,0,'e',true),{width:230,height:115,dx:0,dy:0});
 assert.equal(resizeRect(200,100,500,0,'w',false).width,1);
});
test('transform transactions preserve placement and portable styles; reject protected descendants',()=>{
 const p=newProject('portfolio',defaultBrand);
 let d=updatePlacement(p.data,'intro',defaultPlacement);
 d=updateBox(d,'intro','desktop',{width:'320px',rotation:15});
 d=updateBox(d,'intro','mobile',{width:'80%',flipY:true});
 d=updateBox(d,'intro','desktop',undefined);
 const design=layerEntries(d).find(r=>r.id==='intro')!.block.props.design!;
 assert.deepEqual(design.placement,defaultPlacement);assert.deepEqual(design.mobile?.box,{width:'80%',flipY:true});
 p.data=d;assert.deepEqual(layerEntries(fromPortable(toPortable(p)).data).find(r=>r.id==='intro')!.block.props.design,design);
 d=groupSelection(d,['hero','intro'],defaultGroup);const gid=layerEntries(d).find(r=>r.block.type==='Group')!.id;
 d=toggleLayer(d,'intro','locked');assert.throws(()=>updateBox(d,gid,'desktop',{width:'100px'}),/Unlock/);
});
