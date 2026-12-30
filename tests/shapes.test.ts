import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeShape,ShapeSchema,shapeKinds,shapeSvg,shapeCss} from '../packages/design/index.ts';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {toPortable,fromPortable,buildWebsite} from '../apps/studio/src/portable.ts';
import {applyShape} from '../apps/studio/src/toolbox.ts';
import {groupSelection,toggleLayer} from '../apps/studio/src/layers.ts';
import {duplicateElements} from '../apps/studio/src/editorCommands.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {auditBuild} from '../packages/quality/index.ts';

test('shape library generates bounded, original safe SVG with gradients and arrowheads',()=>{
 for(const kind of shapeKinds){const s=makeShape(kind);assert.match(shapeSvg(s,'safe-shape'),/<svg/);}
 const s={...makeShape('polygon'),fill:'gradient' as const,sides:8,label:'<img onerror="bad">',decorative:false};const svg=shapeSvg(s,'safe-shape');
 assert.match(svg,/linearGradient/);assert.match(svg,/&lt;img onerror=&quot;bad&quot;&gt;/);assert.doesNotMatch(svg,/<img /);
 assert.throws(()=>ShapeSchema.parse({...s,color:'url(javascript:bad)'}));assert.throws(()=>shapeSvg(s,'bad"'));assert.throws(()=>ShapeSchema.parse({...s,sides:13}));
 const line={...makeShape('arrow'),startArrow:'circle' as const,strokeStyle:'dashed' as const};assert.match(shapeSvg(line,'arrow'),/marker-start="url\(#arrow-start\)"/);assert.match(shapeSvg(line,'arrow'),/stroke-dasharray/);
 assert.match(shapeCss('shape',{...s,shadow:{...s.shadow,enabled:true}}),/drop-shadow/);
});
test('shape edit, grouping, duplication, accessibility, portable roundtrip and selective static export',async()=>{
 const p=newProject('blank',defaultBrand);p.data.content=[{type:'Shape',props:{id:'shape-a',shape:makeShape('rectangle')}},{type:'Shape',props:{id:'shape-b',shape:makeShape('arrow')}}];
 const shape={...makeShape('triangle'),fill:'gradient' as const,decorative:false,label:'Directional marker'};
 p.data=applyShape(p.data,'shape-a',shape);assert.throws(()=>applyShape(toggleLayer(p.data,'shape-a','locked'),'shape-a',makeShape()));
 p.data=groupSelection(p.data,['shape-a','shape-b']);p.data=duplicateElements(p.data,['shape-b']).data;
 const portable=toPortable(p);assert.deepEqual(toPortable(fromPortable(portable)).nodes,portable.nodes);
 const f=renderStatic(portable),html=f.files.get('index.html')!;assert.match(html,/aria-label="Directional marker"/);assert.match(html,/linearGradient/);assert.match(html,/marker-end/);assert.doesNotMatch(html,/style="/);assert.equal(auditBuild(portable,f).errors,0);assert.equal((await buildWebsite(portable)).manifest.quality.errors,0);
 p.data=applyShape(p.data,'shape-a',{...shape,label:''});assert.throws(()=>renderStatic(toPortable(p)),/label/);
});
