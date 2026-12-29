import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultPlacement,defaultGroup,defaultWrap,geometryAt,geometryOf,placementCss,placementRegion,PlacementSchema,withWrap,snapGeometry,blendModes,nodeClass} from '../packages/design/index.ts';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {updatePlacement,groupSelection,layerEntries,reparentLayer,toggleLayer,editorPlacementCss,supportsFloat} from '../apps/studio/src/layers.ts';
import {toPortable,fromPortable,buildWebsite} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';

test('independent responsive placement preserves legacy flow and composes validated layers',async()=>{
 const p={...defaultPlacement,x:20,y:40,tablet:{...geometryOf(defaultPlacement),x:7,y:60},mobile:{...geometryOf(defaultPlacement),x:10,y:120,width:80,height:100},opacity:65,blend:'multiply' as const,isolate:true};
 assert.equal(geometryAt(defaultPlacement,'mobile').mode,'flow');assert.equal(geometryAt(defaultPlacement,'tablet').mode,'free');
 const css=placementCss('item',p);assert.match(css,/@media\(min-width:768px\) and \(max-width:1023px\)/);assert.match(css,/left:7%!important/);assert.match(css,/left:10%!important;top:120px!important/);assert.match(css,/opacity:0.65!important;mix-blend-mode:multiply!important;isolation:isolate!important/);
 assert.match(placementRegion('.surface',[p]),/max-width:767px.*min-height:220px/);
 assert.match(placementCss('item',p,'mobile'),/left:10%!important/);assert.doesNotMatch(placementCss('item',p,'mobile'),/@media/);
 assert.equal(blendModes.length,16);assert.throws(()=>PlacementSchema.parse({...p,opacity:101}));assert.throws(()=>PlacementSchema.parse({...p,blend:'url(bad)'}));assert.throws(()=>PlacementSchema.parse({...p,mobile:{...p.mobile,x:-1}}));
 const wrapped=withWrap(p,{...defaultWrap,mode:'square'});assert.equal(wrapped.mobile,undefined);assert.equal(wrapped.tablet,undefined);assert.throws(()=>PlacementSchema.parse({...wrapped,mobile:p.mobile}));
 const project=newProject('portfolio',defaultBrand);project.data=updatePlacement(project.data,'intro',p);
 const portable=toPortable(project);assert.deepEqual(fromPortable(portable).data.content.find(b=>b.props.id==='intro')?.props.design?.placement,p);
 assert.ok(renderStatic(portable).files.get('assets/site.css')!.includes(placementCss(nodeClass('intro')+'-placement',p)));await buildWebsite(portable);
});
test('composition groups allow nested grouping, floats and cross-slot movement without changing layer IDs',()=>{
 const project=newProject('portfolio',defaultBrand);let d=groupSelection(project.data,['hero','intro'],{...defaultGroup,mode:'canvas'});const outer=d.content.find(x=>x.type==='Group')!.props.id;
 d=groupSelection(d,['hero','intro'],{...defaultGroup,mode:'canvas'});const rows=layerEntries(d),inner=rows.find(r=>r.block.type==='Group'&&r.id!==outer)!;
 assert.equal(inner.parent,outer+':children');assert.equal(supportsFloat(rows,rows.find(r=>r.id==='intro')!),true);
 d=updatePlacement(d,'intro',withWrap(defaultPlacement,{...defaultWrap,mode:'square'}));
 assert.match(editorPlacementCss(d),/float:left!important/);
 project.data=d;assert.match(renderStatic(toPortable(project)).files.get('assets/site.css')!,/float:left!important/);
 d=reparentLayer(d,'intro',outer+':children');assert.equal(layerEntries(d).find(r=>r.id==='intro')?.parent,outer+':children');
 d=toggleLayer(d,'intro','locked');assert.throws(()=>updatePlacement(d,outer,{...defaultPlacement,blend:'screen'}),/Unlock/);
});
test('snap coordinates follow grid, edges, centers and nearby sibling edges with bounded geometry',()=>{
 const size={...geometryOf(defaultPlacement),width:40};const peer={...size,x:13,y:80};
 assert.deepEqual(snapGeometry(29.8,82,size,[peer],true),{x:30,y:80});
 assert.deepEqual(snapGeometry(13.8,79,size,[peer],true),{x:13,y:80});
 assert.deepEqual(snapGeometry(15.2,21.2,size,[],true),{x:16,y:24});
 assert.deepEqual(snapGeometry(99,9000,size,[],false),{x:60,y:6000});
});
