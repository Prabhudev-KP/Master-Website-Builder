import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium,type Page} from 'playwright';
import {newProject,type Preset,type WorkspaceProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {layoutIds,lightingIds,presetIds,groupModes,defaultGroup,defaultPlacement,geometryOf,defaultWrap,withWrap} from '../packages/design/index.ts';
import {defaultImage,assetPath,type MediaAsset} from '../packages/media/index.ts';
import {toPortable,previewHTML,buildWebsite} from '../apps/studio/src/portable.ts';
import {groupSelection,layerEntries,updatePlacement} from '../apps/studio/src/layers.ts';
import {makeBackup,parseBackup} from '../apps/studio/src/storage.ts';
import {brandSnapshot,sectionSnapshot,insertSection,libraryBackup,parseLibraryBackup,type SectionEntry,type ReuseLibrary} from '../apps/studio/src/reuse.ts';
import {duplicatePage} from '../apps/studio/src/transactions.ts';
import {useSharedLayout} from '../apps/studio/src/pages.ts';
import {unzipSync,strFromU8} from 'fflate';

const launch=()=>chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN1sAAAAASUVORK5CYII=';
const asset:MediaAsset={id:'img-visible',name:'Visible photograph',data:png,width:1,height:1,originalBytes:100};
const privateAsset:MediaAsset={...asset,id:'img-hidden',name:'Private photograph'};
const widths=[320,390,768,1440];

test('M2 responsive acceptance: every supported aesthetic, layout, lighting, starter and container at four viewport widths',async()=>{
 const browser=await launch();
 try{
  const page=await browser.newPage({reducedMotion:'reduce'});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  const requests:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  const scenarios:{name:string;project:WorkspaceProject}[]=[];
  const add=(name:string,project:WorkspaceProject)=>scenarios.push({name,project});
  for(const starter of ['cafe','portfolio','landing','blank','blog','mix'] as Preset[])add('starter '+starter,newProject(starter,defaultBrand));
  for(const aesthetic of presetIds)add('aesthetic '+aesthetic,newProject('cafe',{...defaultBrand,design:{version:1,aesthetic,intensity:100}}));
  for(const layout of layoutIds){const p=newProject('cafe',{...defaultBrand,layout});add('layout '+layout,p);if(layout==='sidebar')add('shared sidebar',useSharedLayout(p));}
  for(const lighting of lightingIds)add('lighting '+lighting,newProject('cafe',{...defaultBrand,lighting}));
  for(const mode of groupModes){const p=newProject('cafe',defaultBrand);p.data=groupSelection(p.data,['hero','menu'],{...defaultGroup,mode,columns:4});add('container '+mode,p);}
  const failures:string[]=[];
  for(const {name,project} of scenarios){
   const portable=toPortable(project),html=previewHTML(portable);
   await page.goto('data:text/html;charset=utf-8,'+encodeURIComponent(html));
   for(const width of widths){
    await page.setViewportSize({width,height:850});
    const size=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,main:!!document.querySelector('main')}));
    if(size.scroll>size.width+1||!size.main)failures.push(name+' @ '+width+': '+JSON.stringify(size));
   }
  }
  console.log('M2 responsive matrix: '+scenarios.length+' scenarios × '+widths.length+' viewport widths = '+(scenarios.length*widths.length)+' checks.');
  assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await browser.close();}
});

