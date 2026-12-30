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

test('advanced shapes and attached routed connectors preserve local surface geometry',async()=>{
 const {connectorFrame,connectorPath,connectorLayout,defaultPlacement}=await import('../packages/design/index.ts');
 const p={...defaultPlacement,x:10,y:50,width:40,height:90},a={...defaultPlacement,x:5,y:10,width:20,height:60},b={...defaultPlacement,x:65,y:140,width:20,height:60};
 const s={...makeShape('connector'),routing:'elbow' as const,startAttachment:{target:'a',side:'right' as const},endAttachment:{target:'b',side:'left' as const}};
 const targets=[{id:'a',placement:a},{id:'b',placement:b}];const frame=connectorFrame(s,p,targets,'desktop')!;
 assert.match(connectorPath(frame.shape),/ H .* V .* H /);assert.ok(frame.geometry.width>=40);
 assert.notDeepEqual(connectorFrame(s,p,[targets[0]!,{id:'b',placement:{...b,y:200}}],'desktop'),frame);
 assert.notDeepEqual(connectorFrame(s,p,[targets[0]!],'desktop'),frame);
 assert.equal(connectorFrame(s,p,targets,'mobile'),undefined);
 assert.match(connectorLayout(s,p,targets).css('safe'),/d:path\("/);
 const draft=newProject('blank',defaultBrand);draft.data.content=[{type:'Shape',props:{id:'a',shape:makeShape('diamond'),design:{placement:a}}},{type:'Shape',props:{id:'b',shape:makeShape('star'),design:{placement:b}}},{type:'Shape',props:{id:'c',shape:s,design:{placement:p}}}];
 const portable=toPortable(draft);assert.deepEqual(toPortable(fromPortable(portable)).nodes,portable.nodes);
 const out=renderStatic(portable);assert.match(out.files.get('index.html')!,/data-connector-route/);assert.ok([...out.files.values()].some(v=>v.includes('d:path("M ')));
 const copied=duplicateElements(draft.data,['a','b','c']);const n=copied.data.content.at(-1)!;assert.equal(n.type,'Shape');if(n.type==='Shape')assert.equal(n.props.shape.startAttachment?.target,copied.ids[0]);
 draft.data.content.splice(1,1);assert.doesNotThrow(()=>renderStatic(toPortable(draft)));
 for(const kind of ['star','heart','badge','speech','document','check','plus','burst','diamond','hexagon','chevron','divider'] as const)assert.match(shapeSvg(makeShape(kind),'advanced'),/<(?:polygon|path|line)/);
});
