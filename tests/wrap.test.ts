import {test} from 'node:test';
import assert from 'node:assert/strict';
import {alphaContour,defaultPlacement,defaultWrap,withWrap,wrapModes,placementCss,effectivePlacement,PlacementSchema,nodeClass} from '../packages/design/index.ts';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {updatePlacement,editorPlacementCss} from '../apps/studio/src/layers.ts';
import {toPortable,fromPortable,buildWebsite} from '../apps/studio/src/portable.ts';
import {sectionSnapshot} from '../apps/studio/src/reuse.ts';
import {defaultImage} from '../packages/media/index.ts';
import {renderStatic} from '../packages/export-static/render.ts';

test('all wrap modes serialize, produce distinct CSS and retain legacy free placement',async()=>{
 const project=newProject('portfolio',defaultBrand);
 const style=(mode:typeof wrapModes[number])=>withWrap(defaultPlacement,{...defaultWrap,mode});
 for(const mode of wrapModes){
  const p=style(mode);assert.deepEqual(PlacementSchema.parse(p),p);
  project.data=updatePlacement(project.data,'intro',p);
  const portable=toPortable(project),restored=fromPortable(portable);
  assert.deepEqual(restored.data.content.find(b=>b.props.id==='intro')?.props.design?.placement,p);
  const css=renderStatic(portable).files.get('assets/site.css')!;
  assert.ok(css.includes(placementCss(nodeClass('intro')+'-placement',effectivePlacement(p,true)!)));
  if(mode==='square')assert.match(css,/float:left!important;clear:none!important/);
  if(mode==='behind'||mode==='front')assert.equal(p.z,mode==='behind'?-1:1);
 }
 assert.equal(PlacementSchema.parse(defaultPlacement).wrap,undefined);
 assert.throws(()=>PlacementSchema.parse({...defaultPlacement,wrap:defaultWrap}));
 assert.throws(()=>PlacementSchema.parse({...style('tight'),wrap:{...defaultWrap,mode:'tight',contour:{assetId:'img-test',points:[[0,0],[100,0],[101,100]]}}}));
 assert.equal(effectivePlacement(style('square'),false)?.wrap?.mode,'inline');
 assert.match(editorPlacementCss(project.data),/clear:both/);
 await buildWebsite(toPortable(project));
});
test('alpha contour distinguishes convex envelope and open concave edges, rejects invisible mask and handles stale assets',()=>{
 const w=8,h=8,alpha=new Uint8ClampedArray(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(y<2||y>=6||x<2)alpha[y*w+x]=255;
 const tight=alphaContour(alpha,w,h,'tight'),through=alphaContour(alpha,w,h,'through');
 assert.equal(tight.length,4);assert.ok(through.some(([x,y])=>x===25&&y>25&&y<75));assert.ok(through.length>tight.length);
 const p=withWrap(defaultPlacement,{...defaultWrap,mode:'through',contour:{assetId:'img-test',points:through}});
 assert.match(placementCss('test',p),/shape-outside:polygon\(/);
 assert.equal(effectivePlacement(p,true,'img-other')?.wrap?.mode,'square');
 assert.deepEqual(effectivePlacement(p,true,'img-test'),p);
 assert.throws(()=>alphaContour(new Uint8ClampedArray(w*h),w,h,'tight'),/no visible contour/);
 const snapshot=sectionSnapshot({type:'Image',props:{id:'image',...defaultImage,assetId:'img-test',design:{placement:p}}});assert.equal(snapshot.props.design?.placement?.wrap?.mode,'square');assert.ok(!JSON.stringify(snapshot).includes('img-test'));assert.ok(!JSON.stringify(snapshot).includes('contour'));
});