function recoveryFixture(){
 let p=useSharedLayout(newProject('cafe',{...defaultBrand,name:'M2 Recovery Café',layout:'bento',design:{version:1,aesthetic:'organic',intensity:80}}));
 p=duplicatePage(p,'home','/story','Story').project;
 p.media=[asset,privateAsset];p.exportOptions={basket:true,message:false,destination:''};
 p.data.content.push({type:'Image',props:{...defaultImage,id:'public-photo',assetId:asset.id,alt:'Visible photograph'}},{type:'Image',props:{...defaultImage,id:'private-photo',assetId:privateAsset.id,alt:'Private photograph',hidden:true}});
 p.data=groupSelection(p.data,['hero','menu','public-photo','private-photo'],{...defaultGroup,mode:'stack'});
 const hero=layerEntries(p.data).find(r=>r.id==='hero')!;hero.block.props.locked=true;
 const paragraph={type:'Paragraph' as const,props:{id:'template',text:'Sensitive source text'}};
 const section:SectionEntry={id:'reuse-m2',name:'Recovery section',kind:'section',revision:1,block:sectionSnapshot(paragraph),includeText:false};
 p=insertSection(p,'home',section);
 const library:ReuseLibrary={revision:1,entries:[section,{id:'kit-m2',name:'Recovery kit',kind:'brand',revision:1,brand:brandSnapshot(p.brand)}]};
 return {p,library};
}
const contentOf=(p:WorkspaceProject)=>({brand:p.brand,data:p.data,site:p.site,media:p.media,sectionLinks:p.sectionLinks,exportOptions:p.exportOptions});
async function restore(page:Page,file:string,backup:Buffer,library:Buffer){
 await page.goto(pathToFileURL(file).href);
 await page.getByLabel('Restore workspace backup').setInputFiles({name:'workspace.json',mimeType:'application/json',buffer:backup});
 await page.getByText('Restored 1 project as independent copies.',{exact:false}).waitFor();
 await page.getByRole('button',{name:/M2 Recovery Café.*Local draft/}).click();
 await page.getByRole('button',{name:'Reusable library'}).click();
 const panel=page.getByRole('dialog',{name:'Reusable library'});
 await panel.getByLabel('Import library backup').setInputFiles({name:'library.json',mimeType:'application/json',buffer:library});
 await panel.getByText('Library backup imported.').waitFor();
 await panel.getByRole('option',{name:'Recovery section · v1'}).waitFor({state:'attached'});
 assert.equal(await panel.getByText('Unavailable template',{exact:true}).count(),0);
 const [libDownload]=await Promise.all([page.waitForEvent('download'),panel.getByRole('button',{name:'Download library backup'}).click()]);
 const savedLibrary=await readFile((await libDownload.path())!);
 await panel.getByRole('button',{name:'Close',exact:true}).click();
 return savedLibrary;
}
async function inspect(page:Page){
 await page.getByRole('button',{name:'Layers & layout'}).click();
 const layers=page.getByRole('dialog',{name:'Layers and layout'});
 await layers.getByRole('button',{name:/Unlock Hero/}).waitFor();
 await layers.getByRole('button',{name:/Show Image/}).waitFor();
 await layers.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('button',{name:'Review & export'}).click();
 const frame=page.frameLocator('iframe[title="Generated website preview"]');
 await frame.getByAltText('Visible photograph').waitFor();assert.equal(await frame.getByAltText('Private photograph').count(),0);
 await page.getByText('No blocking issues',{exact:true}).waitFor();
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/Download website ZIP/}).click()]);
 const zip=unzipSync(await readFile((await download.path())!));assert.ok(zip[assetPath(asset)]);assert.ok(!zip[assetPath(privateAsset)]);assert.ok(zip['story/index.html']);
 assert.doesNotMatch(strFromU8(zip['index.html']!),/Private photograph/);
 await page.getByRole('button',{name:'← Back to editor'}).click();
 await page.getByRole('button',{name:'← Projects'}).click();
 const [backup]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download workspace backup'}).click()]);return readFile((await backup.path())!);
}
test('M2 clean-profile recovery, cross-slot keyboard move, actual previous-release rollback and upgrade round trip',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8')),file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const previous=process.env.MWB_ROLLBACK_PREVIEW;assert.ok(previous,'Provide the actual v0.0.15 preview built from the pinned release commit');
 const {p,library}=recoveryFixture(),initial=Buffer.from(JSON.stringify(makeBackup([p]))),lib=Buffer.from(JSON.stringify(libraryBackup(library)));
 const browser=await launch();
 try{
  const a=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});const page=await a.newPage();page.setDefaultTimeout(15000);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  const currentLib=await restore(page,file,initial,lib);
  // Move an unlocked image to the page root and undo, then assert the protected component still exists.
  await page.getByRole('button',{name:'Layers & layout'}).click();
  const panel=page.getByRole('dialog',{name:'Layers and layout'});
  await panel.getByLabel('Move layer between containers').selectOption('public-photo');
  await panel.getByLabel('Move layer destination').selectOption('root');
  await panel.getByRole('button',{name:'Move to destination'}).focus();await page.keyboard.press('Enter');
  await panel.getByText('Layer moved to destination.').waitFor();
  await panel.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('button',{name:'↶ Undo',exact:true}).click();
  await page.getByText('Draft saved locally',{exact:true}).waitFor();
  const current=await inspect(page);await page.getByText('v'+version+' · Drafts stay on this device',{exact:true}).waitFor();assert.deepEqual(contentOf(parseBackup(JSON.parse(current.toString()))[0]!),contentOf(parseBackup(JSON.parse(initial.toString()))[0]!));
  await page.reload();await page.getByRole('button',{name:/M2 Recovery Café.*Local draft/}).click();await page.frameLocator('iframe').getByAltText('Visible photograph').waitFor();
  assert.deepEqual(errors,[]);await a.close();
  const b=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});const rollback=await b.newPage();rollback.setDefaultTimeout(15000);
  const rollbackLib=await restore(rollback,previous,current,currentLib);
  const previousBackup=await inspect(rollback);await rollback.getByText('v0.0.15 · Drafts stay on this device',{exact:true}).waitFor();
  assert.deepEqual(contentOf(parseBackup(JSON.parse(previousBackup.toString()))[0]!),contentOf(parseBackup(JSON.parse(current.toString()))[0]!));
  assert.deepEqual(parseLibraryBackup(JSON.parse(rollbackLib.toString())).entries,parseLibraryBackup(JSON.parse(currentLib.toString())).entries);await b.close();
  const c=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});const upgrade=await c.newPage();upgrade.setDefaultTimeout(15000);
  await restore(upgrade,file,previousBackup,rollbackLib);const final=await inspect(upgrade);
  assert.deepEqual(contentOf(parseBackup(JSON.parse(final.toString()))[0]!),contentOf(parseBackup(JSON.parse(initial.toString()))[0]!));
  const build=await buildWebsite(toPortable(parseBackup(JSON.parse(final.toString()))[0]!));assert.ok(build.manifest.files.length>0);
  await c.close();
 }finally{await browser.close();}
});

