import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MediaSchema,defaultImage,assetPath,bytesOf,rasterDimensions,type MediaAsset} from '../packages/media/index.ts';
import {newProject,validateProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {toPortable,fromPortable,previewHTML,buildWebsite} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {parseProject} from '../packages/schema/index.ts';
import {makeBackup,parseBackup} from '../apps/studio/src/storage.ts';
import {emptyData} from '../apps/studio/src/pages.ts';
import {unzipSync} from 'fflate';
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN1sAAAAASUVORK5CYII=';
const a:MediaAsset={id:'img-used',name:'Test image',data:png,width:1,height:1,originalBytes:100};
const unused={...a,id:'img-unused',name:'Unused'};
test('media rejects duplicate ids, disguised SVG, truncated raster, invalid dimensions and bad paths',()=>{
 assert.deepEqual(rasterDimensions(png),{width:1,height:1});assert.deepEqual(MediaSchema.parse([a]),[a]);
 for(const invalid of [{...a,id:'../escape'},{...a,data:'data:image/svg+xml;base64,PHN2Zz4='},{...a,data:png.slice(0,50)},{...a,width:2}])assert.throws(()=>MediaSchema.parse([invalid]));
 assert.throws(()=>MediaSchema.parse([a,a]));
 assert.throws(()=>MediaSchema.parse(Array.from({length:41},(_,i)=>({...a,id:'img-'+i}))));
});
test('media is project scoped, reusable across pages, selective in ZIP and preserved in JSON/backup',async()=>{
 const draft=newProject('blank',defaultBrand);draft.media=[a,unused];draft.data.content=[{type:'Image',props:{id:'first',...defaultImage,assetId:a.id,alt:'<test description>',ratio:'16x9',fit:'cover',caption:'A <caption>'}}];
 draft.site={home:{id:'home',path:'/',title:'Home',description:''},pages:[{id:'about',path:'/about',title:'About',description:'',data:{...emptyData(),content:[{type:'Image',props:{id:'second',...defaultImage,assetId:a.id,decorative:true}}]}}],layout:emptyData()};
 const p=toPortable(draft);assert.deepEqual(fromPortable(p).media,[a,unused]);assert.deepEqual(parseBackup(makeBackup([draft]))[0]?.media,[a,unused]);
 const result=renderStatic(p);assert.deepEqual([...result.binaryFiles.keys()],[assetPath(a)]);assert.deepEqual(result.binaryFiles.get(assetPath(a)),bytesOf(a.data));assert.match(result.files.get('index.html')!,/src="\.\/assets\/media\/img-used.png"/);assert.match(result.files.get('about/index.html')!,/src="\.\.\/assets\/media\/img-used.png"/);assert.match(result.files.get('index.html')!,/alt="&lt;test description&gt;"/);assert.match(result.files.get('about/index.html')!,/alt=""/);assert.match(result.files.get('index.html')!,/image-fit-cover image-ratio-16x9/);assert.match(result.files.get('index.html')!,/&lt;caption&gt;/);assert.ok(previewHTML(p,'about').includes('src="'+png+'"'));
 const zip=unzipSync((await buildWebsite(p)).zip);assert.ok(zip[assetPath(a)]);assert.ok(!zip[assetPath(unused)]);assert.ok(!Object.keys(zip).some(k=>k.endsWith('.js')));
 assert.throws(()=>validateProject({...draft,media:[unused]}),/missing media/);
 assert.throws(()=>parseProject({...p,media:[unused]}),/Missing image asset/);
 const missing=newProject('blank',defaultBrand);missing.data.content=[{type:'Image',props:{id:'placeholder',...defaultImage}}];assert.throws(()=>renderStatic(toPortable(missing)),/Select an image/);
 missing.media=[a];missing.data.content=[{type:'Image',props:{id:'placeholder',...defaultImage,assetId:a.id}}];assert.throws(()=>renderStatic(toPortable(missing)),/alternative text/);
});

test('image crop validates bounds, preserves source and other placements, and exports safe responsive geometry',async()=>{
 const {defaultImageEdit,cropChange,ImageEditSchema,imageEditCss}=await import('../packages/media/index.ts');
 const {applyImageEdit}=await import('../apps/studio/src/toolbox.ts');const {toggleLayer}=await import('../apps/studio/src/layers.ts');
 const e={...defaultImageEdit,crop:{x:10,y:20,width:60,height:40},rotation:90 as const,flipX:true,focalX:80};
 assert.throws(()=>ImageEditSchema.parse({...e,crop:{x:80,y:0,width:40,height:100}}));
 assert.deepEqual(cropChange(e.crop,'width',30,true),{x:10,y:20,width:30,height:20});
 assert.match(imageEditCss('a',e,{width:800,height:400},'cover','16x9'),/rotate\(90deg\) scale\(-1,1\)/);
 const draft=newProject('blank',defaultBrand);draft.media=[a,unused];draft.data.content=[{type:'Image',props:{id:'first',...defaultImage,assetId:a.id,alt:'Photo'}},{type:'Image',props:{id:'second',...defaultImage,assetId:a.id,decorative:true}}];
 draft.data=applyImageEdit(draft.data,'first',{imageEdit:e},draft.media);
 const p=toPortable(draft);assert.deepEqual(fromPortable(p).media,[a,unused]);assert.deepEqual(toPortable(fromPortable(p)).nodes,p.nodes);assert.equal(p.nodes.second?.type==='image'&&p.nodes.second.imageEdit,undefined);
 const f=renderStatic(p);assert.deepEqual(f.binaryFiles.get(assetPath(a)),bytesOf(a.data));assert.match(f.files.get('index.html')!,/mwb-crop-content/);assert.doesNotMatch(f.files.get('index.html')!,/style="/);assert.ok((await buildWebsite(p)).manifest.quality.errors===0);
 assert.throws(()=>applyImageEdit(toggleLayer(draft.data,'first','locked'),'first',{imageEdit:undefined},draft.media!));
 assert.throws(()=>applyImageEdit(draft.data,'first',{assetId:'img-missing'},draft.media!));
 draft.data=applyImageEdit(draft.data,'first',{assetId:unused.id},draft.media);const first=toPortable(draft).nodes.first;assert.ok(first?.type==='image'&&first.assetId===unused.id&&first.alt===''&&first.imageEdit?.rotation===90);
 draft.data=applyImageEdit(draft.data,'first',{imageEdit:undefined},draft.media);const reset=toPortable(draft).nodes.first;assert.ok(reset?.type==='image'&&!reset.imageEdit);
});
