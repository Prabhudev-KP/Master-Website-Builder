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

test('responsive variants are validated, counted and exported with local fallback and offline preview',async()=>{
 const {variantPath,mediaEncodedSize}=await import('../packages/media/index.ts');const {auditBuild}=await import('../packages/quality/index.ts');
 const {deflateSync}=await import('node:zlib');
 // Real RGB PNGs, including CRCs and compressed scanlines.
 function raster(w:number,h:number){
  const chunk=(tag:string,body:Buffer)=>{const n=Buffer.alloc(4);n.writeUInt32BE(body.length);const b=Buffer.concat([Buffer.from(tag),body]);let crc=0xffffffff;for(const v of b){crc^=v;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}const c=Buffer.alloc(4);c.writeUInt32BE((crc^0xffffffff)>>>0);return Buffer.concat([n,b,c]);};
  const head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=2;const raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)raw[(w*3+1)*y+1+x*3]=(x+y)%255;
  return 'data:image/png;base64,'+Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]).toString('base64');
 }
 const variant={width:480 as const,height:240,data:raster(480,240)};
 const asset:MediaAsset={id:'img-responsive',name:'Responsive',width:1200,height:600,data:raster(1200,600),originalBytes:10000,variants:[variant]};
 assert.deepEqual(MediaSchema.parse([asset]),[asset]);assert.equal(mediaEncodedSize(asset),asset.data.length+variant.data.length);assert.throws(()=>MediaSchema.parse([{...asset,variants:[variant,variant]}]));assert.throws(()=>MediaSchema.parse([{...asset,variants:[{...variant,height:241}]}]));
 const draft=newProject('blank',defaultBrand);draft.media=[asset];draft.data.content=[{type:'Image',props:{id:'photo',...defaultImage,assetId:asset.id,alt:'Responsive photo'}}];
 const p=toPortable(draft),r=renderStatic(p),html=r.files.get('index.html')!;
 assert.ok(html.includes(variantPath(asset,variant)+' 480w'));assert.ok(html.includes(assetPath(asset)+' 1200w'));assert.ok(r.binaryFiles.has(variantPath(asset,variant)));assert.ok(previewHTML(p,'home').includes(variant.data+' 480w'));assert.deepEqual(fromPortable(p).media,[asset]);
 const audit=auditBuild(p,r);assert.equal(audit.errors,0,JSON.stringify(audit.issues));assert.equal(audit.metrics.responsiveVariants,1);assert.equal(audit.metrics.pages[0]?.responsiveImages,1);r.binaryFiles.delete(variantPath(asset,variant));assert.ok(auditBuild(p,r).errors>0);
});