// Acceptance fixture combines the extension geometry, wrap, hidden assets,
// nested composition, shared layouts and multi-page data in one real backup.
test('M2 extension integrated recovery across v0.0.20 and current release preserves compositing and exported pages',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8')),file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const previous=process.env.MWB_EXTENSION_PREVIEW;assert.ok(previous,'Provide pinned v0.0.20 standalone build');
 const {p:original,library}=recoveryFixture();
 const group=original.data.content.find(b=>b.type==='Group');assert.ok(group&&group.type==='Group');
 group.props.layout={...defaultGroup,mode:'canvas'};
 group.props.children.push({type:'Paragraph',props:{id:'overlay-text',text:'Readable overlay text'}});
 original.data=updatePlacement(original.data,'public-photo',{...defaultPlacement,x:10,y:32,width:50,height:160,z:1,opacity:75,blend:'screen'});
 original.data=updatePlacement(original.data,'overlay-text',{...defaultPlacement,x:10,y:32,width:50,height:100,z:2,blend:'multiply',tablet:{...geometryOf(defaultPlacement),x:12,y:48,width:60,height:100},mobile:{...geometryOf(defaultPlacement),x:5,y:80,width:90,height:80}});
 // Root-level normal-flow text with a separate wrapping block.
 original.data.content.push({type:'Image',props:{...defaultImage,id:'wrap-photo',assetId:asset.id,alt:'Wrapped photograph'}},{type:'Paragraph',props:{id:'wrap-caption',text:'Text beside a wrapped image. '.repeat(12)}});
 original.data=updatePlacement(original.data,'wrap-photo',withWrap({...defaultPlacement,width:30},{...defaultWrap,mode:'square'}));
 // A second copy of the complete composition uses fresh layer IDs and shared media.
 const p=duplicatePage(original,'home','/composition','Composition').project;
 const initial=Buffer.from(JSON.stringify(makeBackup([p]))),lib=Buffer.from(JSON.stringify(libraryBackup(library)));
 const canonical=contentOf(parseBackup(JSON.parse(initial.toString()))[0]!);
 const browser=await launch();
 try{
  let saved=initial,savedLibrary=lib;
  for(const release of [file,previous,file]){
   const ctx=await browser.newContext({viewport:{width:1920,height:1080},acceptDownloads:true});
   const page=await ctx.newPage();page.setDefaultTimeout(20000);
   const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
   savedLibrary=Buffer.from(await restore(page,release,saved,savedLibrary));
   await page.getByRole('button',{name:'Review & export'}).click();
   const frame=page.frameLocator('iframe[title="Generated website preview"]');
   const overlay=frame.locator('#overlay-text'),image=frame.locator('#public-photo'),wrap=frame.locator('#wrap-photo');
   await overlay.waitFor();await image.waitFor();
   assert.ok(await overlay.evaluate(e=>e.ownerDocument.documentElement.clientWidth)>=1024,'Desktop preview must exercise desktop CSS, not the tablet override');
   assert.equal(await overlay.evaluate(e=>getComputedStyle(e).mixBlendMode),'multiply');
   assert.equal(await image.evaluate(e=>getComputedStyle(e).opacity),'0.75');
   assert.equal(await wrap.evaluate(e=>getComputedStyle(e).cssFloat),'left');
   const a=await overlay.boundingBox(),b=await image.boundingBox();assert.ok(a&&b);assert.ok(Math.abs(a.x-b.x)<2&&Math.abs(a.y-b.y)<2,JSON.stringify({overlay:a,image:b}));
   await page.getByRole('button',{name:'Mobile',exact:true}).click();
   for(let n=0;n<40;n++){if(await overlay.evaluate(e=>getComputedStyle(e).top)==='80px')break;await new Promise(ok=>setTimeout(ok,100));}
   assert.equal(await overlay.evaluate(e=>getComputedStyle(e).top),'80px');assert.equal(await image.evaluate(e=>getComputedStyle(e).position),'static');assert.equal(await wrap.evaluate(e=>getComputedStyle(e).cssFloat),'none');
   await page.getByRole('button',{name:'← Back to editor'}).click();
   saved=Buffer.from(await inspect(page));
   const restored=parseBackup(JSON.parse(saved.toString()))[0]!;
   assert.deepEqual(contentOf(restored),canonical);
   assert.deepEqual(parseLibraryBackup(JSON.parse(savedLibrary.toString())).entries,library.entries);
   const generated=await buildWebsite(toPortable(restored));
   const zip=unzipSync(generated.zip);assert.ok(zip['composition/index.html']);assert.ok(zip['story/index.html']);assert.ok(zip[assetPath(asset)]);assert.ok(!zip[assetPath(privateAsset)]);
   assert.match(strFromU8(zip['composition/index.html']!),/Readable overlay text/);
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await ctx.close();
  }
 }finally{await browser.close();}
});
