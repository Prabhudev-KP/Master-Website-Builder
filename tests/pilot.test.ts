import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newProject,presetIds,starterChoices,validateProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {addStaticPost,deletePage,pageList,siteOf} from '../apps/studio/src/pages.ts';
import {toPortable,fromPortable,buildWebsite} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {makeBackup,parseBackup} from '../apps/studio/src/storage.ts';
test('all pilot starters build and round-trip with selected-only content',async()=>{
 for(const preset of presetIds){
  const p=newProject(preset,defaultBrand,starterChoices(preset));const portable=toPortable(p),out=renderStatic(portable);
  assert.deepEqual(toPortable(fromPortable(portable)).nodes,portable.nodes);
  assert.ok(out.files.has('index.html'));assert.equal((await buildWebsite(portable)).manifest.quality.errors,0);
  if(preset!=='cafe')assert.equal(out.files.has('assets/basket.js'),false);
 }
 const p=newProject('mix',defaultBrand,['menu','blog','header','footer']);const v=toPortable(p),out=renderStatic(v);
 assert.ok(out.files.has('blog/welcome/index.html'));assert.match(out.files.get('index.html')!,/Masala dosa/);
 assert.doesNotMatch(out.files.get('index.html')!,/visual-hero"/);assert.ok(v.shared?.header&&v.shared.footer);
 assert.equal(parseBackup(makeBackup([p]))[0]?.preset,'mix');
 assert.throws(()=>newProject('mix',defaultBrand,['hero','hero']));
});
test('static post creation is atomic, nested routes link and duplicate or invalid routes are rejected',()=>{
 const p=newProject('blog',defaultBrand);const next=addStaticPost(p,'New <article>','/blog/new-article','A summary','new-article');
 assert.equal(pageList(p).length,2);assert.equal(pageList(next.project).length,3);
 assert.equal(siteOf(next.project).layout.content.length,2);assert.doesNotThrow(()=>validateProject(next.project));
 const out=renderStatic(toPortable(next.project));
 assert.match(out.files.get('index.html')!,/href="[^"]*blog\/new-article\/"/);
 assert.match(out.files.get('blog/new-article/index.html')!,/New &lt;article&gt;/);
 assert.throws(()=>addStaticPost(next.project,'Dup','/blog/new-article',''));
 assert.throws(()=>addStaticPost(p,'Bad','/other',''));
 assert.doesNotThrow(()=>toPortable(deletePage(next.project,next.id)));
});
