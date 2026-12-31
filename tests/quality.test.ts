import {test} from 'node:test';
import assert from 'node:assert/strict';
import {auditBuild,budgets,colorContrast} from '../packages/quality/index.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {parseProject} from '../packages/schema/index.ts';
import {cafe,portfolio,withMessageOrder} from '../fixtures/projects.ts';
import {newProject,moveSibling} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {toPortable,buildWebsite} from '../apps/studio/src/portable.ts';

test('static quality reports measure compressed budgets and preserve selected-only assets',async()=>{
 for(const p of [cafe,portfolio,withMessageOrder()]){
  const r=renderStatic(p),report=auditBuild(p,r);
  assert.equal(report.errors,0,JSON.stringify(report.issues));
  assert.ok(report.metrics.jsGzipBytes<=budgets.compressedJs);assert.ok(report.metrics.cssGzipBytes<=budgets.compressedCss);
  assert.equal(report.metrics.htmlPages,p.pages.length);
  assert.ok(report.metrics.totalBytes>0);
  assert.equal(report.metrics.jsGzipBytes===0,!p.requested.includes('order.message'));
 }
 assert.equal(colorContrast('#000000','#ffffff'),21);
 const blank=renderStatic(toPortable(newProject('blank',defaultBrand)));
 const p=toPortable(newProject('blank',defaultBrand));
 const a=auditBuild(p,blank);assert.ok(a.warnings>0);assert.equal(a.errors,0);assert.ok(a.issues.some(i=>i.message.includes('main heading')));
 const {manifest}=await buildWebsite(cafe);assert.equal(manifest.quality.errors,0);
});

test('quality audit detects missing generated routes/assets, invalid anchors, duplicate ids and unsafe markup',()=>{
 const r=renderStatic(cafe);
 const html=r.files.get('index.html')!;
 r.files.set('index.html',html.replace('</main>','<a href="#missing">Broken</a><img src="./missing.png" alt="" width="1" height="1"><a href="https://example.test/">External</a><p id="top" onclick="bad()">Test</p><script>bad()</script></main>'));
 r.files.delete('assets/site.css');r.files.set('_headers','');
 const a=auditBuild(cafe,r);
 for(const phrase of ['Missing anchor','Missing generated target','Unexpected external','Duplicate HTML id','Unexpected inline handler','Unexpected inline script','Missing generated header'])assert.ok(a.issues.some(i=>i.level==='error'&&i.message.includes(phrase)),phrase);
 assert.throws(()=>parseProject({...cafe,pages:[...cafe.pages,{id:'asset-route',path:'/assets',title:'Assets',root:[]}]}),/reserved/);
});

test('100-block document benchmark preserves ordering and measures build work',()=>{
 const draft=newProject('blank',defaultBrand);
 draft.data.content=Array.from({length:100},(_,i)=>({type:'Paragraph',props:{id:'block-'+i,text:'Example paragraph '+i}}));
 const start=performance.now();
 const moved=moveSibling(draft.data,'block-99',-1);
 const p=toPortable({...draft,data:moved}),r=renderStatic(p),a=auditBuild(p,r);
 const elapsed=performance.now()-start;
 assert.equal(moved.content[98]?.props.id,'block-99');assert.equal(p.pages[0]?.root.length,100);assert.equal(a.errors,0);
 console.log('100-block move + portable conversion + render + audit: '+elapsed.toFixed(1)+' ms (Node, not browser input latency)');
});

test('draft review locates visible missing media, sample content and unavailable links even before rendering',async()=>{
 const {reviewDraft}=await import('../apps/studio/src/review.ts');const {defaultImage}=await import('../packages/media/index.ts');
 const draft=newProject('blank',defaultBrand);
 draft.data.content=[{type:'Image',props:{id:'missing-image',...defaultImage}},{type:'Paragraph',props:{id:'sample',text:'Add your text.'}},{type:'Image',props:{id:'hidden',...defaultImage,hidden:true}},{type:'CTA',props:{id:'cta',title:'Action',description:'Description',label:'',target:'none'}}];
 const issues=reviewDraft(draft);assert.ok(issues.some(i=>i.level==='error'&&i.message.includes('missing-image')));assert.ok(issues.some(i=>i.area==='Content'&&i.message.includes('sample')));assert.ok(issues.some(i=>i.area==='Links & assets'&&i.message.includes('cta')));assert.ok(!issues.some(i=>i.message.includes('hidden')));
});
test('audit reports page metrics and rejects untrusted responsive candidates',()=>{
 const r=renderStatic(cafe);const report=auditBuild(cafe,r);assert.equal(report.metrics.pages.length,cafe.pages.length);assert.equal(report.metrics.responsiveVariants,0);
 r.files.set('index.html',r.files.get('index.html')!.replace('</main>','<img src="./missing.png" srcset="https://example.test/a.png 480w" sizes="100vw" width="480" height="240" alt="Image"></main>'));
 assert.ok(auditBuild(cafe,r).issues.some(i=>i.level==='error'&&i.message.includes('responsive image candidate')));
});
