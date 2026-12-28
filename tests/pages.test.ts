import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newProject,validateProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {deletePage,pageList,siteOf,useSharedLayout} from '../apps/studio/src/pages.ts';
import {toPortable,fromPortable,previewHTML} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {parseProject} from '../packages/schema/index.ts';
import {makeBackup,parseBackup} from '../apps/studio/src/storage.ts';

function fixture(){
 let p=useSharedLayout(newProject('cafe',defaultBrand));
 const s=siteOf(p);s.pages.push({id:'page-about',path:'/company/about',title:'About',description:'About & "description"',data:{root:{props:{title:'About'}},content:[{type:'Hero',props:{id:'hero',eyebrow:'Company',title:'Our story',description:'Details'}}]}});
 const header=s.layout.content.find(b=>b.type==='Header')!;
 if(header.type==='Header')header.props.navigation.push({type:'NavItem',props:{id:'about-link',label:'Our story',target:'page:page-about'}},{type:'NavItem',props:{id:'home-link',label:'Home page',target:'page:home'}});
 p={...p,site:s};
 return validateProject(p);
}
test('multi-page data, shared layout, distinct IDs, SEO, relative navigation, and backup round trip',()=>{
 const p=fixture(),portable=toPortable(p);
 assert.equal(portable.pages.length,2);assert.ok(portable.shared?.header);assert.ok(portable.shared?.footer);
 const out=renderStatic(portable);
 assert.match(out.files.get('index.html')!,/href="\.\/company\/about\/" data-page="page-about"/);
 const about=out.files.get('company/about/index.html')!;
 assert.match(about,/href="\.\.\/\.\.\/" data-page="home"/);
 assert.match(about,/name="description" content="About &amp; &quot;description&quot;"/);
 assert.match(about,/Our story/);assert.match(about,/visual-footer/);assert.doesNotMatch(about,/data-basket|<script/);
 assert.equal(renderStatic(toPortable(fromPortable(portable))).files.get('company/about/index.html'),about);
 assert.deepEqual(parseBackup(makeBackup([p])),[p]);
 assert.match(previewHTML(portable,'page-about'),/mwb-preview-page/);
 assert.equal(pageList(p).length,2);
});
test('reject duplicate, traversal and dangling page links; remove route only after unlinking',()=>{
 const draft=fixture(),site=siteOf(draft);
 assert.throws(()=>validateProject({...draft,site:{...site,pages:[...site.pages,{...site.pages[0],id:'page-copy'}]}}));
 assert.throws(()=>validateProject({...draft,site:{...site,pages:[{...site.pages[0],path:'/../escape'}]}}));
 const renamed=validateProject({...draft,site:{...site,pages:site.pages.map(p=>({...p,path:'/our-story'}))}});
 assert.match(renderStatic(toPortable(renamed)).files.get('index.html')!,/href="\.\/our-story\/"/);
 const portable=toPortable(draft);
 assert.throws(()=>parseProject({...portable,pages:[portable.pages[0]]}));
 const removed=validateProject(deletePage(draft,'page-about'));
 assert.equal(pageList(removed).length,1);
 assert.doesNotMatch(JSON.stringify(toPortable(removed)),/page:page-about/);
 assert.throws(()=>deletePage(draft,'home'));
});
