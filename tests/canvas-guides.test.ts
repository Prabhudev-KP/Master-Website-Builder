import assert from 'node:assert/strict';
import {test} from 'node:test';
import {defaultGuides,columnBounds,guideTargets,snapToCanvasGuides,unzoom} from '../apps/studio/src/canvasGuides.ts';
import {defaultPlacement} from '../packages/design/index.ts';
test('guide geometry, columns, zoom and snapping use unscaled CSS pixels',()=>{
 const v={...defaultGuides,snap:true,columns:4,margin:20,gutter:10,guides:[{id:'x',axis:'x' as const,position:200,locked:false},{id:'y',axis:'y' as const,position:150,locked:true}]};
 assert.deepEqual(columnBounds(v,830).map(c=>c.width),[190,190,190,190]);
 assert.ok(guideTargets(v,1000,600).x.includes(200));assert.ok(guideTargets(v,1000,600).y.includes(150));
 const g={...defaultPlacement,width:20,height:100};assert.deepEqual(snapToCanvasGuides(19.5,145,g,v,1000,600),{x:20,y:150});
 assert.deepEqual(snapToCanvasGuides(19.5,145,g,{...v,visible:false},1000,600),{x:19.5,y:145});assert.equal(unzoom(30,.5),60);
});
