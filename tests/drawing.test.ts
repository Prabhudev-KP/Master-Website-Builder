import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DrawingSchema,makeDrawing,addDrawingStroke,drawingSvg,type DrawStroke} from '../packages/design/index.ts';
import {newProject,validateProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {toPortable,fromPortable} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {cloneStructure} from '../apps/studio/src/transactions.ts';
import {duplicateElements} from '../apps/studio/src/editorCommands.ts';
import {addTextBox} from '../apps/studio/src/textBox.ts';
const stroke:DrawStroke={tool:'curve',color:'#ff0000',width:8,opacity:50,points:[{x:10,y:20},{x:50,y:0},{x:90,y:20}]};
test('bounded drawing paths safely round-trip and export with no active markup',()=>{
 let drawing=addDrawingStroke(makeDrawing(),stroke);drawing={...drawing,label:'<script>Annotation</script>'};assert.match(drawingSvg(drawing),/Q 50 0 90 20/);assert.match(drawingSvg(drawing),/stroke-opacity="0.5"/);assert.doesNotMatch(drawingSvg(drawing),/<script>/);assert.throws(()=>DrawingSchema.parse({...drawing,strokes:[{...stroke,points:[{x:1001,y:0}]}]}));assert.throws(()=>DrawingSchema.parse({...drawing,strokes:[{...stroke,color:'red;bad'}]}));
 const p=newProject('blank',defaultBrand);p.data.content=[{type:'Drawing',props:{id:'ink',drawing}}];const portable=toPortable(validateProject(p));assert.deepEqual(toPortable(fromPortable(portable)).nodes.ink,portable.nodes.ink);assert.match(renderStatic(portable).files.get('index.html')!,/mwb-drawing-svg/);assert.equal(duplicateElements(p.data,['ink']).data.content.length,2);const clone=cloneStructure(p).data.content[0]!;assert.equal(clone.type,'Drawing');if(clone.type==='Drawing')assert.equal(clone.props.drawing.strokes.length,0);
});
test('text box creates adjustable native text layer inside selected layout with front stacking and safe mobile fallback',()=>{
 const p=newProject('blank',defaultBrand);p.data.content=[{type:'Group',props:{id:'layout',layout:{mode:'stack',gap:12,columns:2,align:'stretch'},children:[]}}];const o={text:'Overlay',fontFamily:'Georgia' as const,size:42,free:true,x:25,y:50,width:40,height:120,target:'layout'};
 const data=addTextBox(p.data,o,'overlay');const g=data.content[0]!;assert.equal(g.type,'Group');if(g.type==='Group'){const t=g.props.children[0]!;assert.equal(t.type,'Paragraph');assert.equal(t.props.design?.placement?.z,1);assert.equal(t.props.design?.textSize,42);}
 assert.throws(()=>addTextBox(data,{...o,size:500}));assert.throws(()=>addTextBox(data,{...o,target:'missing'}));assert.equal(p.data.content.length,1);
});
