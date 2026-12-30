import assert from 'node:assert/strict';
import {test} from 'node:test';
import {defaultPlacement,makeShape} from '../packages/design/index.ts';
import {arrangeSelection,freeSelection,moveSelection,intersects} from '../apps/studio/src/multiSelection.ts';
import {copyElements,paintFormatting} from '../apps/studio/src/editorCommands.ts';
import {validateTrial,type TrialData} from '../apps/studio/src/trial.ts';
const draft=():TrialData=>validateTrial({root:{props:{}},content:[
 {type:'Shape',props:{id:'a',shape:{...makeShape('star'),color:'#ff0000',label:'Source'},design:{background:'#ffff00',placement:{...defaultPlacement,x:10,y:50,width:10,height:60}}}},
 {type:'Shape',props:{id:'b',shape:{...makeShape('diamond'),label:'Target',decorative:false},design:{placement:{...defaultPlacement,x:40,y:100,width:20,height:100}}}},
 {type:'Paragraph',props:{id:'c',text:'Keep my text',design:{placement:{...defaultPlacement,x:70,y:180,width:15,height:80}}}},
 {type:'Paragraph',props:{id:'locked',text:'Locked',locked:true,design:{placement:defaultPlacement}}},
 {type:'Paragraph',props:{id:'hidden',text:'Hidden',hidden:true,design:{placement:defaultPlacement}}}
]});
test('multi-drag clamps shared offsets, preserves geometry, isolates breakpoints and refuses hidden/locked/flow items',()=>{
 const d=draft(),ids=['a','b','c'];const moved=moveSelection(d,ids,'desktop',100,-100);
 const g=freeSelection(moved,ids,'desktop').map(i=>i.geometry);assert.deepEqual(g.map(v=>v.x),[25,55,85]);assert.deepEqual(g.map(v=>v.y),[0,50,130]);assert.deepEqual(g.map(v=>v.width),[10,20,15]);
 assert.equal(freeSelection(d,ids,'desktop')[0]!.geometry.x,10);
 const tablet=moveSelection(d,ids,'tablet',2,8);assert.equal(freeSelection(tablet,ids,'desktop')[0]!.geometry.x,10);assert.equal(freeSelection(tablet,ids,'tablet')[0]!.geometry.x,12);
 for(const bad of ['locked','hidden'])assert.throws(()=>moveSelection(d,['a',bad],'desktop',1,1));
 assert.throws(()=>moveSelection(d,ids,'mobile',1,1));assert.equal(intersects({left:0,top:0,width:10,height:10},{left:8,top:8,width:10,height:10}),true);
});
test('alignment, equal size and equal gaps preserve stable IDs; painter copies styling only',()=>{
 const d=draft(),ids=['a','b','c'];const align=arrangeSelection(d,ids,'desktop','align-top');assert.deepEqual(freeSelection(align,ids,'desktop').map(i=>i.geometry.y),[50,50,50]);
 const width=arrangeSelection(d,ids,'desktop','equal-width');assert.deepEqual(freeSelection(width,ids,'desktop').map(i=>i.geometry.width),[10,10,10]);
 const gaps=freeSelection(arrangeSelection(d,ids,'desktop','equal-gap-x'),ids,'desktop').map(i=>i.geometry);assert.ok(Math.abs((gaps[1]!.x-gaps[0]!.x-gaps[0]!.width)-(gaps[2]!.x-gaps[1]!.x-gaps[1]!.width))<=1);
 const p=paintFormatting(d,['b','c'],copyElements(d,['a']));const b=p.content[1]!,c=p.content[2]!;assert.equal(b.type,'Shape');if(b.type==='Shape'){assert.equal(b.props.shape.kind,'diamond');assert.equal(b.props.shape.label,'Target');assert.equal(b.props.shape.color,'#ff0000');assert.equal(b.props.shape.decorative,false);}
 assert.equal(c.type,'Paragraph');if(c.type==='Paragraph')assert.equal(c.props.text,'Keep my text');assert.equal(c.props.design?.background,'#ffff00');assert.deepEqual(b.props.design?.placement,d.content[1]!.props.design?.placement);
 assert.throws(()=>paintFormatting(d,['locked'],copyElements(d,['a'])));
});
