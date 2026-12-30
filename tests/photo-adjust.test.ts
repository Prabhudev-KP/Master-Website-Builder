import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PhotoAdjustSchema,defaultPhoto,photoPresets,photoSpec,photoCss,photoFilterMarkup,defaultImage,defaultImageEdit,assetPath,bytesOf,type MediaAsset} from '../packages/media/index.ts';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {applyImageEdit} from '../apps/studio/src/toolbox.ts';
import {toPortable,fromPortable,buildWebsite} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {auditBuild} from '../packages/quality/index.ts';

test('photo presets, channel/tone and sharpening filters are generated from bounded values',()=>{
 for(const preset of photoPresets)assert.doesNotThrow(()=>photoSpec({...defaultPhoto,preset}));
 assert.throws(()=>PhotoAdjustSchema.parse({...defaultPhoto,brightness:1000}));
 assert.throws(()=>PhotoAdjustSchema.parse({...defaultPhoto,shadow:{...defaultPhoto.shadow,color:'red;position:fixed'}}));
 const s=photoSpec({...defaultPhoto,temperature:50,tint:-20,highlights:45,shadows:20,sharpen:60,brightness:30});
 assert.ok(s.matrix&&s.tones&&s.kernel);assert.ok(s.css.includes('brightness(1.3)'));assert.notEqual(photoSpec({...defaultPhoto,preset:'vivid',intensity:50}).css,photoSpec({...defaultPhoto,preset:'vivid',intensity:100}).css);
 assert.match(photoFilterMarkup('photo-test',s),/feConvolveMatrix/);assert.throws(()=>photoFilterMarkup('bad" onclick=',s));
});
test('photo processing roundtrips with crop, original media and clean static export',async()=>{
 const a:MediaAsset={id:'img-used',name:'Test image',data:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN1sAAAAASUVORK5CYII=',width:1,height:1,originalBytes:100};
 const draft=newProject('blank',defaultBrand);draft.media=[a];draft.data.content=[{type:'Image',props:{...defaultImage,id:'first',assetId:a.id,alt:'Photo'}},{type:'Image',props:{...defaultImage,id:'second',assetId:a.id,decorative:true}}];
 const edit={...defaultImageEdit,crop:{x:10,y:10,width:80,height:80},photo:{...defaultPhoto,preset:'warm' as const,sharpen:44,shadow:{...defaultPhoto.shadow,enabled:true}}};
 draft.data=applyImageEdit(draft.data,'first',{imageEdit:edit},draft.media);
 const p=toPortable(draft),first=p.nodes.first;assert.ok(first?.type==='image'&&first.imageEdit?.photo?.preset==='warm');assert.deepEqual(toPortable(fromPortable(p)).nodes,p.nodes);
 const f=renderStatic(p);assert.equal(auditBuild(p,f).errors,0);assert.deepEqual(f.binaryFiles.get(assetPath(a)),bytesOf(a.data));const html=f.files.get('index.html')!;assert.match(html,/feColorMatrix/);assert.match(html,/feConvolveMatrix/);assert.doesNotMatch(html,/style="/);assert.match(photoCss('a',edit.photo,'photo-test'),/box-shadow:/);
 const second=p.nodes.second;assert.ok(second?.type==='image'&&!second.imageEdit);assert.equal((await buildWebsite(p)).manifest.quality.errors,0);
 draft.data=applyImageEdit(draft.data,'first',{imageEdit:{...edit,photo:undefined}},draft.media);const reset=toPortable(draft).nodes.first;assert.ok(reset?.type==='image'&&reset.imageEdit?.crop&&!reset.imageEdit.photo);
});
