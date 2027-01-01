import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
test('standalone release preview opens offline and new style studio is interactive',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(12000);
  const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.goto(pathToFileURL(file).href);
  await page.getByRole('button',{name:/Food & Hospitality/}).click();
  await page.getByPlaceholder('e.g. Copperleaf Café').fill('Copperleaf Café');
  await page.getByPlaceholder('A short line that describes your brand').fill('Good food, slow mornings.');
  await page.getByLabel('Layout preset').selectOption('bento');
  await page.getByLabel('Colour & lighting preset').selectOption('neon');
  await page.getByLabel('Entrance animation').selectOption('kinetic');
  await page.getByLabel('Micro-interaction').selectOption('lift');
  await page.getByLabel('Scroll-linked card entry').check();
  await page.getByRole('button',{name:'Replay entrance'}).click();
  assert.equal(await page.locator('.mock-hero h2').evaluate(el=>getComputedStyle(el).animationName),'mwb-enter-kinetic');
  await page.getByRole('heading',{name:'Accessibility check'}).waitFor();
  await page.getByRole('button',{name:'Show all 29 aesthetics'}).click();
  await page.getByRole('button',{name:'Art Deco',exact:true}).click();
  await page.getByRole('button',{name:'Compare styles'}).click();
  await page.getByText('Current style',{exact:true}).waitFor();
  await page.getByRole('button',{name:/Create & open editor/}).click();
  assert.equal(await page.frameLocator('iframe').locator('.mwb-hero h1').evaluate(el=>getComputedStyle(el).animationName),'mwb-enter-kinetic');
  await page.frameLocator('iframe').getByText('Masala dosa',{exact:true}).click();
  await page.getByRole('combobox',{name:'Responsive breakpoint',exact:true}).selectOption('mobile');
  await page.getByRole('spinbutton',{name:'padding',exact:true}).fill('9');
  await page.getByRole('button',{name:'Review & export'}).click();
  const generated=page.frameLocator('iframe[title="Generated website preview"]');
  await generated.getByText('Masala dosa',{exact:true}).waitFor();
  assert.equal(await generated.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(13, 16, 32)');
  await page.getByRole('heading',{name:'Build quality checks'}).waitFor();
  await page.getByText('No blocking issues',{exact:true}).waitFor();
  for(const [label,target] of [['Narrow',320],['Mobile',390]] as const){
   await page.getByRole('button',{name:label,exact:true}).click();
   let measured={width:0,scroll:0};
   for(let i=0;i<30;i++){
    measured=await generated.locator('html').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
    if(measured.width<=target&&measured.width>=target-25)break;
    await new Promise(ok=>setTimeout(ok,100));
   }
   assert.ok(measured.width<=target&&measured.width>=target-25,'viewport fits control width');
   const expected=(measured.scroll<=measured.width?'No overflow':'Horizontal overflow')+' · '+measured.width+' px';
   await page.getByText(expected,{exact:true}).waitFor();
  }
  await generated.getByText('Masala dosa',{exact:true}).waitFor();
  const dish=generated.locator('.cards li').filter({hasText:'Masala dosa'});
  let padding='';for(let i=0;i<20;i++){padding=await dish.evaluate(el=>getComputedStyle(el).padding);if(padding==='9px')break;await new Promise(ok=>setTimeout(ok,100));}assert.equal(padding,'9px');
  assert.equal(await generated.locator('.visual-hero h1').evaluate(el=>getComputedStyle(el).animationName),'mwb-enter-kinetic');
  const scroll=await dish.evaluate(el=>({supported:CSS.supports('animation-timeline:view()'),animation:getComputedStyle(el).animationName}));
  if(scroll.supported)assert.equal(scroll.animation,'mwb-scroll-entry');
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await generated.locator('.visual-hero h1').evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.equal(await dish.evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.equal(await dish.evaluate(el=>getComputedStyle(el).opacity),'1');
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await browser.close();}
});

// Embedded previews can allow scripts but disallow native form submissions.
// Creation must work without the browser dispatching a submit event.
test('sample, blank and every visual starter open in a preview that disallows forms',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const html=await readFile(resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html'),'utf8');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(12000);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://preview.test/**',route=>route.fulfill({contentType:'text/html',body:route.request().url().endsWith('/builder')?html:'<iframe title="Embedded builder" sandbox="allow-scripts allow-same-origin" src="/builder" style="width:100%;height:95vh;border:0"></iframe>'}));
  await page.goto('https://preview.test/');
  const app=page.frameLocator('iframe[title="Embedded builder"]');
  await app.getByRole('button',{name:'Open sample project'}).click();
  await app.getByRole('button',{name:'Review & export'}).waitFor();
  await app.getByRole('button',{name:'Pages & layout'}).click();
  await app.getByLabel('Page title',{exact:true}).fill('Restricted preview page');
  await app.getByRole('button',{name:'Create page'}).click();
  await app.frameLocator('iframe').getByRole('heading',{name:'Restricted preview page'}).waitFor();
  await app.getByRole('button',{name:'← Projects'}).click();
  const logo=Buffer.from(await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#187a5a';ctx.fillRect(0,0,32,32);return canvas.toDataURL('image/png').split(',')[1]!;}),'base64');
  const entries=[/New blank project/,/Blank canvas/,/Food & Hospitality/,/Portfolio/,/Landing page/,/Static blog/,/Custom mix/];
  for(const [i,entry] of entries.entries()){
   await (i===0?app.getByRole('button',{name:entry}):app.locator('.template-card').filter({hasText:entry})).click();
   await app.getByPlaceholder('e.g. Copperleaf Café').fill('New brand '+i);
   await app.getByPlaceholder('A short line that describes your brand').fill('My new website');
   await app.locator('input[type=file]').setInputFiles({name:'brand.png',mimeType:'image/png',buffer:logo});
   await app.getByAltText('Uploaded logo').waitFor();
   await app.getByRole('button',{name:/^Minimalism/}).click();
   await app.getByLabel('Layout preset').selectOption('bento');
   await app.getByLabel('Entrance animation').selectOption('rise');
   await app.getByLabel('Micro-interaction').selectOption('press');
   await app.getByLabel('Colour & lighting preset').selectOption('neon');
   if(i===1)await app.getByPlaceholder('A short line that describes your brand').press('Enter');
   else await app.getByRole('button',{name:/Create & open editor/}).click();
   await app.getByRole('button',{name:'Review & export'}).waitFor();
   await app.getByRole('button',{name:'Brand settings'}).click();
   await app.getByPlaceholder('e.g. Copperleaf Café').fill('Renamed brand '+i);
   await app.getByRole('button',{name:/Save brand & open editor/}).click();
   await app.getByRole('button',{name:'Review & export'}).waitFor();
   await app.getByRole('button',{name:'← Projects'}).click();
   await app.getByRole('button',{name:new RegExp('Renamed brand '+i+'.*Local draft')}).waitFor();
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('standalone media library optimises local uploads, reuses assets, persists and exports used files only',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});page.setDefaultTimeout(12000);
  const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.goto(pathToFileURL(file).href);
  await page.getByRole('button',{name:/New blank project/}).click();
  await page.getByPlaceholder('e.g. Copperleaf Café').fill('Media test');
  await page.getByRole('button',{name:/Create & open editor/}).click();
  await page.getByRole('button',{name:'Media library'}).click();
  const dialog=page.getByRole('dialog',{name:'Media library'});
  const buffer=async(color:string)=>Buffer.from(await page.evaluate(c=>{const canvas=document.createElement('canvas');canvas.width=2000;canvas.height=1000;const ctx=canvas.getContext('2d')!;ctx.fillStyle=c;ctx.fillRect(0,0,2000,1000);return canvas.toDataURL('image/png').split(',')[1]!;},color),'base64');
  const first=await buffer('#1b6548');
  await dialog.getByLabel('Upload image').setInputFiles({name:'garden.png',mimeType:'image/png',buffer:first});
  await dialog.getByRole('button',{name:/garden.*1600 × 800/}).waitFor();
  await dialog.getByLabel('Upload image').setInputFiles({name:'duplicate.png',mimeType:'image/png',buffer:first});
  await dialog.getByText('This image already exists in your library.').waitFor();
  await dialog.getByLabel('Asset name').fill('Garden view');
  await dialog.getByRole('button',{name:'Save name'}).click();
  await dialog.getByLabel('Alternative text').fill('Green garden');
  await dialog.getByRole('button',{name:'Add image to page'}).click();
  await page.frameLocator('iframe').getByAltText('Green garden').waitFor();
  await page.getByRole('button',{name:'Media library'}).click();
  await dialog.getByRole('button',{name:/Garden view/}).click();
  assert.equal(await dialog.getByRole('button',{name:'Delete unused image'}).isDisabled(),true);
  await dialog.getByLabel('Decorative image').check();
  await dialog.getByRole('button',{name:'Add image to page'}).click();
  await page.frameLocator('iframe').locator('.mwb-image img').nth(1).waitFor();
  await page.getByRole('button',{name:'Media library'}).click();
  await dialog.getByLabel('Upload image').setInputFiles({name:'unused.png',mimeType:'image/png',buffer:await buffer('#923b2d')});
  await dialog.getByRole('button',{name:/unused.*1600 × 800/}).waitFor();
  await dialog.getByRole('button',{name:'Close'}).click();
  await page.getByRole('button',{name:'Review & export'}).click();
  const generated=page.frameLocator('iframe[title="Generated website preview"]');
  await generated.getByAltText('Green garden').waitFor();
  const images=generated.locator('.visual-image img');assert.equal(await images.count(),2);assert.equal(await images.nth(1).getAttribute('alt'),'');assert.match(await images.first().getAttribute('src')??'',/^data:image\/(webp|png);base64,/);
  await images.first().scrollIntoViewIfNeeded();assert.equal(await images.first().evaluate(async(el:HTMLImageElement)=>{await el.decode();return el.naturalWidth;}),1600);
  const dl=page.waitForEvent('download');await page.getByRole('button',{name:/Download website ZIP/}).click();const downloaded=await dl;
  const {unzipSync}=await import('fflate');const zip=unzipSync(await readFile((await downloaded.path())!));assert.equal(Object.keys(zip).filter(k=>k.startsWith('assets/media/')).length,1);
  await page.getByRole('button',{name:/Back to editor/}).click();
  await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await page.reload();
  await page.getByRole('button',{name:/Media test.*Local draft/}).click();
  await page.frameLocator('iframe').getByAltText('Green garden').waitFor();
  await page.getByRole('button',{name:'Media library'}).click();await dialog.getByRole('button',{name:/unused.*1600 × 800/}).click();
  await dialog.getByRole('button',{name:'Delete unused image'}).click();
  await dialog.getByRole('button',{name:'Confirm image deletion'}).click();
  await dialog.getByText('Image deleted.').waitFor();assert.equal(await dialog.getByRole('button',{name:/unused.*1600 × 800/}).count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await browser.close();}
});

test('reusable sections and brand kits persist across projects and allow explicit refresh and detach',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});page.setDefaultTimeout(12000);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(file).href);
  await page.getByRole('button',{name:'Open sample project'}).click();
  await page.getByRole('button',{name:'Reusable library'}).click();
  const panel=page.getByRole('dialog',{name:'Reusable library'});
  await panel.getByLabel('Library item name').fill('Reusable hero');
  await panel.getByLabel('Section to save').selectOption('hero');
  await panel.getByRole('button',{name:'Save section',exact:true}).click();
  await panel.getByText('Saved to your reusable library.').waitFor();
  await panel.getByRole('button',{name:'Brand kits',exact:true}).click();
  await panel.getByLabel('Library item name').fill('Copperleaf styling');
  await panel.getByRole('button',{name:'Save brand kit',exact:true}).click();
  await panel.getByRole('option',{name:'Copperleaf styling · v1'}).waitFor({state:'attached'});
  await panel.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('button',{name:'← Projects'}).click();
  await page.getByRole('button',{name:/New blank project/}).click();
  await page.getByPlaceholder('e.g. Copperleaf Café').fill('Reuse target');
  await page.getByRole('button',{name:/Create & open editor/}).click();
  await page.getByRole('button',{name:'Reusable library'}).click();
  await panel.getByLabel('Choose library item').selectOption({label:'Reusable hero · v1'});
  await panel.getByRole('button',{name:'Insert section',exact:true}).click();
  await panel.getByText('Section inserted with fresh component IDs.').waitFor();
  await panel.getByRole('button',{name:'Refresh from library'}).click();
  await panel.getByRole('button',{name:'Confirm refresh'}).click();
  await panel.getByText('Section refreshed.').waitFor();
  await panel.getByRole('button',{name:'Detach section'}).click();
  await panel.getByText('No linked sections yet.').waitFor();
  await panel.getByRole('button',{name:'Brand kits',exact:true}).click();
  await panel.getByLabel('Choose library item').selectOption({label:'Copperleaf styling · v1'});
  await panel.getByRole('button',{name:'Apply brand kit',exact:true}).click();
  await panel.getByRole('button',{name:'Confirm apply kit'}).click();
  await panel.getByText('Brand kit applied.').waitFor();
  const dl=page.waitForEvent('download');await panel.getByRole('button',{name:'Download library backup'}).click();const downloaded=await dl;
  const data=JSON.parse(await readFile((await downloaded.path())!,'utf8'));assert.equal(data.library.entries.length,2);
  await panel.getByRole('button',{name:'Close',exact:true}).click();
  await page.frameLocator('iframe').getByRole('heading',{name:'Section headline'}).waitFor();
  await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await page.reload();
  await page.getByRole('button',{name:/Reuse target.*Local draft/}).click();
  await page.frameLocator('iframe').getByRole('heading',{name:'Section headline'}).waitFor();
  await page.getByRole('button',{name:'Reusable library'}).click();
  await panel.getByRole('option',{name:'Reusable hero · v1'}).waitFor({state:'attached'});
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('safe clone, workspace rename, archive and restore survive reload',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(12000);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  await page.getByRole('button',{name:'Open sample project'}).click();
  await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await page.getByRole('button',{name:'← Projects'}).click();
  await page.getByRole('button',{name:'Duplicate Copperleaf Café'}).click();
  await page.getByRole('button',{name:'Clone structure only'}).click();
  await page.getByRole('button',{name:/Untitled clone.*Local draft.*Draft saved locally/}).waitFor();
  await page.getByRole('button',{name:/Untitled clone.*Local draft/}).click();
  await page.frameLocator('iframe').getByRole('heading',{name:'Section headline'}).waitFor();
  assert.equal(await page.frameLocator('iframe').getByText('Masala dosa',{exact:true}).count(),0);
  await page.getByRole('button',{name:'← Projects'}).click();
  await page.getByRole('button',{name:'Rename Untitled clone'}).click();await page.getByLabel('Project name',{exact:true}).fill('Client template');
  await page.getByRole('button',{name:'Save project name'}).click();
  await page.getByRole('button',{name:/Client template.*Local draft/}).waitFor();
  await page.getByRole('button',{name:'Archive Client template'}).click();
  await page.getByText('Project archived. You can restore it from Archived projects.').waitFor();
  await page.reload();assert.equal(await page.getByRole('button',{name:/Client template.*Local draft/}).count(),0);
  await page.getByRole('button',{name:'Archived projects',exact:true}).click();
  await page.getByRole('button',{name:'Restore Client template'}).click();
  await page.getByText('Project restored to active projects.').waitFor();
  await page.getByRole('button',{name:'Active projects',exact:true}).click();
  await page.getByRole('button',{name:/Client template.*Local draft/}).click();
  await page.frameLocator('iframe').getByRole('heading',{name:'Section headline'}).waitFor();
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('layout groups, layer locks and visibility work in the standalone editor',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(12000);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  await page.getByRole('button',{name:'Open sample project'}).click();
  await page.getByRole('button',{name:'Layers & layout'}).click();
  const panel=page.getByRole('dialog',{name:'Layers and layout'});
  await panel.getByRole('checkbox',{name:/Select Hero/}).check();
  await panel.getByRole('checkbox',{name:/Select Menu/}).check();
  await panel.getByRole('button',{name:'Group selected'}).click();
  await panel.getByText('Selected layers grouped.').waitFor();
  await panel.getByRole('button',{name:/Lock Hero/}).click();
  assert.ok(await panel.getByRole('button',{name:/Move down Hero/}).isDisabled());
  await panel.getByRole('button',{name:/Hide Menu/}).click();
  await panel.getByText('Layer hidden.').waitFor();
  await panel.getByRole('button',{name:'Close',exact:true}).click();
  await page.frameLocator('iframe').locator('.mwb-group').waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();
  const generated=page.frameLocator('iframe[title="Generated website preview"]');
  await generated.locator('.visual-group').waitFor();
  assert.equal(await generated.getByText('Masala dosa',{exact:true}).count(),0);
  await page.getByRole('button',{name:'Narrow',exact:true}).click();
  const group=generated.locator('.visual-group > div').first();
  let columns='';for(let i=0;i<30;i++){columns=await group.evaluate(el=>getComputedStyle(el).gridTemplateColumns);if(columns.split(' ').length===1&&columns!=='none')break;await new Promise(ok=>setTimeout(ok,100));}
  assert.equal(columns.split(' ').length,1);assert.notEqual(columns,'none');
  await page.getByRole('button',{name:'← Back to editor'}).click();
  await page.getByRole('button',{name:'Layers & layout'}).click();
  await panel.getByRole('button',{name:/Unlock Hero/}).click();
  await panel.getByRole('button',{name:/Show Menu/}).click();
  await panel.getByRole('button',{name:/Ungroup Group/}).click();
  await panel.getByText('Container ungrouped; children kept.').waitFor();
  await panel.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('button',{name:'↶ Undo'}).click();
  await page.frameLocator('iframe').locator('.mwb-group').waitFor();
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('catalogue ready actions select actual dimensions, and media can be uploaded and placed on any regular page',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});page.setDefaultTimeout(12000);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  await page.getByRole('button',{name:/New blank project/}).click();await page.getByPlaceholder('e.g. Copperleaf Café').fill('Two page media');
  await page.getByRole('button',{name:'Browse all 62 design options'}).click();
  await page.getByRole('button',{name:'Choose Art Deco',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Choose Art Deco',exact:true}).getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'Choose Bento Grid',exact:true}).click();
  assert.equal(await page.getByLabel('Layout preset').inputValue(),'bento');
  await page.getByRole('button',{name:'Choose Neon / Dark-Neon',exact:true}).click();
  assert.equal(await page.getByLabel('Colour & lighting preset').inputValue(),'neon');
  await page.getByRole('button',{name:'Choose Kinetic Typography',exact:true}).click();
  assert.equal(await page.getByLabel('Entrance animation').inputValue(),'kinetic');
  assert.equal(await page.getByRole('button',{name:'Choose Immersive 3D / WebGL / Spatial Design'}).count(),0);
  await page.getByRole('button',{name:/Create & open editor/}).click();
  await page.getByRole('button',{name:'Pages & layout'}).click();
  await page.getByLabel('Page title',{exact:true}).fill('Gallery');await page.getByLabel('Page URL',{exact:true}).fill('/gallery');
  await page.getByRole('button',{name:'Create page'}).click();
  const galleryId=await page.getByLabel('Active page').inputValue();assert.notEqual(galleryId,'home');
  const makeImage=async(color:string)=>Buffer.from(await page.evaluate(c=>{const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;const ctx=canvas.getContext('2d')!;ctx.fillStyle=c;ctx.fillRect(0,0,32,32);return canvas.toDataURL('image/png').split(',')[1]!;},color),'base64');
  await page.getByRole('button',{name:'Media library'}).click();const dialog=page.getByRole('dialog',{name:'Media library'});
  assert.equal(await dialog.getByLabel('Media destination page').inputValue(),galleryId);
  await dialog.getByLabel('Upload image').setInputFiles({name:'gallery.png',mimeType:'image/png',buffer:await makeImage('#007e35')});
  await dialog.getByLabel('Alternative text').fill('Gallery photograph');await dialog.getByRole('button',{name:'Add image to page'}).click();
  await page.frameLocator('iframe').getByAltText('Gallery photograph').waitFor();
  await page.getByRole('button',{name:'Media library'}).click();
  await dialog.getByLabel('Upload image').setInputFiles({name:'homepage.png',mimeType:'image/png',buffer:await makeImage('#ff007e')});
  await dialog.getByLabel('Media destination page').selectOption('home');
  await dialog.getByLabel('Alternative text').fill('Home photograph');await dialog.getByRole('button',{name:'Add image to page'}).click();
  assert.equal(await page.getByLabel('Active page').inputValue(),'home');await page.frameLocator('iframe').getByAltText('Home photograph').waitFor();
  await page.getByRole('button',{name:'Media library'}).click();
  await dialog.getByRole('button',{name:/gallery.*32 × 32/}).click();await dialog.getByLabel('Alternative text').fill('Reused gallery photograph');
  await dialog.getByRole('button',{name:'Add image to page'}).click();await page.frameLocator('iframe').getByAltText('Reused gallery photograph').waitFor();
  await page.getByText('Draft saved locally',{exact:true}).waitFor();await page.reload();await page.getByRole('button',{name:/Two page media.*Local draft/}).click();
  await page.frameLocator('iframe').getByAltText('Home photograph').waitFor();
  await page.getByLabel('Active page').selectOption(galleryId);await page.frameLocator('iframe').getByAltText('Gallery photograph').waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();
  const download=page.waitForEvent('download');await page.getByRole('button',{name:/Download website ZIP/}).click();
  const {unzipSync,strFromU8}=await import('fflate');const zip=unzipSync(await readFile((await (await download).path())!));
  assert.match(strFromU8(zip['gallery/index.html']!),/Gallery photograph/);assert.match(strFromU8(zip['index.html']!),/Home photograph/);assert.match(strFromU8(zip['index.html']!),/Reused gallery photograph/);
  assert.equal(Object.keys(zip).filter(k=>k.startsWith('assets/media/')).length,2);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('free positioning canvas drags text independently, persists stack order and exports overlap with mobile fallback',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(file).href);await page.getByRole('button',{name:/Portfolio/}).first().click();await page.getByPlaceholder('e.g. Copperleaf Café').fill('Position test');await page.getByRole('button',{name:/Create & open editor/}).click();
  await page.getByRole('button',{name:'Free positioning',exact:true}).click();const panel=page.getByRole('dialog',{name:'Free positioning'});
  await panel.getByLabel('Position layer').selectOption('intro');await panel.getByLabel('Free to move').check();
  await panel.getByLabel('X (% of surface)').fill('20');await panel.getByLabel('Y (px)').fill('100');
  const preview=panel.locator('.placement-canvas');const item=preview.getByText('Add your featured projects and experience here.',{exact:true});await item.waitFor();
  assert.equal(await item.evaluate(e=>getComputedStyle(e).position),'absolute');
  const rect=await item.boundingBox();assert.ok(rect);
  await page.mouse.move(rect.x+15,rect.y+15);await page.mouse.down();await page.mouse.move(rect.x+70,rect.y+45,{steps:5});await page.mouse.up();
  const x=Number(await panel.getByLabel('X (% of surface)').inputValue()),y=Number(await panel.getByLabel('Y (px)').inputValue());assert.ok(x>20);assert.ok(y>100);
  await panel.getByRole('button',{name:'Bring to front',exact:true}).click();const z=Number(await panel.getByLabel('Layer level').inputValue());assert.ok(z>1);
  await panel.getByRole('button',{name:'Close',exact:true}).click();await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await page.reload();await page.getByRole('button',{name:/Position test.*Local draft/}).click();
  await page.getByRole('button',{name:'Free positioning',exact:true}).click();await panel.getByLabel('Position layer').selectOption('intro');assert.equal(Number(await panel.getByLabel('Y (px)').inputValue()),y);assert.equal(Number(await panel.getByLabel('Layer level').inputValue()),z);
  await panel.getByRole('button',{name:'Close',exact:true}).click();await page.getByRole('button',{name:'Review & export'}).click();
  const frame=page.frameLocator('iframe[title="Generated website preview"]');const placed=frame.locator('#intro');await placed.waitFor();
  // The actual renderer keeps the original semantic paragraph and its stable anchor.
  assert.equal(await placed.evaluate(e=>getComputedStyle(e).position),'absolute');
  assert.equal(await placed.evaluate(e=>getComputedStyle(e).zIndex),String(z));
  await page.getByRole('button',{name:'Narrow',exact:true}).click();
  for(let i=0;i<30;i++){if(await placed.evaluate(e=>getComputedStyle(e).position)==='static')break;await new Promise(ok=>setTimeout(ok,100));}
  assert.equal(await placed.evaluate(e=>getComputedStyle(e).position),'static');assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('seven wrap modes on real transparent media, concave text flow, overlays and persisted narrow export',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {nodeClass}=await import('../packages/design/index.ts');
  const draft=newProject('portfolio',{...defaultBrand,name:'Wrap test'});const paragraph=draft.data.content.find(b=>b.type==='Paragraph')!;if(paragraph.type==='Paragraph')paragraph.props.text='A practical example of transparent image wrapping with readable website text. '.repeat(42);
  await page.getByLabel('Import project JSON').setInputFiles({name:'wrap.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
  await page.getByRole('button',{name:'Media library'}).click();const dialog=page.getByRole('dialog',{name:'Media library'});
  const png=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=320;c.height=320;const ctx=c.getContext('2d')!;ctx.fillStyle='#147855';ctx.fillRect(0,0,320,64);ctx.fillRect(0,256,320,64);ctx.fillRect(0,0,80,320);return c.toDataURL('image/png').split(',')[1]!;}),'base64');
  await dialog.getByLabel('Upload image').setInputFiles({name:'contour.png',mimeType:'image/png',buffer:png});await dialog.getByLabel('Alternative text').fill('Transparent C shape');await dialog.getByRole('button',{name:'Add image to page'}).click();
  const imageId=await page.getByLabel('Move component').locator('option').filter({hasText:/Image · image-/}).getAttribute('value');assert.ok(imageId);
  await page.getByLabel('Move component').selectOption(imageId);await page.getByRole('button',{name:'↑ Move up'}).click();
  await page.getByRole('button',{name:'Free positioning',exact:true}).click();const panel=page.getByRole('dialog',{name:'Free positioning'});await panel.getByLabel('Position layer').selectOption(imageId);
  const image=panel.locator('.placement-canvas .'+nodeClass(imageId));const text=panel.locator('.placement-canvas .'+nodeClass('intro'));const mode=panel.getByLabel('Text wrapping');
  const choose=async(value:string)=>{await mode.selectOption(value);for(let i=0;i<30;i++){if(await mode.inputValue()===value&&await mode.isEnabled())return;await new Promise(ok=>setTimeout(ok,100));}assert.equal(await mode.inputValue(),value);};
  await choose('inline');assert.equal(await image.evaluate(e=>getComputedStyle(e).float),'none');
  await choose('square');await panel.getByLabel('Width (%)').fill('40');await panel.getByLabel('Text gap (px)').fill('0');assert.equal(await image.evaluate(e=>getComputedStyle(e).float),'left');await panel.getByLabel('Wrap side').selectOption('right');assert.equal(await image.evaluate(e=>getComputedStyle(e).float),'right');await panel.getByLabel('Wrap side').selectOption('left');
  // Measure actual line fragments in the middle of the C-shaped image.
  const middleLine=async()=>{const rect=await image.boundingBox();assert.ok(rect);return text.evaluate((node,im)=>{const range=document.createRange();range.selectNodeContents(node);const lines=Array.from(range.getClientRects()).filter(r=>r.top>=im.y+im.height*.35&&r.top<=im.y+im.height*.65);return lines.length?Math.min(...lines.map(r=>r.left)):null;},rect);};
  await choose('tight');const tight=await image.evaluate(e=>getComputedStyle(e).shapeOutside);assert.match(tight,/polygon/);const tx=await middleLine();assert.notEqual(tx,null);
  await choose('through');const through=await image.evaluate(e=>getComputedStyle(e).shapeOutside);assert.notEqual(through,tight);const ux=await middleLine();assert.notEqual(ux,null);assert.ok(ux!+30<tx!,`Expected visible text to enter open recess, tight ${tx}, through ${ux}`);
  await panel.getByRole('button',{name:'Close',exact:true}).click();await page.getByRole('button',{name:'Review & export'}).click();const frame=page.frameLocator('iframe[title="Generated website preview"]');const exported=frame.locator('#'+imageId);await exported.waitFor();assert.equal(await exported.evaluate(e=>getComputedStyle(e).shapeOutside),through);assert.equal(await exported.evaluate(e=>getComputedStyle(e).float),'left');
  await page.getByRole('button',{name:'Narrow',exact:true}).click();for(let i=0;i<30;i++){if(await exported.evaluate(e=>getComputedStyle(e).float)==='none')break;await new Promise(ok=>setTimeout(ok,100));}assert.equal(await exported.evaluate(e=>getComputedStyle(e).float),'none');
  await page.getByRole('button',{name:/Back to editor/}).click();await page.getByRole('button',{name:'Free positioning',exact:true}).click();await panel.getByLabel('Position layer').selectOption(imageId);
  await choose('top-bottom');assert.equal(await image.evaluate(e=>getComputedStyle(e).clear),'both');
  await choose('behind');assert.equal(await image.evaluate(e=>getComputedStyle(e).position),'absolute');assert.equal(await image.evaluate(e=>getComputedStyle(e).zIndex),'-1');
  await choose('front');assert.equal(await image.evaluate(e=>getComputedStyle(e).zIndex),'1');
  await panel.getByRole('button',{name:'Close',exact:true}).click();await page.getByText('Draft saved locally',{exact:true}).waitFor();await page.reload();await page.getByRole('button',{name:/Wrap test.*Local draft/}).click();
  await page.getByRole('button',{name:'Free positioning',exact:true}).click();await panel.getByLabel('Position layer').selectOption(imageId);assert.equal(await mode.inputValue(),'front');await panel.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('button',{name:'Review & export'}).click();await exported.waitFor();assert.equal(await exported.evaluate(e=>getComputedStyle(e).zIndex),'1');assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('composition canvas groups, layer blend, independent breakpoints, alignment and cross-container movement',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {nodeClass,defaultGroup}=await import('../packages/design/index.ts');const {groupSelection}=await import('../apps/studio/src/layers.ts');
  const draft=newProject('portfolio',{...defaultBrand,name:'Composite test'});draft.data=groupSelection(draft.data,['hero','intro'],{...defaultGroup,mode:'canvas'});const groupId=draft.data.content.find(b=>b.type==='Group')!.props.id;
  await page.getByLabel('Import project JSON').setInputFiles({name:'composite.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
  await page.getByRole('button',{name:'Media library'}).click();const media=page.getByRole('dialog',{name:'Media library'});const png=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=96;c.height=96;const ctx=c.getContext('2d')!;ctx.fillStyle='#2a7aa4';ctx.fillRect(0,0,96,96);return c.toDataURL('image/png').split(',')[1]!;}),'base64');
  await media.getByLabel('Upload image').setInputFiles({name:'blend.png',mimeType:'image/png',buffer:png});await media.getByLabel('Alternative text').fill('Blue composition image');await media.getByRole('button',{name:'Add image to page'}).click();
  const imageId=await page.getByLabel('Move component').locator('option').filter({hasText:/Image · image-/}).getAttribute('value');assert.ok(imageId);
  await page.getByRole('button',{name:'Free positioning',exact:true}).click();const panel=page.getByRole('dialog',{name:'Free positioning'});const layer=panel.getByLabel('Position layer'),viewport=panel.getByLabel('Positioning viewport'),free=panel.getByLabel('Free to move');
  const position=async(x:string,y:string,w:string)=>{await panel.getByLabel('Width (%)').fill(w);await panel.getByLabel('X (% of surface)').fill(x);await panel.getByLabel('Y (px)').fill(y);};
  await layer.selectOption(groupId);await panel.getByLabel('Isolate layer / group blending').check();
  await layer.selectOption(imageId);await panel.getByLabel('Composition destination').selectOption(groupId+':children');await panel.getByRole('button',{name:'Move selected layer'}).click();
  await free.check();await position('20','40','50');await panel.getByLabel('Blend mode').selectOption('screen');await panel.getByLabel('Layer opacity (%)').fill('75');
  await layer.selectOption('intro');await free.check();await position('20','40','50');await panel.getByLabel('Layer level').fill('3');await panel.getByLabel('Blend mode').selectOption('multiply');
  const canvas=panel.locator('.placement-canvas'),text=canvas.locator('.'+nodeClass('intro')),image=canvas.locator('.'+nodeClass(imageId));
  const style=async(l:import('playwright').Locator,prop:string,expected:string)=>{let value='';for(let n=0;n<40;n++){value=await l.evaluate((e,k)=>getComputedStyle(e).getPropertyValue(k),prop);if(value===expected)return;await new Promise(ok=>setTimeout(ok,100));}assert.equal(value,expected,prop);};
  await style(text,'position','absolute');await style(image,'mix-blend-mode','screen');await style(image,'opacity','0.75');await style(text,'mix-blend-mode','multiply');
  const ar=await text.boundingBox(),br=await image.boundingBox();assert.ok(ar&&br);assert.ok(Math.abs(ar.x-br.x)<2&&Math.abs(ar.y-br.y)<2);
  await viewport.selectOption('tablet');await position('6','80','60');await style(text,'top','80px');
  await viewport.selectOption('mobile');await style(text,'position','static');await free.check();await position('5','120','80');await panel.getByRole('button',{name:'Align center',exact:true}).click();assert.equal(await panel.getByLabel('X (% of surface)').inputValue(),'10');
  await style(text,'position','absolute');await style(text,'top','120px');
  await viewport.selectOption('desktop');assert.equal(await panel.getByLabel('Y (px)').inputValue(),'40');
  await panel.getByLabel('Snap to grid and nearby layers').check();await style(text,'position','absolute');await text.scrollIntoViewIfNeeded();const rect=await text.boundingBox();assert.ok(rect);await page.mouse.move(rect.x+20,rect.y+15);await page.mouse.down();await page.mouse.move(rect.x+50,rect.y+33,{steps:4});await page.mouse.up();const snapped=Number(await panel.getByLabel('Y (px)').inputValue());assert.ok(snapped>40);assert.equal(snapped%8,0);
  await panel.getByRole('button',{name:'Close',exact:true}).click();await page.getByText('Draft saved locally',{exact:true}).waitFor();await page.reload();await page.getByRole('button',{name:/Composite test.*Local draft/}).click();
  await page.getByRole('button',{name:'Review & export'}).click();const frame=page.frameLocator('iframe[title="Generated website preview"]');const t=frame.locator('#intro'),i=frame.locator('#'+imageId);await t.waitFor();
  await style(t,'mix-blend-mode','multiply');await style(i,'opacity','0.75');await style(frame.locator('.visual-group').first(),'isolation','isolate');
  await page.getByRole('button',{name:'Tablet',exact:true}).click();for(let j=0;j<30;j++){if(await t.evaluate(e=>getComputedStyle(e).top)==='80px')break;await new Promise(ok=>setTimeout(ok,100));}assert.equal(await t.evaluate(e=>getComputedStyle(e).top),'80px');
  await page.getByRole('button',{name:'Mobile',exact:true}).click();for(let j=0;j<30;j++){if(await t.evaluate(e=>getComputedStyle(e).top)==='120px')break;await new Promise(ok=>setTimeout(ok,100));}assert.equal(await t.evaluate(e=>getComputedStyle(e).top),'120px');assert.equal(await t.evaluate(e=>getComputedStyle(e).position),'absolute');assert.equal(await i.evaluate(e=>getComputedStyle(e).position),'static');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('contextual toolbox follows canvas selection, applies batch properties, resets and survives undo and export',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {nodeClass}=await import('../packages/design/index.ts');const {defaultImage}=await import('../packages/media/index.ts');
  const draft=newProject('portfolio',{...defaultBrand,name:'Toolbox acceptance'});
  draft.data.content.push({type:'Image',props:{...defaultImage,id:'tool-photo'}});
  const hero=draft.data.content.find(b=>b.props.id==='hero')!;hero.props.design={radius:8};const intro=draft.data.content.find(b=>b.props.id==='intro')!;intro.props.design={radius:12};
  await page.getByLabel('Import project JSON').setInputFiles({name:'toolbox.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
  const frame=page.frameLocator('iframe'),toolbar=page.getByRole('group',{name:'Contextual editing toolbar'}),inspector=page.getByRole('region',{name:'Advanced properties inspector'});
  await frame.locator('.'+nodeClass('hero')).click();await inspector.getByText('Hero properties',{exact:true}).waitFor();
  await toolbar.getByRole('button',{name:'Quick Text alignment: center'}).click();
  await inspector.getByText('Selection & batch edit',{exact:true}).click();await inspector.getByLabel('Batch select intro').check();
  const radius=inspector.getByLabel('Toolbox Corner radius (px)',{exact:true});assert.equal(await radius.getAttribute('placeholder'),'Mixed');
  await radius.fill('24');await radius.press('Enter');
  const css=async(id:string,prop:string,expected:string)=>{const l=frame.locator('.'+nodeClass(id));let actual='';for(let j=0;j<40;j++){actual=await l.evaluate((e,k)=>getComputedStyle(e).getPropertyValue(k),prop);if(actual===expected)return;await new Promise(ok=>setTimeout(ok,100));}assert.equal(actual,expected);};
  await css('hero','border-radius','24px');await css('intro','border-radius','24px');
  assert.equal(await inspector.getByLabel('Batch select intro').isChecked(),true);
  await inspector.getByRole('button',{name:'Reset Corner radius (px)'}).click();
  assert.equal(await radius.inputValue(),'');
  await page.getByRole('button',{name:'↶ Undo',exact:true}).click();
  await css('hero','border-radius','24px');await css('intro','border-radius','24px');
  await frame.locator('.'+nodeClass('tool-photo')).click();await inspector.getByText('Image properties',{exact:true}).waitFor();assert.equal(await toolbar.getByRole('button',{name:'Quick Image fit: cover'}).count(),1);
  await toolbar.getByRole('button',{name:'Quick Image fit: cover'}).click();assert.equal(await inspector.getByLabel('Toolbox Image fit').inputValue(),'cover');
  // Remove the unbound placeholder from publishable output by hiding it through existing layer UI.
  await page.getByRole('button',{name:'Layers & layout'}).click();const layer=page.getByRole('dialog',{name:'Layers and layout'});await layer.getByRole('button',{name:/Hide Image/}).click();await layer.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByText('Draft saved locally',{exact:true}).waitFor();await page.reload();await page.getByRole('button',{name:/Toolbox acceptance.*Local draft/}).click();
  await page.getByRole('button',{name:'Review & export'}).click();const generated=page.frameLocator('iframe[title="Generated website preview"]');
  await generated.locator('#hero').waitFor();assert.equal(await generated.locator('#hero > section').evaluate(e=>getComputedStyle(e).borderRadius),'24px');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('size and transform controls resize composition elements and persist to generated output',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {nodeClass,defaultGroup}=await import('../packages/design/index.ts');const {groupSelection}=await import('../apps/studio/src/layers.ts');
  const draft=newProject('portfolio',{...defaultBrand,name:'Transform acceptance'});
  draft.data=groupSelection(draft.data,['hero','intro'],{...defaultGroup,mode:'canvas'});const groupId=draft.data.content.find(b=>b.type==='Group')!.props.id;
  await page.getByLabel('Import project JSON').setInputFiles({name:'transform.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
  await page.getByRole('button',{name:'Free positioning',exact:true}).click();const panel=page.getByRole('dialog',{name:'Free positioning'});await panel.getByLabel('Position layer').selectOption('intro');
  const style=async(l:import('playwright').Locator,k:string,expected:string)=>{let value='';for(let n=0;n<40;n++){value=await l.evaluate((e,key)=>getComputedStyle(e).getPropertyValue(key),k);if(value===expected)return;await new Promise(ok=>setTimeout(ok,100));}assert.equal(value,expected,k);};
  const target=panel.locator('.placement-canvas .'+nodeClass('intro'));
  const width=panel.getByLabel('Transform Width',{exact:true});await width.fill('320px');await width.press('Enter');
  const h=panel.getByLabel('Transform Height',{exact:true});await h.fill('120px');await h.press('Enter');
  await style(target,'width','320px');await panel.getByRole('button',{name:'Resize e',exact:true}).waitFor();assert.equal(await panel.getByRole('button',{name:/^Resize /}).count(),8);
  const handle=panel.getByRole('button',{name:'Resize e',exact:true});await handle.scrollIntoViewIfNeeded();const r=await handle.boundingBox();assert.ok(r);
  assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.getAttribute('aria-label'),{x:r.x+r.width/2,y:r.y+r.height/2}),'Resize e');await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.mouse.move(r.x+r.width/2+40,r.y+r.height/2);await page.mouse.up();
  await style(target,'width','360px');
  await panel.getByLabel('Transform rotation').fill('15');assert.notEqual(await target.evaluate(e=>getComputedStyle(e).transform),'none');
  await panel.getByLabel('Positioning viewport').selectOption('mobile');await width.fill('200px');await width.press('Enter');await style(target,'width','200px');
  await panel.getByLabel('Positioning viewport').selectOption('desktop');await style(target,'width','360px');
  await panel.getByLabel('Position layer').selectOption('hero');await panel.getByLabel('Free to move').check();await panel.getByLabel('Width (%)').fill('40');await panel.getByLabel('Height (px)').fill('200');
  const hero=panel.locator('.placement-canvas .'+nodeClass('hero'));await style(hero,'height','200px');
  const south=panel.getByRole('button',{name:'Resize s',exact:true});await south.focus();await south.press('Shift+ArrowDown');assert.equal(await panel.getByLabel('Height (px)').inputValue(),'210');
  await panel.getByLabel('Position layer').selectOption(groupId);await width.fill('600px');await width.press('Enter');await style(panel.locator('.placement-canvas .'+nodeClass(groupId)),'width','600px');
  await panel.getByLabel('Position layer').selectOption('nav-home');await width.fill('100px');await width.press('Enter');await style(panel.locator('.placement-canvas .'+nodeClass('nav-home')),'width','100px');
  await panel.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('button',{name:'Media library'}).click();const media=page.getByRole('dialog',{name:'Media library'});
  const png=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=120;c.height=60;const ctx=c.getContext('2d')!;ctx.fillStyle='#24775a';ctx.fillRect(0,0,120,60);return c.toDataURL('image/png').split(',')[1]!;}),'base64');
  await media.getByLabel('Upload image').setInputFiles({name:'resize.png',mimeType:'image/png',buffer:png});await media.getByLabel('Alternative text').fill('Resize fixture');await media.getByRole('button',{name:'Add image to page'}).click();
  const imageId=await page.getByLabel('Move component').locator('option').filter({hasText:/Image · image-/}).getAttribute('value');assert.ok(imageId);
  await page.getByRole('button',{name:'Free positioning',exact:true}).click();await panel.getByLabel('Position layer').selectOption(imageId);await width.fill('300px');await width.press('Enter');await h.fill('150px');await h.press('Enter');const image=panel.locator('.placement-canvas .'+nodeClass(imageId));await style(image,'height','150px');assert.equal(await image.locator('img').evaluate(e=>Math.round(e.getBoundingClientRect().height)),150);
  await panel.getByRole('button',{name:'Close',exact:true}).click();await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();const frame=page.frameLocator('iframe[title="Generated website preview"]'),out=frame.locator('#intro');
  await out.waitFor();await style(out,'width','360px');assert.notEqual(await out.evaluate(e=>getComputedStyle(e).transform),'none');
  const exportedImage=frame.locator('#'+imageId);await style(exportedImage,'height','150px');assert.equal(await exportedImage.locator('img').evaluate(e=>Math.round(e.getBoundingClientRect().height)),150);await style(frame.locator('#hero'),'height','210px');
  await page.getByRole('button',{name:'Mobile',exact:true}).click();for(let n=0;n<30;n++){if(await out.evaluate(e=>getComputedStyle(e).width)==='200px')break;await new Promise(ok=>setTimeout(ok,100));}await style(out,'width','200px');assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('left workspace navigation, marked ribbon and right-click clipboard commands work in the release preview',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {nodeClass}=await import('../packages/design/index.ts');
  const project=newProject('portfolio',{...defaultBrand,name:'Ribbon acceptance'});
  await page.getByLabel('Import project JSON').setInputFiles({name:'ribbon.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(project)))});
  const nav=page.getByLabel('Workspace navigation'),ribbon=page.getByLabel('Main editing toolbox');await nav.waitFor();await ribbon.waitFor();
  for(const name of ['Pages & layout','Media library','Reusable library','Layers & layout','Free positioning'])assert.equal(await nav.getByRole('button',{name,exact:true}).count(),1);
  assert.equal(await ribbon.getAttribute('data-release-new'),version.startsWith('0.0.')?version:null);const nb=await nav.boundingBox(),rb=await ribbon.boundingBox();assert.ok(nb&&rb&&nb.x<rb.x+100&&nb.y>rb.y);
  await page.getByLabel(/Show red\/blue release rings/).uncheck();assert.equal(await page.locator('html').evaluate(e=>e.classList.contains('mwb-hide-release-marks')),true);await page.getByLabel(/Show red\/blue release rings/).check();
  const frame=page.frameLocator('iframe'),intro=frame.locator('.'+nodeClass('intro'));
  await intro.click({button:'right'});const menu=page.getByRole('dialog',{name:'Element context menu'});await menu.waitFor();await menu.getByLabel('Search context commands').fill('copy');await menu.getByRole('button',{name:'Context Copy',exact:true}).click();
  await intro.click({button:'right'});await menu.getByRole('button',{name:'Context Paste',exact:true}).click();await frame.getByText('Add your featured projects and experience here.',{exact:true}).nth(1).waitFor();
  await intro.click({button:'right'});await menu.getByRole('button',{name:'Context Duplicate',exact:true}).click();await frame.getByText('Add your featured projects and experience here.',{exact:true}).nth(2).waitFor();
  await intro.click();await frame.locator('body').press('Control+d');await frame.getByText('Add your featured projects and experience here.',{exact:true}).nth(3).waitFor();
  await intro.click({button:'right'});await menu.getByRole('button',{name:'Context Delete',exact:true}).click();await intro.waitFor({state:'detached'});
  await page.getByRole('button',{name:'↶ Undo',exact:true}).click();await intro.waitFor();
  await intro.click();await frame.locator('body').press('Shift+F10');await menu.waitFor();await menu.getByLabel('Search context commands').press('Escape');await menu.waitFor({state:'detached'});
  await intro.click({button:'right'});await menu.getByRole('button',{name:'Context Lock / unlock',exact:true}).click();await intro.click({button:'right'});assert.equal(await menu.getByRole('button',{name:'Context Delete',exact:true}).isDisabled(),true);await menu.getByRole('button',{name:'Context Lock / unlock',exact:true}).click();
  await ribbon.getByRole('tab',{name:'Arrange'}).click();assert.equal(await ribbon.getByRole('button',{name:'Resize & rotate on canvas'}).count(),1);
  await intro.click();await ribbon.getByRole('button',{name:'Resize & rotate on canvas'}).click();const placement=page.getByRole('dialog',{name:'Free positioning'});assert.equal(await placement.getByLabel('Position layer').inputValue(),'intro');await placement.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('button',{name:'Review & export'}).click();const exported=page.frameLocator('iframe[title="Generated website preview"]');await exported.locator('#intro').waitFor();assert.equal(await exported.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.25 text ribbon, selected ranges, semantic lists and exported styles work',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {nodeClass}=await import('../packages/design/index.ts');
  const project=newProject('portfolio',defaultBrand);
  await page.getByLabel('Import project JSON').setInputFiles({name:'text.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(project)))});
  const ribbon=page.getByLabel('Main editing toolbox'),tab=ribbon.getByRole('tab',{name:'Text',exact:true});await tab.waitFor();assert.equal(await tab.getAttribute('data-release-new'),['0.0.25','0.0.26','0.0.27','0.0.37','0.0.38','0.0.40'].includes(version)?version:null);
  const frame=page.frameLocator('iframe'),intro=frame.locator('.'+nodeClass('intro'));
  await intro.click();await tab.click();
  await ribbon.getByLabel('Ribbon Font family').selectOption('Georgia');
  await ribbon.getByLabel('Ribbon Font size (px)').fill('28');await ribbon.getByLabel('Ribbon Font size (px)').press('Tab');
  assert.equal(await intro.evaluate(e=>getComputedStyle(e).fontSize),'28px');
  await ribbon.getByRole('button',{name:'Text range & properties'}).click();
  const inspector=page.getByRole('region',{name:'Advanced properties inspector'});await inspector.locator('summary:visible').filter({hasText:'Selected text formatting'}).click();
  const input=inspector.getByLabel('Range text editor');await input.focus();await input.press('Control+Home');await input.press('Shift+ArrowRight');await input.press('Shift+ArrowRight');await inspector.getByRole('button',{name:'Range Bold',exact:true}).click();
  const span=intro.locator('.mwb-text-content > span');await span.waitFor();assert.equal(await span.evaluate(e=>getComputedStyle(e).fontWeight),'700');assert.equal(await span.textContent(),'Ad');
  await ribbon.getByLabel('Ribbon Text object / list').selectOption('number');await frame.locator('ol.'+nodeClass('intro')).waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();const generated=page.frameLocator('iframe[title="Generated website preview"]');const out=generated.locator('#intro ol');await out.waitFor();assert.equal(await out.evaluate(e=>getComputedStyle(e).fontSize),'28px');assert.equal(await out.locator('.mwb-text-content > span').evaluate(e=>getComputedStyle(e).fontWeight),'700');assert.equal(await generated.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await browser.close();}
});

test('v0.0.26 paragraph structure, Unicode find/replace and safe links export as nested semantic HTML',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {nodeClass}=await import('../packages/design/index.ts');
  const draft=newProject('portfolio',{...defaultBrand,name:'Rich text acceptance'});const intro=draft.data.content.find(b=>b.props.id==='intro')!;if(intro.type!=='Paragraph')throw Error();intro.props.text='ಕನ್ನಡ heading\nParent\nChild';
  await page.getByLabel('Import project JSON').setInputFiles({name:'rich.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
  const frame=page.frameLocator('iframe'),canvas=frame.locator('.'+nodeClass('intro'));await canvas.click();
  const inspector=page.getByRole('region',{name:'Advanced properties inspector'});await inspector.getByText('Selected text formatting',{exact:true}).click();
  const range=inspector.getByLabel('Range text editor');await range.focus();await range.press('Control+Home');
  const structure=inspector.locator('summary').filter({hasText:'Paragraph structure'});await structure.click();assert.equal(await structure.getAttribute('data-release-new'),['0.0.26','0.0.40'].includes(version)?version:null);
  await inspector.getByLabel('Paragraph role').selectOption('h2');
  await range.focus();await range.press('Control+End');await range.press('Home');await inspector.getByLabel('Paragraph role').selectOption('number');
  await range.focus();await range.press('Control+Home');await range.press('ArrowDown');await range.press('Home');await inspector.getByLabel('Paragraph role').selectOption('bullet');
  await range.focus();await range.press('Control+End');await range.press('Home');await inspector.getByRole('button',{name:'Indent list level'}).click();
  await canvas.locator('ul > li > ol > li').waitFor();
  await inspector.getByText('Find & replace',{exact:true}).click();await inspector.getByLabel('Find text').fill('Child');await inspector.getByLabel('Replace with').fill('Nested');await inspector.getByRole('button',{name:'Replace all'}).click();await canvas.getByText('Nested',{exact:true}).waitFor();
  await range.focus();await range.press('Control+Home');await range.press('Shift+End');await inspector.getByText('Selected text link',{exact:true}).click();await inspector.getByLabel('Text link destination').fill('#top');await inspector.getByRole('button',{name:'Apply link'}).click();await canvas.locator('h2 a[href="#top"]').waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]').locator('#intro');await out.locator('ul > li > ol > li').waitFor();assert.match(await out.textContent()??'',/Nested/);assert.equal(await out.locator('h2 a').getAttribute('href'),'#top');assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.27 text effects preview, curve export, reset and release markers',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {nodeClass}=await import('../packages/design/index.ts');
  const draft=newProject('portfolio',{...defaultBrand,name:'Text effects acceptance'});const intro=draft.data.content.find(b=>b.props.id==='intro')!;if(intro.type!=='Paragraph')throw Error();intro.props.text='Design with clarity';
  await page.getByLabel('Import project JSON').setInputFiles({name:'effects.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
  const canvas=page.frameLocator('iframe').locator('.'+nodeClass('intro'));await canvas.click();
  const tab=page.getByRole('tab',{name:'Text',exact:true});await tab.click();assert.equal(await tab.getAttribute('data-release-new'),['0.0.27','0.0.37','0.0.38','0.0.40'].includes(version)?version:null);
  const inspector=page.getByRole('region',{name:'Advanced properties inspector'});await inspector.getByText('Text effects',{exact:true}).click();const preset=inspector.getByLabel('Text effect preset');assert.equal(await preset.locator('..').getAttribute('data-release-new'),version==='0.0.27'?version:null);
  await preset.selectOption('shadow');assert.notEqual(await canvas.evaluate(e=>getComputedStyle(e).textShadow),'none');
  await preset.selectOption('glow');assert.match(await canvas.evaluate(e=>getComputedStyle(e).textShadow),/rgb/);
  await preset.selectOption('curve');await canvas.locator('svg textPath').waitFor();assert.equal(await canvas.locator('.mwb-curve-readable').textContent(),'Design with clarity');
  await inspector.getByRole('button',{name:'Reset text effect'}).click();assert.equal(await canvas.locator('svg').count(),0);
  await preset.selectOption('curve');await page.getByRole('button',{name:'Review & export'}).click();const generated=page.frameLocator('iframe[title="Generated website preview"]');await generated.locator('#intro svg textPath').waitFor();assert.equal(await generated.locator('#intro .mwb-curve-readable').textContent(),'Design with clarity');assert.equal(await generated.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.28 crop rectangle, image-only transforms, replacement and static export',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {nodeClass}=await import('../packages/design/index.ts');const {defaultImage}=await import('../packages/media/index.ts');
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=100;c.height=60;const ctx=c.getContext('2d')!;ctx.fillStyle='#2e7499';ctx.fillRect(0,0,100,60);ctx.fillStyle='#fbc01a';ctx.fillRect(50,0,50,60);return c.toDataURL('image/png');});
  const draft=newProject('blank',defaultBrand);draft.media=[{id:'img-source',name:'Source',data:png,width:100,height:60,originalBytes:500},{id:'img-replace',name:'Replacement',data:png,width:100,height:60,originalBytes:500}];draft.data.content=[{type:'Image',props:{...defaultImage,id:'photo',assetId:'img-source',alt:'Original',ratio:'16x9',fit:'cover'}},{type:'Image',props:{...defaultImage,id:'other-photo',assetId:'img-source',alt:'Other placement'}}];
  await page.getByLabel('Import project JSON').setInputFiles({name:'crop.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
  const frame=page.frameLocator('iframe'),photo=frame.locator('.'+nodeClass('photo'));await photo.click();
  const tab=page.getByRole('tab',{name:'Appearance'});await tab.click();assert.equal(await tab.getAttribute('data-release-new'),['0.0.24','0.0.25','0.0.28','0.0.29','0.0.30','0.0.31','0.0.36','0.0.39'].includes(version)?version:null);
  const inspector=page.getByRole('region',{name:'Advanced properties inspector'});await inspector.getByText('Image crop & transform',{exact:true}).click();await inspector.getByRole('button',{name:'Start crop'}).click();
  const rect=inspector.getByLabel('Crop rectangle',{exact:true});await rect.scrollIntoViewIfNeeded();const box=await rect.boundingBox();assert.ok(box);await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+4,box.y+box.height/2+3);await page.mouse.up();
  await inspector.getByLabel('Lock crop aspect ratio').check();const width=inspector.getByLabel('Crop width (%)');await width.fill('60');await width.press('Tab');assert.equal(await width.inputValue(),'60');
  await inspector.getByLabel('Image rotation').selectOption('90');await inspector.getByRole('button',{name:'Flip horizontally'}).click();
  const content=photo.locator('.mwb-crop-content');await content.waitFor();const measured=await content.evaluate(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,transform:getComputedStyle(e).transform}));assert.ok(measured.width>0&&measured.height>0&&measured.transform!=='none');assert.equal(await frame.locator('.'+nodeClass('other-photo')+' .mwb-crop-frame').count(),0);
  await inspector.getByLabel('Replace image').selectOption('img-replace');assert.equal(await inspector.getByLabel('Image rotation').inputValue(),'90');await inspector.getByText('Accessibility',{exact:true}).click();await inspector.getByLabel('Toolbox Alternative text').fill('Replacement photo');await inspector.getByLabel('Toolbox Alternative text').press('Tab');
  await page.getByRole('button',{name:'Review & export'}).click();const generated=page.frameLocator('iframe[title="Generated website preview"]');const out=generated.locator('#photo .mwb-crop-content');await out.waitFor();assert.equal(await out.locator('img').getAttribute('alt'),'Replacement photo');assert.ok(await out.evaluate(e=>e.getBoundingClientRect().width>0));assert.equal(await generated.locator('#other-photo .mwb-crop-frame').count(),0);assert.equal(await generated.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.29 visual filter presets, real adjusted pixels, detail/shadow and clean export',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {nodeClass}=await import('../packages/design/index.ts');const {defaultImage}=await import('../packages/media/index.ts');
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=100;c.height=60;const ctx=c.getContext('2d')!;ctx.fillStyle='#406080';ctx.fillRect(0,0,100,60);return c.toDataURL('image/png');});
  const draft=newProject('blank',defaultBrand);draft.media=[{id:'img-source',name:'Source',data:png,width:100,height:60,originalBytes:500}];draft.data.content=[{type:'Image',props:{...defaultImage,id:'photo',assetId:'img-source',alt:'Photo'}},{type:'Image',props:{...defaultImage,id:'other-photo',assetId:'img-source',alt:'Other'}}];
  await page.getByLabel('Import project JSON').setInputFiles({name:'photo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
  const frame=page.frameLocator('iframe'),photo=frame.locator('.'+nodeClass('photo')),img=photo.locator('img');await photo.click();
  const tab=page.getByRole('tab',{name:'Appearance'});await tab.click();assert.equal(await tab.getAttribute('data-release-new'),['0.0.24','0.0.25','0.0.28','0.0.29','0.0.30','0.0.31','0.0.36','0.0.39'].includes(version)?version:null);
  const inspector=page.getByRole('region',{name:'Advanced properties inspector'});await inspector.getByText('Photo adjustments & filters',{exact:true}).click();
  await inspector.getByRole('button',{name:'Filter warm',exact:true}).click();assert.equal(await inspector.getByRole('button',{name:'Filter warm'}).getAttribute('aria-pressed'),'true');
  await inspector.getByText('Light, colour & detail',{exact:true}).click();const brightness=inspector.getByLabel('Brightness',{exact:true});await brightness.focus();await brightness.press('End');assert.match(await img.evaluate(e=>getComputedStyle(e).filter),/brightness\(2\)/);
  const sharpen=inspector.getByLabel('Sharpen',{exact:true});await sharpen.focus();await sharpen.press('End');await photo.locator('feConvolveMatrix').waitFor({state:'attached'});
  await inspector.getByRole('button',{name:'Split compare'}).click();await inspector.getByAltText('Original half').waitFor();
  await inspector.getByText('Image shadow',{exact:true}).click();await inspector.getByLabel('Enable image shadow').check();assert.notEqual(await img.evaluate(e=>getComputedStyle(e).boxShadow),'none');
  const other=frame.locator('.'+nodeClass('other-photo')+' img');assert.equal(await other.evaluate(e=>getComputedStyle(e).filter),'none');
  await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');const outImg=out.locator('#photo img');await outImg.waitFor();assert.match(await outImg.evaluate(e=>getComputedStyle(e).filter),/brightness\(2\)/);assert.equal(await out.locator('#photo feConvolveMatrix').count(),1);assert.equal(await out.locator('#other-photo img').evaluate(e=>getComputedStyle(e).filter),'none');
  const pixels=async(buffer:Buffer)=>page.evaluate(async b=>{const im=new Image();im.src='data:image/png;base64,'+b;await im.decode();const canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;const ctx=canvas.getContext('2d')!;ctx.drawImage(im,0,0);return [...ctx.getImageData(Math.floor(im.width/2),Math.floor(im.height/2),1,1).data];},buffer.toString('base64'));
  const adjusted=await pixels(await outImg.screenshot()),original=await pixels(await out.locator('#other-photo img').screenshot());assert.notDeepEqual(adjusted,original);assert.ok(adjusted[0]!>original[0]!);assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.30 inserts typed shapes, gradients, keyboard and pointer endpoints, and exports vectors',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const draft=newProject('blank',defaultBrand);
  await page.getByLabel('Import project JSON').setInputFiles({name:'shapes.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
  const ribbon=page.getByLabel('Main editing toolbox'),tab=ribbon.getByRole('tab',{name:'Insert'});await tab.click();assert.equal(await tab.getAttribute('data-release-new'),['0.0.24','0.0.30','0.0.31','0.0.35','0.0.36','0.0.37','0.0.38','0.0.39'].includes(version)?version:null);
  await ribbon.getByRole('button',{name:'Rectangle',exact:true}).click();const frame=page.frameLocator('iframe'),shapes=frame.locator('.mwb-shape');await shapes.first().waitFor();await shapes.first().click();
  const inspector=page.getByRole('region',{name:'Advanced properties inspector'});await inspector.getByLabel('Shape fill mode').selectOption('gradient');await inspector.getByLabel('Border style').selectOption('dashed');await inspector.getByLabel('Decorative shape').uncheck();await inspector.getByLabel('Shape accessible label').fill('Gradient badge');await inspector.getByLabel('Shape accessible label').press('Tab');await shapes.first().locator('svg[aria-label="Gradient badge"] rect').waitFor();
  assert.equal(await shapes.first().locator('linearGradient').count(),1);assert.ok(await shapes.first().evaluate(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0));
  await tab.click();await ribbon.getByRole('button',{name:'Arrow',exact:true}).click();await shapes.nth(1).waitFor();await shapes.nth(1).click();
  await inspector.getByLabel('Start arrowhead').selectOption('circle');const handle=inspector.getByRole('button',{name:'Drag line endpoint 1'});await handle.focus();await handle.press('ArrowRight');assert.equal(await inspector.getByLabel('Endpoint x1').inputValue(),'11');
  await handle.scrollIntoViewIfNeeded();const b=await handle.boundingBox();assert.ok(b);await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+15,b.y+b.height/2-5);await page.mouse.up();assert.ok(Number(await inspector.getByLabel('Endpoint x1').inputValue())>11);
  await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');await out.locator('svg[aria-label="Gradient badge"] rect').waitFor();assert.equal(await out.locator('svg.mwb-vector-shape').count(),2);assert.equal(await out.locator('line[marker-start][marker-end]').count(),1);assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.31 inserts original advanced vectors and routes attached connectors',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
 const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {makeShape,defaultPlacement}=await import('../packages/design/index.ts');
 const draft=newProject('blank',defaultBrand);draft.data.content=[{type:'Shape',props:{id:'target-a',shape:makeShape('diamond'),design:{placement:{...defaultPlacement,x:5,y:20,width:20,height:80}}}},{type:'Shape',props:{id:'target-b',shape:makeShape('star'),design:{placement:{...defaultPlacement,x:65,y:180,width:20,height:80}}}}];
 await page.getByLabel('Import project JSON').setInputFiles({name:'connectors.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
 const ribbon=page.getByLabel('Main editing toolbox');await ribbon.getByRole('tab',{name:'Insert'}).click();const button=ribbon.getByRole('button',{name:'Connector',exact:true});assert.equal(await button.getAttribute('data-release-new'),['0.0.31','0.0.36'].includes(version)?version:null);await button.click();
 const shapes=page.frameLocator('iframe').locator('.mwb-shape');await shapes.nth(2).waitFor();await shapes.nth(2).click();
 const inspector=page.getByRole('region',{name:'Advanced properties inspector'});await inspector.getByLabel('Connector routing').selectOption('curved');await inspector.getByLabel('Start attachment').selectOption('target-a');await inspector.getByLabel('End attachment').selectOption('target-b');await inspector.getByLabel('End anchor').selectOption('left');
 await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');const path=out.locator('[data-connector-route]');await path.waitFor();assert.match(await path.evaluate(e=>getComputedStyle(e).d),/C /);assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.32 marquee, additive selection, atomic drag, arrangement and painter',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
 const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {makeShape,defaultPlacement,nodeClass}=await import('../packages/design/index.ts');
 const draft=newProject('blank',defaultBrand);draft.data.content=[{type:'Shape',props:{id:'a',shape:{...makeShape('star'),color:'#ff0000'},design:{placement:{...defaultPlacement,x:10,y:80,width:16,height:70}}}},{type:'Shape',props:{id:'b',shape:makeShape('diamond'),design:{placement:{...defaultPlacement,x:40,y:120,width:16,height:70}}}},{type:'Shape',props:{id:'c',shape:makeShape('ellipse'),design:{placement:{...defaultPlacement,x:75,y:100,width:12,height:70}}}}];
 await page.getByLabel('Import project JSON').setInputFiles({name:'batch.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
 const ribbon=page.getByLabel('Main editing toolbox');await ribbon.getByRole('tab',{name:'Arrange'}).click();const launch=ribbon.getByRole('button',{name:'Multi-select & arrange'});assert.equal(await launch.getAttribute('data-release-new'),version==='0.0.32'?version:null);await launch.click();
 const panel=page.getByRole('dialog',{name:'Free positioning'}),canvas=panel.getByLabel('Composition canvas');const a=canvas.locator('.'+nodeClass('a')),b=canvas.locator('.'+nodeClass('b')),c=canvas.locator('.'+nodeClass('c'));await a.waitFor();
 const ar=await a.boundingBox(),br=await b.boundingBox(),cr=await c.boundingBox();assert.ok(ar&&br&&cr);await page.mouse.move(ar.x-10,ar.y-15);await page.mouse.down();await page.mouse.move(br.x+br.width+5,br.y+br.height+5,{steps:8});await panel.getByLabel('Selection marquee').waitFor();await page.mouse.up();await panel.getByText('2 elements selected',{exact:true}).waitFor();
 await c.click({modifiers:['Shift']});await panel.getByText('3 elements selected',{exact:true}).waitFor();await c.click({modifiers:['Control']});await panel.getByText('2 elements selected',{exact:true}).waitFor();
 await page.mouse.move(ar.x+ar.width/2,ar.y+ar.height/2);await page.mouse.down();await page.mouse.move(ar.x+ar.width/2+30,ar.y+ar.height/2+40,{steps:5});await page.mouse.up();
 const top=async(el:typeof a)=>Number.parseFloat(await el.evaluate(e=>getComputedStyle(e).top));assert.equal(await top(a),120);assert.equal(await top(b),160);
 await panel.getByRole('button',{name:'Undo selection edit'}).click();assert.equal(await top(a),80);assert.equal(await top(b),120);
 await panel.getByLabel('Arrange selection').selectOption('align-top');await panel.getByRole('button',{name:'Apply arrangement'}).click();assert.equal(await top(b),80);
 await panel.getByRole('button',{name:'Clear selection',exact:true}).click();await a.click();await panel.getByRole('button',{name:'Copy source formatting'}).click();await b.click();assert.equal(await b.locator('polygon').getAttribute('fill'),'#ff0000');assert.equal(await b.locator('polygon').count(),1);
 await panel.getByRole('button',{name:'Close',exact:true}).click();await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');await out.locator('#b polygon').waitFor();assert.equal(await out.locator('#b polygon').getAttribute('fill'),'#ff0000');assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.33 zoom-aware ruler and guide controls remain authoring-only',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
 const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {makeShape,defaultPlacement,nodeClass}=await import('../packages/design/index.ts');
 const draft=newProject('blank',defaultBrand);draft.data.content=[{type:'Shape',props:{id:'guide-a',shape:makeShape('rectangle'),design:{placement:{...defaultPlacement,x:10,y:80,width:16,height:70}}}}];
 await page.getByLabel('Import project JSON').setInputFiles({name:'guides.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
 const ribbon=page.getByLabel('Main editing toolbox');await ribbon.getByRole('tab',{name:'View',exact:true}).click();const launch=ribbon.getByRole('button',{name:'Rulers, guides & views'});assert.equal(await launch.getAttribute('data-release-new'),version==='0.0.33'?version:null);await launch.click();
 const panel=page.getByRole('dialog',{name:'Free positioning'});await panel.getByText('Rulers & canvas guides',{exact:true}).click();await panel.getByLabel('Show pixel rulers').check();await panel.getByLabel('Horizontal pixel ruler').waitFor();await panel.getByLabel('Show 24px grid').check();await panel.getByLabel('Column guide preset').selectOption('4');assert.equal(await panel.locator('.mwb-column-overlay').count(),4);
 await panel.getByRole('button',{name:'Add vertical guide'}).click();await panel.getByLabel('Guide 1 position').fill('200');await panel.getByLabel('Canvas zoom').selectOption('50');const g=panel.getByRole('button',{name:'Drag guide 1'});const r=await g.boundingBox();assert.ok(r);await page.mouse.move(r.x+r.width/2,r.y+50);await page.mouse.down();await page.mouse.move(r.x+r.width/2+20,r.y+50,{steps:5});await page.mouse.up();assert.ok(Math.abs(Number(await panel.getByLabel('Guide 1 position').inputValue())-240)<=2);
 await panel.getByLabel('Lock guide 1').check();assert.equal(await g.isDisabled(),true);await panel.getByLabel('Show guides and overlays').uncheck();assert.equal(await g.count(),0);await panel.getByLabel('Show pixel rulers').uncheck();
 await panel.getByLabel('Position layer').selectOption('guide-a');const a=panel.getByLabel('Composition canvas').locator('.'+nodeClass('guide-a'));const box=await a.boundingBox();assert.ok(box);await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+20,box.y+box.height/2+20,{steps:5});await page.mouse.up();assert.ok(Math.abs(Number(await panel.getByLabel('Y (px)').inputValue())-120)<=2);
 await panel.getByRole('button',{name:'Focus canvas'}).click();await panel.getByRole('button',{name:'Show controls'}).click();await panel.getByRole('button',{name:'Close',exact:true}).click();await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');await out.locator('#guide-a').waitFor();assert.equal(await out.locator('.mwb-guide-overlay,[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.34 individual backgrounds and responsive layout reach generated website',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
 const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {siteOf,emptyData}=await import('../apps/studio/src/pages.ts');
 const draft=newProject('blank',defaultBrand);draft.data.content=[{type:'Paragraph',props:{id:'intro',text:'Page text'}}];const site=siteOf(draft);site.pages.push({id:'page-other',path:'/other',title:'Other page',description:'',data:emptyData()});draft.site=site;
 await page.getByLabel('Import project JSON').setInputFiles({name:'surface.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
 const launch=page.getByRole('button',{name:'Pages & layout',exact:true});assert.equal(await launch.getAttribute('data-release-new'),['0.0.34','0.1.0','0.1.2'].includes(version)?version:null);await launch.click();
 const panel=page.getByRole('dialog',{name:'Pages and shared layout'});await panel.locator('.page-tree button').filter({hasText:draft.brand.name}).click();
 await panel.getByText('Page background & web layout',{exact:true}).click();await panel.getByLabel('Enable individual page styling').check();await panel.getByLabel('Background mode').selectOption('solid');await panel.getByLabel('Background color',{exact:true}).fill('#dbeafe');await panel.getByLabel('Page padding (px)').fill('24');await panel.getByLabel('Page columns',{exact:true}).fill('2');
 await panel.getByLabel('Style viewport').selectOption('mobile');await panel.getByLabel('Override this viewport').check();await panel.getByLabel('Background color',{exact:true}).fill('#fef3c7');await panel.getByLabel('Page padding (px)').fill('8');await panel.getByRole('button',{name:'Save page settings'}).click();
 await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');const main=out.locator('#__mwb-main');await main.waitFor();assert.equal(await main.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(219, 234, 254)');assert.equal(await main.evaluate(e=>getComputedStyle(e).paddingTop),'24px');
 await page.getByRole('button',{name:'Mobile',exact:true}).click();for(let i=0;i<30;i++){if(await main.evaluate(e=>getComputedStyle(e).backgroundColor)==='rgb(254, 243, 199)')break;await page.waitForTimeout(100);}assert.equal(await main.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(254, 243, 199)');assert.equal(await main.evaluate(e=>getComputedStyle(e).paddingTop),'8px');
 await page.getByLabel('Preview page').selectOption('page-other');await out.locator('#__mwb-main.mwb-page-page-other').waitFor({state:'attached'});assert.notEqual(await main.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(254, 243, 199)');assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.35 table toolbox edits, imports and exports semantic responsive tables',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
 const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');
 const draft=newProject('blank',defaultBrand);await page.getByLabel('Import project JSON').setInputFiles({name:'table.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
 const ribbon=page.getByLabel('Main editing toolbox');await ribbon.getByRole('tab',{name:'Insert'}).click();const insert=ribbon.getByRole('button',{name:'Insert table',exact:true});assert.equal(await insert.getAttribute('data-release-new'),['0.0.35','0.0.36'].includes(version)?version:null);await insert.click();
 const panel=page.getByRole('dialog',{name:'Table editor'});await panel.waitFor();await panel.getByText('Import CSV / TSV data',{exact:true}).click();await panel.getByLabel('Tabular data').fill('Name,Price,Notes\nTea,20,Fresh\nCoffee,40,Hot');await panel.getByLabel('Replace current table data').check();await panel.getByRole('button',{name:'Import table data'}).click();
 await panel.getByLabel('Table caption').fill('Menu prices');const cell=panel.getByRole('button',{name:'Cell 2, 1',exact:true});await cell.click();await cell.press('ArrowRight');assert.equal(await panel.getByLabel('Cell text',{exact:true}).inputValue(),'20');await cell.click();await panel.getByRole('button',{name:'Cell 2, 2',exact:true}).click({modifiers:['Shift']});await panel.getByRole('button',{name:'Merge selected cells'}).click();assert.equal(await panel.getByLabel('Cell text',{exact:true}).inputValue(),'Tea\n20');await panel.getByRole('button',{name:'Split selected cell'}).click();await cell.click();await panel.getByRole('button',{name:'Cell 2, 2',exact:true}).click({modifiers:['Shift']});await panel.getByRole('button',{name:'Merge selected cells'}).click();
 await panel.getByLabel('Cell fill',{exact:true}).fill('#dbeafe');await panel.getByLabel('Selected column width (px)').fill('280');await panel.getByRole('button',{name:'Insert row after',exact:true}).click();await panel.getByRole('button',{name:'Apply table changes'}).click();await panel.waitFor({state:'hidden'});
 await insert.click();await panel.waitFor();await panel.getByLabel('Table caption').fill('Stacked table');await panel.getByLabel('Narrow screen behavior').selectOption('stack');await panel.getByRole('button',{name:'Apply table changes'}).click();await panel.waitFor({state:'hidden'});
 await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');const table=out.getByRole('table',{name:'Menu prices'});await table.waitFor();assert.equal(await table.locator('tr').count(),4);const merged=table.locator('td[colspan="2"]');assert.equal(await merged.textContent(),'Tea\n20');assert.equal(await merged.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(219, 234, 254)');assert.equal(await table.locator('th[scope=col]').count(),3);
 await page.getByRole('button',{name:'Mobile',exact:true}).click();const region=out.getByRole('region',{name:'Menu prices'});await region.waitFor();for(let i=0;i<25;i++){if(await region.evaluate(e=>e.scrollWidth>e.clientWidth))break;await page.waitForTimeout(100);}assert.ok(await region.evaluate(e=>e.scrollWidth>e.clientWidth));const stack=out.getByRole('table',{name:'Stacked table'});assert.equal(await stack.locator('tbody').evaluate(e=>getComputedStyle(e).display),'block');assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.36 chart symbols, data import and accessible static chart export',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
 const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');
 const draft=newProject('blank',defaultBrand);await page.getByLabel('Import project JSON').setInputFiles({name:'chart.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
 const ribbon=page.getByLabel('Main editing toolbox');await ribbon.getByRole('tab',{name:'Insert'}).click();const insert=ribbon.getByRole('button',{name:'Bar chart',exact:true});assert.equal(await insert.getAttribute('data-release-new'),version==='0.0.36'?version:null);assert.equal(await insert.locator('svg').count(),1);await insert.click();
 const panel=page.getByRole('dialog',{name:'Chart editor'});await panel.waitFor();await panel.getByText('Import CSV / TSV data',{exact:true}).click();await panel.getByLabel('Chart CSV / TSV data').fill('Category,Revenue,Cost\nA,10,5\nB,-4,2\nC,,3');await panel.getByLabel('Replace current chart data').check();await panel.getByRole('button',{name:'Import chart data'}).click();await panel.getByRole('textbox',{name:'Chart title',exact:true}).fill('Sales report');await panel.getByLabel('Series color 1').fill('#ff0000');await panel.getByLabel('Chart type').selectOption('line');await panel.getByLabel('Chart type').selectOption('bar');assert.equal(await panel.locator('.mwb-chart-svg rect').count(),5);await panel.getByRole('button',{name:'Apply chart changes'}).click();await panel.waitFor({state:'hidden'});
 await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');const fig=out.locator('figure.mwb-chart-figure');await fig.waitFor();assert.equal(await fig.getByRole('img',{name:'Sales report'}).locator('rect').count(),5);await fig.getByText('Chart data',{exact:true}).click();assert.equal(await fig.getByRole('table',{name:'Sales report data'}).locator('td').filter({hasText:'-4'}).count(),1);assert.equal(await fig.locator('rect[fill="#ff0000"]').count(),2);assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.37 drawing and free text box tools persist and export editable content',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
 const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');
 const draft=newProject('blank',defaultBrand);await page.getByLabel('Import project JSON').setInputFiles({name:'drawing.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
 const ribbon=page.getByLabel('Main editing toolbox');await ribbon.getByRole('tab',{name:'Insert'}).click();const ink=ribbon.getByRole('button',{name:'Insert drawing',exact:true});assert.equal(await ink.getAttribute('data-release-new'),version==='0.0.37'?version:null);await ink.click();
 const panel=page.getByRole('dialog',{name:'Drawing editor'});await panel.waitFor();await panel.getByRole('button',{name:'Curve',exact:true}).click();await panel.getByRole('button',{name:'Add point',exact:true}).click();await panel.getByRole('spinbutton',{name:'Point X',exact:true}).fill('300');await panel.getByRole('spinbutton',{name:'Point Y',exact:true}).fill('40');await panel.getByRole('button',{name:'Add point',exact:true}).click();await panel.getByRole('spinbutton',{name:'Point X',exact:true}).fill('500');await panel.getByRole('button',{name:'Add point',exact:true}).click();await panel.getByRole('button',{name:'Finish stroke',exact:true}).click();await panel.getByLabel('Selected stroke color',{exact:true}).fill('#ff0000');await panel.getByRole('button',{name:'Undo stroke edit'}).click();await panel.getByRole('button',{name:'Redo stroke edit'}).click();await panel.getByRole('textbox',{name:'Accessible drawing label',exact:true}).fill('Custom curve');await panel.getByRole('button',{name:'Apply drawing changes'}).click();await panel.waitFor({state:'hidden'});
 await ribbon.getByRole('button',{name:'Insert text box',exact:true}).click();const text=page.getByRole('dialog',{name:'Insert text box'});await text.getByRole('textbox',{name:'Text box content',exact:true}).fill('Editable annotation');await text.getByLabel('Text box font family',{exact:true}).selectOption('Georgia');await text.getByRole('spinbutton',{name:'Text box font size',exact:true}).fill('48');await text.getByRole('button',{name:'Add text box',exact:true}).click();await text.waitFor({state:'hidden'});
 await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');const svg=out.getByRole('img',{name:'Custom curve',exact:true});await svg.waitFor();assert.match((await svg.locator('path').getAttribute('d'))!,/ Q /);assert.equal(await svg.locator('path').getAttribute('stroke'),'#ff0000');const label=out.getByText('Editable annotation',{exact:true});await label.waitFor();assert.equal(await label.evaluate(e=>getComputedStyle(e).fontSize),'48px');assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.38 local font upload applies and loads the actual custom face in the website preview',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
 const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {testFontBase64}=await import('./fixtures/font-fixture.ts');
 const draft=newProject('blank',defaultBrand);await page.getByLabel('Import project JSON').setInputFiles({name:'fonts.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
 const ribbon=page.getByLabel('Main editing toolbox');await ribbon.getByRole('tab',{name:'Text',exact:true}).click();const manage=ribbon.getByRole('button',{name:'Manage custom fonts',exact:true});assert.equal(await manage.getAttribute('data-release-new'),version==='0.0.38'?version:null);await manage.click();
 const panel=page.getByRole('dialog',{name:'Font library'});await panel.getByLabel('Upload font file').setInputFiles({name:'Geometry.ttf',mimeType:'font/ttf',buffer:Buffer.from(testFontBase64,'base64')});
 const add=panel.getByRole('button',{name:'Add font',exact:true});assert.ok(await add.isDisabled());await panel.getByLabel('Font display name').fill('Test geometry');await panel.getByLabel('I have permission to embed this font on the website.').check();await add.click();await panel.getByRole('status').waitFor();assert.match(await panel.getByRole('status').textContent()??'',/uploaded/);await panel.getByRole('button',{name:'Close font library'}).click();
 await ribbon.getByRole('button',{name:'Insert text box',exact:true}).click();const box=page.getByRole('dialog',{name:'Insert text box'});await box.getByLabel('Text box content').fill('AB AB');await box.getByLabel('Text box font family').selectOption({label:'Test geometry (custom)'});await box.getByLabel('Text box position').selectOption('flow');await box.getByRole('button',{name:'Add text box'}).click();await box.waitFor({state:'hidden'});
 await manage.click();assert.ok(await panel.getByRole('button',{name:'Delete font Test geometry'}).isDisabled());await panel.getByRole('button',{name:'Close font library'}).click();
 await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');const label=out.getByText('AB AB',{exact:true});await label.waitFor();assert.ok(await label.evaluate(async e=>{const family=getComputedStyle(e).fontFamily;const id=family.match(/mwb-font-[a-f0-9]{24}/)?.[0];if(!id)return false;const faces=await e.ownerDocument.fonts.load('32px "'+id+'"','AB');return faces.some(f=>f.status==='loaded');}));assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.39 inserts and fills image frames, custom masks, and exports visual clipping without changing image accessibility',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=160;c.height=80;const ctx=c.getContext('2d')!;ctx.fillStyle='#ef4444';ctx.fillRect(0,0,80,80);ctx.fillStyle='#2563eb';ctx.fillRect(80,0,80,80);return c.toDataURL('image/png');});
  const draft=newProject('blank',defaultBrand);draft.media=[{id:'img-source',name:'Source',data:png,width:160,height:80,originalBytes:500}];
  await page.getByLabel('Import project JSON').setInputFiles({name:'frames.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(draft)))});
  const ribbon=page.getByLabel('Main editing toolbox');await ribbon.getByRole('tab',{name:'Insert'}).click();const insert=ribbon.getByRole('button',{name:'Insert Circle image frame',exact:true});assert.equal(await insert.getAttribute('data-release-new'),version==='0.0.39'?version:null);await insert.click();
  const frame=page.frameLocator('iframe'),placeholder=frame.locator('.mwb-empty-image-frame');await placeholder.click();
  const inspector=page.getByRole('region',{name:'Advanced properties inspector'});await inspector.getByLabel('Frame image',{exact:true}).selectOption('img-source');
  const crop=frame.locator('.mwb-crop-frame');await crop.waitFor();assert.match(await crop.evaluate(e=>getComputedStyle(e).clipPath),/^circle/);
  await inspector.getByLabel('Mask shape',{exact:true}).selectOption('custom');const points=inspector.getByLabel('Custom mask points');await points.fill('0,0\n100,0\n90,100\n10,100');await inspector.getByRole('button',{name:'Apply polygon'}).click();assert.match(await crop.evaluate(e=>getComputedStyle(e).clipPath),/90% 100%/);
  await inspector.getByLabel('Enable visual mask').uncheck();await crop.waitFor({state:'detached'});await inspector.getByLabel('Enable visual mask').check();await crop.waitFor();
  const focal=inspector.getByLabel('Frame focal X');const before=await crop.evaluate(e=>getComputedStyle(e.querySelector('.mwb-crop-content')!).left);await focal.focus();await focal.press('End');assert.notEqual(await crop.evaluate(e=>getComputedStyle(e.querySelector('.mwb-crop-content')!).left),before);
  const access=inspector.getByText('Accessibility',{exact:true});await access.click();const alt=inspector.getByLabel('Toolbox Alternative text');await alt.fill('Two-color source');await alt.press('Tab');
  await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');const img=out.getByRole('img',{name:'Two-color source'});await img.waitFor();assert.match(await out.locator('.mwb-crop-frame').evaluate(e=>getComputedStyle(e).clipPath),/90% 100%/);assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('v0.0.40 direct canvas text editing and named paragraph styles integrate with export and project undo',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const {newProject}=await import('../apps/studio/src/projects.ts');const {defaultBrand}=await import('../apps/studio/src/branding.ts');const {toPortable}=await import('../apps/studio/src/portable.ts');const {nodeClass}=await import('../packages/design/index.ts');
  const p=newProject('blank',defaultBrand);p.data.content=[{type:'Paragraph',props:{id:'canvas-rich',text:'Alpha Beta'}},{type:'Paragraph',props:{id:'second-line',text:'Another heading'}}];
  await page.getByLabel('Import project JSON').setInputFiles({name:'canvas-rich.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(toPortable(p)))});
  const frame=page.frameLocator('iframe'),target=frame.locator('.'+nodeClass('canvas-rich'));await target.click();
  const ribbon=page.getByLabel('Main editing toolbox');await ribbon.getByRole('tab',{name:'Text'}).click();const edit=ribbon.getByRole('button',{name:'Edit text on canvas'});assert.equal(await edit.getAttribute('data-release-new'),version==='0.0.40'?version:null);await edit.click();
  const field=frame.getByRole('textbox',{name:'Canvas rich text'});await field.waitFor();await field.press('End');await field.press('Space');await field.press('N');await field.press('e');await field.press('w');assert.equal(await field.textContent(),'Alpha Beta New');
  await field.press('Control+a');assert.equal(await field.evaluate(e=>e.ownerDocument.getSelection()?.toString()),'Alpha Beta New');await frame.getByRole('button',{name:'Canvas Bold'}).click();assert.equal(await field.locator('span').first().evaluate(e=>getComputedStyle(e).fontWeight),'700');await frame.getByRole('button',{name:'Apply canvas text'}).click();await field.waitFor({state:'detached'});assert.match(await target.textContent()??'',/Alpha Beta New/);
  await target.click();const inspector=page.getByRole('region',{name:'Advanced properties inspector'});await inspector.getByText('Selected text formatting',{exact:true}).click();await inspector.getByText('Paragraph structure',{exact:true}).click();
  await inspector.getByLabel('Paragraph role').selectOption('h2');await inspector.getByLabel('Paragraph alignment').selectOption('center');await inspector.getByLabel('Paragraph style name').fill('Centered heading');await inspector.getByRole('button',{name:'Save paragraph style'}).click();
  const another=frame.locator('.'+nodeClass('second-line'));await another.click();for(const label of ['Selected text formatting','Paragraph structure']){const summary=inspector.locator('summary').filter({hasText:label});if(!await summary.evaluate(e=>(e.parentElement as HTMLDetailsElement).open))await summary.click();}await inspector.getByLabel('Saved paragraph style').selectOption('Centered heading');await inspector.getByRole('button',{name:'Apply paragraph style'}).click();await another.locator('h2').waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');const first=out.locator('#canvas-rich h2');await first.waitFor();assert.match(await first.textContent()??'',/Alpha Beta New/);assert.equal(await out.locator('#second-line h2').evaluate(e=>getComputedStyle(e).textAlign),'center');assert.equal(await out.locator('[data-release-new],[contenteditable]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('M3 pilot blog and custom mix build real selected content and route links',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8')),file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const mix=page.locator('.template-card').filter({hasText:'Custom mix'});assert.equal(await mix.getAttribute('data-release-new'),version==='0.1.0'?version:null);await mix.click();
  await page.getByPlaceholder('e.g. Copperleaf Café').fill('Mix journal');await page.getByLabel('Feature / project',{exact:true}).uncheck();await page.getByLabel('Menu & prices',{exact:true}).check();await page.getByLabel('Static blog & article',{exact:true}).check();await page.getByRole('button',{name:/Create & open editor/}).click();
  await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');await out.getByText('Masala dosa',{exact:true}).waitFor();assert.equal(await out.getByText('What we offer',{exact:true}).count(),0);await out.getByRole('link',{name:'Read article: Welcome to our journal'}).click();await out.getByRole('heading',{name:'Welcome to our journal',exact:true}).waitFor();await out.getByRole('link',{name:'Back to home'}).click();await out.getByText('Masala dosa',{exact:true}).waitFor();
  await page.getByRole('button',{name:'← Back to editor'}).click();await page.getByRole('button',{name:'Pages & layout'}).click();await page.getByLabel('Page type').selectOption('article');await page.getByLabel('Page title',{exact:true}).fill('Second article');assert.equal(await page.getByLabel('Page URL').inputValue(),'/blog/second-article');await page.getByRole('button',{name:'Create article'}).click();
  await page.frameLocator('iframe').getByRole('heading',{name:'Second article'}).waitFor();await page.getByRole('button',{name:'Review & export'}).click();await page.getByLabel('Preview page').selectOption('home');await out.getByRole('link',{name:'Read article: Second article'}).click();await out.getByRole('heading',{name:'Second article',exact:true}).waitFor();assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('M3 feature store persists local presets, resolves dependencies and prunes exported assets',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8')),file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
 const store=page.getByRole('region',{name:'Feature Store and local presets'});await store.waitFor();assert.equal(await store.getAttribute('data-release-new'),version==='0.1.1'?version:null);
 await store.getByLabel('Preset name').fill('Food enquiry');assert.ok(await store.getByLabel('WhatsApp enquiry').isDisabled());await store.getByLabel('Menu & prices',{exact:true}).check();await store.getByLabel('WhatsApp enquiry').check();assert.ok(await store.getByLabel('Shopping basket').isChecked());
 await store.getByRole('button',{name:'Capability details'}).click();assert.match(await store.getByText('Payments (planned)',{exact:true}).locator('..').textContent()??'',/Unavailable/);
 await store.getByRole('button',{name:'Save preset'}).click();await store.getByRole('button',{name:'Use Food enquiry'}).waitFor();await page.reload();await store.getByRole('button',{name:'Use Food enquiry'}).waitFor();await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.setViewportSize({width:1600,height:1000});
 await store.getByRole('button',{name:'Edit Food enquiry'}).click();await store.getByLabel('Preset name').fill('Food enquiry 2');await store.getByRole('button',{name:'Save preset'}).click();
 await store.getByRole('button',{name:'Use Food enquiry 2'}).click();await page.getByPlaceholder('e.g. Copperleaf Café').fill('Local preset site');assert.ok(await page.getByLabel('Menu & prices',{exact:true}).isChecked());assert.ok(await page.getByLabel('WhatsApp enquiry').isChecked());
 await page.getByRole('button',{name:/Create & open editor/}).click();await page.getByRole('button',{name:'Review & export'}).click();await page.getByLabel('WhatsApp destination').fill('919876543210');await page.getByText('assets/message.js',{exact:true}).waitFor();await page.getByLabel('Shopping basket').uncheck();await page.getByText('assets/message.js',{exact:true}).waitFor({state:'detached'});assert.equal(await page.getByText('assets/message.js',{exact:true}).count(),0);assert.equal(await page.getByText('assets/basket.js',{exact:true}).count(),0);
 assert.equal(await page.frameLocator('iframe[title="Generated website preview"]').locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('M3 SEO and Kannada page routes export canonical metadata and remain narrow-width friendly',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8')),file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(15000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
 await page.getByRole('button',{name:'+ New blank project'}).click();await page.getByPlaceholder('e.g. Copperleaf Café').fill('Language site');await page.getByRole('button',{name:/Create & open editor/}).click();
 const open=page.getByRole('button',{name:'Pages & layout',exact:true});assert.equal(await open.getAttribute('data-release-new'),version==='0.1.2'?version:null);await open.click();
 await page.getByLabel('Page title',{exact:true}).fill('ನಮ್ಮ ಸಂಸ್ಥೆಯ ಕುರಿತು');await page.getByLabel('Page language').selectOption('kn-IN');await page.getByRole('button',{name:'Use language route'}).click();assert.match(await page.getByLabel('Page URL',{exact:true}).inputValue(),/^\/kn\//);await page.getByLabel('Page URL',{exact:true}).fill('/kn/about');
 await page.getByLabel('SEO description').fill('ನಮ್ಮ ಸಂಸ್ಥೆಯ ಮಾಹಿತಿ');await page.getByLabel('Canonical website origin').fill('http://example.com');await page.getByRole('button',{name:'Create page',exact:true}).click();await page.getByRole('dialog',{name:'Pages and shared layout'}).getByRole('alert').waitFor();
 await page.getByLabel('Canonical website origin').fill('https://example.com');await page.getByRole('button',{name:'Create page',exact:true}).click();await page.getByRole('dialog',{name:'Pages and shared layout'}).waitFor({state:'hidden'});
 await page.getByRole('button',{name:'Review & export'}).click();await page.getByLabel('Preview page').selectOption({label:'ನಮ್ಮ ಸಂಸ್ಥೆಯ ಕುರಿತು'});await page.getByText('sitemap.xml',{exact:true}).waitFor();
 const out=page.frameLocator('iframe[title="Generated website preview"]');await out.getByRole('heading',{name:'ನಮ್ಮ ಸಂಸ್ಥೆಯ ಕುರಿತು'}).waitFor();assert.equal(await out.locator('html').getAttribute('lang'),'kn-IN');assert.equal(await out.locator('link[rel=canonical]').getAttribute('href'),'https://example.com/kn/about/');assert.equal(await out.locator('meta[name=description]').getAttribute('content'),'ನಮ್ಮ ಸಂಸ್ಥೆಯ ಮಾಹಿತಿ');
 for(const name of ['Narrow','Mobile','Tablet','Desktop']){await page.getByRole('button',{name,exact:true}).click();assert.equal(await out.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth),true,name+' Kannada page overflow');}assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('release review filters findings and creates real responsive media candidates',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});page.setDefaultTimeout(12000);
 await page.goto(pathToFileURL(file).href);await page.getByRole('button',{name:/New blank project/}).click();await page.getByPlaceholder('e.g. Copperleaf Café').fill('Responsive test');await page.getByRole('button',{name:/Create & open editor/}).click();
 await page.getByRole('button',{name:'Media library'}).click();const media=page.getByRole('dialog',{name:'Media library'});
 const png=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=1400;c.height=700;const x=c.getContext('2d')!;for(let i=0;i<1400;i+=5){x.fillStyle='hsl('+i%360+' 80% 46%)';x.fillRect(i,0,5,700);}return c.toDataURL('image/png').split(',')[1]!;}),'base64');
 await media.getByLabel('Upload image').setInputFiles({name:'responsive.png',mimeType:'image/png',buffer:png});
 await media.getByRole('button',{name:'Generate responsive variants'}).click();await media.getByText('Responsive variants saved.').waitFor();
 await media.getByLabel('Alternative text').fill('Responsive illustration');await media.getByRole('button',{name:'Add image to page'}).click();
 await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');
 await page.getByRole('button',{name:'Narrow',exact:true}).click();const image=out.getByAltText('Responsive illustration');await image.waitFor();assert.match((await image.getAttribute('srcset'))??'',/480w/);assert.equal(await image.getAttribute('sizes'),'100vw');
 const skip=out.getByRole('link',{name:'Skip to content'});await skip.focus();await skip.press('Enter');await out.locator('main:focus').waitFor();
 await page.getByLabel('Filter review findings').selectOption('Blocking only');await page.getByText('No findings in this filter.').waitFor();
 await page.getByText('Page performance & responsive images',{exact:true}).click();await page.getByText(/exported smaller image variants/).waitFor();
 const d=page.waitForEvent('download');await page.getByRole('button',{name:'Download quality report'}).click();const downloaded=await d;const report=JSON.parse(await readFile((await downloaded.path())!,'utf8'));assert.ok(report.metrics.responsiveVariants>0);assert.ok(Array.isArray(report.draftFindings));
 }finally{await browser.close();}
});

test('named local snapshot comparison and safe restoration survive reload, and source ZIP imports an independent draft',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{const page=await browser.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});page.setDefaultTimeout(15000);await page.goto(pathToFileURL(file).href);
 await page.getByRole('button',{name:'Open sample project'}).click();const frame=page.frameLocator('iframe');
 const history=page.getByRole('button',{name:/Version history/});assert.equal(await history.getAttribute('data-release-new'),version==='0.1.4'?version:null);
 await history.click();const panel=page.getByRole('dialog',{name:'Version history'});
 await panel.getByLabel('Snapshot name').fill('Original menu');await panel.getByRole('button',{name:'Save snapshot'}).click();await panel.getByText('Snapshot saved locally.').waitFor();await panel.getByRole('button',{name:'Close',exact:true}).click();
 await frame.getByText('Masala dosa',{exact:true}).click();await page.locator('input[name=name]:visible').first().fill('Updated dosa');await frame.getByText('Updated dosa',{exact:true}).waitFor();await page.getByText('Draft saved locally',{exact:true}).waitFor();
 await page.reload();await page.getByRole('button',{name:/Copperleaf.*Local draft/}).click();await history.click();await panel.getByRole('button',{name:/Original menu/}).click();
 await panel.getByLabel('Comparison viewport').selectOption('768');
 await page.frameLocator('iframe[title="Saved version preview"]').getByText('Masala dosa',{exact:true}).waitFor();await page.frameLocator('iframe[title="Current draft preview"]').getByText('Updated dosa',{exact:true}).waitFor();
 assert.equal(await page.frameLocator('iframe[title="Saved version preview"]').locator('html').evaluate(el=>el.clientWidth),768);
 await panel.getByRole('button',{name:'Restore selected snapshot'}).click();await panel.getByRole('button',{name:'Confirm restore'}).click();await panel.waitFor({state:'hidden'});await frame.getByText('Masala dosa',{exact:true}).waitFor();
 await history.click();await panel.getByRole('button',{name:/Before restoring Original menu/}).click();await page.frameLocator('iframe[title="Saved version preview"]').getByText('Updated dosa',{exact:true}).waitFor();await panel.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('button',{name:'Review & export'}).click();const downloading=page.waitForEvent('download');await page.getByRole('button',{name:'Download editable source ZIP'}).click();const source=await downloading;const bytes=await readFile((await source.path())!);
 await page.getByRole('button',{name:'Back to editor'}).click();await page.getByRole('button',{name:'Projects',exact:false}).first().click();
 await page.getByLabel('Import source ZIP').setInputFiles({name:'source.zip',mimeType:'application/zip',buffer:bytes});await frame.getByText('Masala dosa',{exact:true}).waitFor();await history.click();await panel.getByText('0/10 snapshots',{exact:false}).waitFor();
 }finally{await browser.close();}
});

test('staging handoff is opt-in, shows file review and downloads a preview-only package without cloud requests',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});page.setDefaultTimeout(15000);const external:string[]=[];page.on('request',r=>{if(r.url().startsWith('http'))external.push(r.url());});
 await page.goto(pathToFileURL(file).href);await page.getByRole('button',{name:'Open sample project'}).click();await page.getByRole('button',{name:'Review & export'}).click();
 await page.getByLabel('GitHub target repository').fill('example/staging-site');await page.getByLabel('Cloudflare Pages project').fill('example-site');await page.getByRole('button',{name:'Review staging changes'}).click();await page.getByRole('heading',{name:'File review'}).waitFor();
 const button=page.getByRole('button',{name:'Download staging handoff ZIP'});assert.equal(await button.isDisabled(),true);await page.getByLabel('I reviewed the target and website files. Prepare the handoff only.').check();const d=page.waitForEvent('download');await button.click();const artifact=await d;assert.equal(artifact.suggestedFilename(),'mwb-staging-handoff.zip');
 const {unzipSync,strFromU8}=await import('fflate');const zip=unzipSync(await readFile((await artifact.path())!));assert.ok(zip['site/index.html']);assert.equal(JSON.parse(strFromU8(zip['staging-manifest.json']!)).branch,'mwb-staging');assert.deepEqual(external,[]);
 }finally{await browser.close();}
});


// M3 acceptance preparation: exercise the new-project path rather than the prebuilt sample.
test('M3 pilot precheck: new restaurant, optional takeaway, and clean static export',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});page.setDefaultTimeout(15000);
  const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.goto(pathToFileURL(file).href);
  await page.locator('.template-card').filter({hasText:'Food & Hospitality'}).click();
  await page.getByPlaceholder('e.g. Copperleaf Café').fill('Pilot restaurant');
  await page.getByPlaceholder('A short line that describes your brand').fill('Fresh food daily');
  await page.getByRole('button',{name:/Create & open editor/}).click();
  const frame=page.frameLocator('iframe');
  await frame.getByText('Masala dosa',{exact:true}).click();
  await page.locator('input[name=name]:visible').first().fill('Pilot dosa');
  await frame.getByText('Pilot dosa',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Media library'}).click();
  const media=page.getByRole('dialog',{name:'Media library'});
  const image=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=64;c.height=48;const x=c.getContext('2d')!;x.fillStyle='#9c5522';x.fillRect(0,0,64,48);return c.toDataURL('image/png').split(',')[1]!;}),'base64');
  await media.getByLabel('Upload image').setInputFiles({name:'pilot-dish.png',mimeType:'image/png',buffer:image});
  await media.getByLabel('Alternative text').fill('Illustration of the pilot dish');
  await media.getByRole('button',{name:'Add image to page'}).click();
  await frame.getByAltText('Illustration of the pilot dish').waitFor();
  await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await page.reload();await page.getByRole('button',{name:/Pilot restaurant.*Local draft/}).click();
  await frame.getByText('Pilot dosa',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();
  const out=page.frameLocator('iframe[title="Generated website preview"]');
  await page.getByLabel('Shopping basket').uncheck();
  await out.getByAltText('Illustration of the pilot dish').waitFor();
  assert.equal(await out.locator('[data-basket]').count(),0);
  await page.getByRole('button',{name:'Mobile',exact:true}).click();
  await out.getByText('Pilot dosa',{exact:true}).waitFor();
  assert.equal(await out.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
  await page.getByLabel('WhatsApp enquiry').check();
  await page.getByLabel('WhatsApp destination').fill('15550100100');
  await out.getByRole('button',{name:'Add Pilot dosa'}).click();
  await out.getByRole('button',{name:'Add Pilot dosa'}).click();
  assert.match(await out.locator('[data-total]').innerText(),/240\.00/);
  const {unzipSync,strFromU8}=await import('fflate');
  const download=async()=>{const pending=page.waitForEvent('download');await page.getByRole('button',{name:/Download website ZIP/}).click();const d=await pending;return unzipSync(await readFile((await d.path())!));};
  const withOrder=await download();
  assert.ok(withOrder['assets/basket.js']);assert.ok(withOrder['assets/message.js']);
  await page.getByLabel('Shopping basket').uncheck();
  await out.getByText('Pilot dosa',{exact:true}).waitFor();
  await out.getByRole('button',{name:'Add Pilot dosa'}).waitFor({state:'detached'});
  const withoutOrder=await download();
  assert.ok(withoutOrder['index.html']);assert.match(strFromU8(withoutOrder['index.html']!),/Pilot dosa/);
  assert.match(strFromU8(withoutOrder['index.html']!),/Illustration of the pilot dish/);
  assert.equal(Object.keys(withoutOrder).some(p=>p.endsWith('.js')),false);
  assert.doesNotMatch(strFromU8(withoutOrder['index.html']!),/15550100100|data-basket|wa\.me/);
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('M3 pilot precheck: new portfolio, local imagery, independent routes, clean-context source restore',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});page.setDefaultTimeout(15000);
  const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.goto(pathToFileURL(file).href);
  await page.locator('.template-card').filter({hasText:'Portfolio'}).click();
  await page.getByPlaceholder('e.g. Copperleaf Café').fill('Pilot design studio');
  await page.getByPlaceholder('A short line that describes your brand').fill('Original visual work');
  await page.getByLabel('accent color').fill('#176747');
  await page.getByRole('button',{name:/Create & open editor/}).click();
  const frame=page.frameLocator('iframe');
  await frame.getByText('Original visual work',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Media library'}).click();
  const media=page.getByRole('dialog',{name:'Media library'});
  const image=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=72;c.height=48;const x=c.getContext('2d')!;x.fillStyle='#176747';x.fillRect(0,0,72,48);return c.toDataURL('image/png').split(',')[1]!;}),'base64');
  await media.getByLabel('Upload image').setInputFiles({name:'pilot-portfolio.png',mimeType:'image/png',buffer:image});
  await media.getByLabel('Alternative text').fill('Original pilot portfolio artwork');
  await media.getByRole('button',{name:'Add image to page'}).click();
  await frame.getByAltText('Original pilot portfolio artwork').waitFor();
  await page.getByRole('button',{name:'Pages & layout'}).click();
  await page.getByLabel('Page type').selectOption('article');
  await page.getByLabel('Page title',{exact:true}).fill('Pilot journal');
  await page.getByLabel('SEO description').fill('Original photography journal.');
  await page.getByRole('button',{name:'Create article'}).click();
  await frame.getByRole('heading',{name:'Pilot journal'}).waitFor();
  await page.getByRole('button',{name:'Pages & layout'}).click();
  await page.getByRole('button',{name:'Enable shared header & footer'}).click();
  await page.getByRole('button',{name:'Pages & layout'}).click();
  await page.getByRole('button',{name:'Detach shared layout',exact:true}).click();
  await page.getByRole('button',{name:'Confirm detach layout'}).click();
  assert.equal(await page.getByLabel('Active page').locator('option').count(),2);
  await page.getByRole('button',{name:'↶ Undo',exact:true}).click();
  assert.equal(await page.getByLabel('Active page').locator('option').count(),3);
  await page.getByRole('button',{name:'Review & export'}).click();
  await page.getByLabel('Preview page').selectOption('home');
  const out=page.frameLocator('iframe[title="Generated website preview"]');
  await out.getByAltText('Original pilot portfolio artwork').waitFor();
  await out.getByRole('link',{name:'Read article: Pilot journal'}).click();
  await out.getByRole('heading',{name:'Pilot journal',exact:true}).waitFor();
  assert.equal(await out.locator('meta[name=description]').getAttribute('content'),'Original photography journal.');
  const {unzipSync}=await import('fflate');
  const d=page.waitForEvent('download');await page.getByRole('button',{name:/Download website ZIP/}).click();const site=await d;
  const zip=unzipSync(await readFile((await site.path())!));
  assert.ok(zip['blog/pilot-journal/index.html']);assert.equal(Object.keys(zip).some(p=>p.endsWith('.js')),false);
  const backup=page.waitForEvent('download');await page.getByRole('button',{name:'Download editable source ZIP'}).click();const source=await backup;
  const bytes=await readFile((await source.path())!);
  const clean=await browser.newPage({viewport:{width:1600,height:1000}});
  clean.setDefaultTimeout(15000);clean.on('pageerror',e=>errors.push(e.message));clean.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await clean.goto(pathToFileURL(file).href);
  await clean.getByLabel('Import source ZIP').setInputFiles({name:'pilot-source.zip',mimeType:'application/zip',buffer:bytes});
  await clean.getByRole('button',{name:'Review & export'}).click();
  const restored=clean.frameLocator('iframe[title="Generated website preview"]');
  await restored.getByAltText('Original pilot portfolio artwork').waitFor();
  await restored.getByRole('link',{name:'Read article: Pilot journal'}).click();
  await restored.getByRole('heading',{name:'Pilot journal',exact:true}).waitFor();
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('AI context defaults to selection, redacts copy and requires approval for exact offline download',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});page.setDefaultTimeout(15000);
  const requests:string[]=[],errors:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(file).href);await page.getByRole('button',{name:'Open sample project'}).click();
  const frame=page.frameLocator('iframe');await frame.getByText('Masala dosa',{exact:true}).click();
  await page.locator('input[name=name]:visible').first().fill('Private sample dish');await frame.getByText('Private sample dish',{exact:true}).waitFor();await page.getByText('Draft saved locally',{exact:true}).waitFor();
  const trigger=page.getByRole('button',{name:'AI context',exact:true});assert.equal(await trigger.getAttribute('data-release-new'),['0.2.0','0.2.1','0.2.2','0.2.3','0.2.4'].includes(version)?version:null);await trigger.click();
  const panel=page.getByRole('dialog',{name:'AI context workspace'});await panel.waitFor();assert.equal(await panel.getByLabel('Context scope').inputValue(),'selection');
  const payload=panel.getByLabel('Exact context payload');const text=await payload.inputValue();assert.match(text,/mwb-ai-context/);assert.match(text,/"type": "Dish"/);assert.doesNotMatch(text,/Private sample dish|Filter coffee|Copperleaf/);
  const approval=panel.getByLabel('I reviewed this exact context and approve sharing it manually.');const down=panel.getByRole('button',{name:'Download context'});
  assert.ok(await down.isDisabled());assert.ok(await panel.getByRole('button',{name:'Copy context'}).isDisabled());await approval.check();assert.ok(await down.isEnabled());
  await panel.getByRole('button',{name:'JSON',exact:true}).click();assert.ok(await down.isDisabled());
  const exact=await payload.inputValue();const parsed=JSON.parse(exact);assert.equal(parsed.pages[0].nodes.length,1);assert.equal(parsed.scope,'selection');
  await approval.check();const d=page.waitForEvent('download');await down.click();const result=await d;assert.equal(result.suggestedFilename(),'mwb-ai-context.json');assert.equal(await readFile((await result.path())!,'utf8'),exact);
  await panel.getByLabel('Context scope').selectOption('project');assert.ok(await down.isDisabled());assert.match(await payload.inputValue(),/"scope": "project"/);assert.doesNotMatch(await payload.inputValue(),/Private sample dish/);
  await panel.getByLabel('Include reviewed public copy (optional)').check();assert.match(await payload.inputValue(),/Private sample dish/);assert.ok(await down.isDisabled());
  await panel.getByRole('button',{name:'Close',exact:true}).click();await frame.getByText('Private sample dish',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');await out.getByText('Private sample dish',{exact:true}).waitFor();assert.equal(await out.getByText('AI context workspace',{exact:true}).count(),0);
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('AI suggestion importer requires an approved scoped context, validates JSON files and rejects stale revisions without editing',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});page.setDefaultTimeout(15000);
  const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.goto(pathToFileURL(file).href);await page.getByRole('button',{name:'Open sample project'}).click();
  const frame=page.frameLocator('iframe');await frame.getByText('Masala dosa',{exact:true}).click();await page.getByText('Draft saved locally',{exact:true}).waitFor();
  const trigger=page.getByRole('button',{name:'AI context',exact:true});await trigger.click();
  const panel=page.getByRole('dialog',{name:'AI context workspace'});await panel.getByRole('button',{name:'JSON',exact:true}).click();
  const context=JSON.parse(await panel.getByLabel('Exact context payload').inputValue());assert.equal(context.pages[0].nodes.length,1);
  const node=context.selectedComponent;
  const patch={schema:'mwb-ai-suggestions',version:1,contextId:context.contextId,baseRevision:context.baseRevision,changes:[{op:'setText',node,field:'name',value:'Proposed dosa'},{op:'setStyle',node,field:'padding',value:24}]};
  const raw=JSON.stringify(patch);const paste=panel.getByLabel('Paste AI suggestion JSON');const validate=panel.getByRole('button',{name:'Validate suggestions'});
  await paste.fill(raw);await validate.click();await panel.getByRole('alert').filter({hasText:'Unknown context'}).waitFor();
  await panel.getByLabel('I reviewed this exact context and approve sharing it manually.').check();const d=page.waitForEvent('download');await panel.getByRole('button',{name:'Download context'}).click();await d;
  await validate.click();await panel.getByText('2 suggestions validated. No changes applied.',{exact:true}).waitFor();
  await paste.fill(JSON.stringify({...patch,changes:[{op:'setText',node:'page-1/node-999',field:'name',value:'Bad'}]}));await validate.click();await panel.getByRole('alert').filter({hasText:'outside the approved context'}).waitFor();
  await panel.getByLabel('Upload suggestion JSON').setInputFiles({name:'suggestion.json',mimeType:'application/json',buffer:Buffer.from(raw)});await validate.click();await panel.getByText('2 suggestions validated. No changes applied.',{exact:true}).waitFor();
  await panel.getByRole('button',{name:'Close',exact:true}).click();await frame.getByText('Masala dosa',{exact:true}).waitFor();assert.equal(await frame.getByText('Proposed dosa',{exact:true}).count(),0);
  await trigger.click();await panel.getByLabel('Paste AI suggestion JSON').fill(raw);await validate.click();await panel.getByText('2 suggestions validated. No changes applied.',{exact:true}).waitFor();
  await panel.getByRole('button',{name:'Close',exact:true}).click();await frame.getByText('Masala dosa',{exact:true}).click();await page.locator('input[name=name]:visible').first().fill('Updated local dosa');await frame.getByText('Updated local dosa',{exact:true}).waitFor();await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await trigger.click();await panel.getByLabel('Paste AI suggestion JSON').fill(raw);await validate.click();await panel.getByRole('alert').filter({hasText:'Stale project revision'}).waitFor();await panel.getByRole('button',{name:'Close',exact:true}).click();
  await page.reload();await page.getByRole('button',{name:/Copperleaf.*Local draft/}).click();await trigger.click();await panel.getByLabel('Paste AI suggestion JSON').fill(raw);await validate.click();await panel.getByRole('alert').filter({hasText:'Unknown context'}).waitFor();
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await browser.close();}
});

test('AI review compares actual values, requires every decision, applies selected changes in one transaction and supports undo redo and persistence',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});page.setDefaultTimeout(15000);
  const requests:string[]=[],errors:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(file).href);await page.getByRole('button',{name:'Open sample project'}).click();
  const frame=page.frameLocator('iframe');await frame.getByText('Masala dosa',{exact:true}).click();await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await page.getByRole('button',{name:'AI context',exact:true}).click();const panel=page.getByRole('dialog',{name:'AI context workspace'});
  await panel.getByRole('button',{name:'JSON',exact:true}).click();const ctx=JSON.parse(await panel.getByLabel('Exact context payload').inputValue()),node=ctx.selectedComponent;
  await panel.getByLabel('I reviewed this exact context and approve sharing it manually.').check();const d=page.waitForEvent('download');await panel.getByRole('button',{name:'Download context'}).click();await d;
  const raw=JSON.stringify({schema:'mwb-ai-suggestions',version:1,contextId:ctx.contextId,baseRevision:ctx.baseRevision,changes:[{op:'setText',node,field:'name',value:'Reviewed dosa'},{op:'setText',node,field:'description',value:'Rejected description'},{op:'setStyle',node,field:'padding',value:24}]});
  const paste=panel.getByLabel('Paste AI suggestion JSON'),validate=panel.getByRole('button',{name:'Validate suggestions'});
  await paste.fill(raw);await validate.click();await panel.getByText('3 suggestions validated. No changes applied.',{exact:true}).waitFor();
  assert.equal(await panel.locator('.ai-diff-before').first().textContent(),'Masala dosa');assert.equal(await panel.locator('.ai-diff-after').first().textContent(),'Reviewed dosa');
  await panel.getByRole('button',{name:'Approve all changed'}).click();assert.ok(await panel.getByRole('button',{name:'Apply 3 approved changes'}).isEnabled());
  await panel.getByRole('button',{name:'Reject all'}).click();assert.ok(await panel.getByRole('button',{name:'Apply 0 approved changes'}).isDisabled());
  await validate.click();await panel.getByRole('group',{name:'Review change 1'}).getByRole('button',{name:'✓ Approve'}).click();assert.ok(await panel.getByRole('button',{name:'Apply 1 approved change'}).isDisabled());
  await panel.getByRole('group',{name:'Review change 2'}).getByRole('button',{name:'× Reject'}).click();
  await panel.getByRole('group',{name:'Review change 3'}).getByRole('button',{name:'✓ Approve'}).click();
  assert.equal(await frame.getByText('Reviewed dosa',{exact:true}).count(),0);
  await panel.getByRole('button',{name:'Apply 2 approved changes'}).click();await panel.getByText(/2 approved changes applied as one edit/).waitFor();
  await panel.getByRole('button',{name:'Close',exact:true}).click();await frame.getByText('Reviewed dosa',{exact:true}).waitFor();assert.equal(await frame.getByText('Rejected description',{exact:true}).count(),0);
  await page.getByText('Draft saved locally',{exact:true}).waitFor();
  const undo=page.locator('.editor-history').getByRole('button',{name:'↶ Undo'}),redo=page.locator('.editor-history').getByRole('button',{name:'↷ Redo'});
  await undo.click();await frame.getByText('Masala dosa',{exact:true}).waitFor();assert.equal(await frame.getByText('Reviewed dosa',{exact:true}).count(),0);assert.ok(await undo.isDisabled());
  await redo.click();await frame.getByText('Reviewed dosa',{exact:true}).waitFor();await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await page.getByRole('button',{name:'AI context',exact:true}).click();await paste.fill(raw);await validate.click();await panel.getByRole('alert').filter({hasText:'Stale project revision'}).waitFor();await panel.getByRole('button',{name:'Close',exact:true}).click();
  await page.reload();await page.getByRole('button',{name:/Copperleaf.*Local draft/}).click();await page.frameLocator('iframe').getByText('Reviewed dosa',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');await out.getByText('Reviewed dosa',{exact:true}).waitFor();assert.equal(await out.getByText('Rejected description',{exact:true}).count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await browser.close();}
});

test('optional local AI requires top-level loopback and separate exact consent; valid simulated response stages without editing, invalid or cancelled responses fail closed',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html'),html=await readFile(file,'utf8');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});page.setDefaultTimeout(15000);
  const errors:string[]=[],unexpected:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  const address='http://127.0.0.1:5173/',endpoint='http://127.0.0.1:11434/api/chat';
  page.on('request',r=>{if(/^https?:/.test(r.url())&&r.url()!==address&&r.url()!==endpoint)unexpected.push(r.url());});
  await page.route(address,r=>r.fulfill({contentType:'text/html',body:html}));
  let calls=0,mode:'valid'|'invalid'|'delay'='valid',actual='';
  await page.route(endpoint,async r=>{
   const headers={'access-control-allow-origin':'http://127.0.0.1:5173','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};
   if(r.request().method()==='OPTIONS'){await r.fulfill({status:204,headers});return;}
   calls++;actual=r.request().postData()??'';const body=JSON.parse(actual),ctx=JSON.parse(body.messages[0].content);
   const patch={schema:'mwb-ai-suggestions',version:1,contextId:ctx.contextId,baseRevision:ctx.baseRevision,changes:[{op:'setText',node:mode==='invalid'?'page-1/node-999':ctx.selectedComponent,field:'name',value:'Local proposal'}]};
   if(mode==='delay')await new Promise(ok=>setTimeout(ok,1500));
   try{await r.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({done:true,message:{role:'assistant',content:JSON.stringify(patch)}})});}catch{/* Cancelled request. */}
  });
  await page.goto(pathToFileURL(file).href);await page.getByRole('button',{name:'Open sample project'}).click();await page.getByRole('button',{name:'AI context',exact:true}).click();
  const local=page.getByRole('region',{name:'Optional local AI adapter'});await local.getByText(/Live connection is disabled/).waitFor();assert.ok(await local.getByRole('button',{name:'Request local suggestions'}).isDisabled());assert.equal(calls,0);
  await page.goto(address);await page.getByRole('button',{name:'Open sample project'}).click();const frame=page.frameLocator('iframe');await frame.getByText('Masala dosa',{exact:true}).click();await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await page.getByRole('button',{name:'AI context',exact:true}).click();const panel=page.getByRole('dialog',{name:'AI context workspace'});await panel.getByRole('button',{name:'JSON',exact:true}).click();
  const model=local.getByLabel('Installed local model'),attest=local.getByLabel(/I configured my local Ollama server/),approval=local.getByLabel(/I reviewed this exact request/),request=local.getByRole('button',{name:'Request local suggestions'});
  await model.fill('llama3.2:3b');assert.ok(await request.isDisabled());await attest.check();assert.ok(await request.isDisabled());await approval.check();assert.ok(await request.isEnabled());
  const first=await local.getByLabel('Exact local AI request').inputValue();assert.doesNotMatch(first,/Masala dosa|Copperleaf/);
  await model.fill('qwen2.5:3b');assert.ok(await request.isDisabled());assert.equal(calls,0);await attest.check();await approval.check();
  const exact=await local.getByLabel('Exact local AI request').inputValue();await request.click();await local.getByText(/Local suggestions received and checked/).waitFor();assert.equal(calls,1);assert.equal(actual,exact);assert.ok(await request.isDisabled());
  const paste=panel.getByLabel('Paste AI suggestion JSON');assert.match(await paste.inputValue(),/Local proposal/);assert.equal(await frame.getByText('Local proposal',{exact:true}).count(),0);
  await panel.getByRole('button',{name:'Validate suggestions'}).click();await panel.getByText('1 suggestion validated. No changes applied.',{exact:true}).waitFor();
  mode='invalid';await approval.check();await request.click();await local.getByRole('alert').filter({hasText:'outside the approved context'}).waitFor();assert.equal(calls,2);
  mode='delay';await approval.check();await request.click();await local.getByText(/Waiting for local model/).waitFor();await local.getByRole('button',{name:'Cancel request'}).click();await local.getByRole('alert').filter({hasText:'cancelled or timed out'}).waitFor();
  await panel.getByRole('button',{name:'Close',exact:true}).click();await frame.getByText('Masala dosa',{exact:true}).waitFor();assert.equal(await frame.getByText('Local proposal',{exact:true}).count(),0);assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('M4 final recovery: real loopback HTTP fixture, fresh-consent retry, AI commit storage failure and backup recovery, session reset revokes and cancels',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));const html=await readFile(resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html'),'utf8');
 const studio=createServer((_req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);});
 await new Promise<void>((ok,fail)=>{studio.once('error',fail);studio.listen(0,'127.0.0.1',ok);});
 const origin='http://127.0.0.1:'+(studio.address() as AddressInfo).port,base=origin+'/',endpoint='http://127.0.0.1:11434/api/chat';
 let mode:'failure'|'valid'|'stall'='failure',calls=0,actual='',stalled=false,closed=false;const sent:string[]=[];
 const localServer=createServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Allow-Private-Network','true');
  if(req.method==='OPTIONS'){res.writeHead(204).end();return;}
  if(req.method!=='POST'||req.url!=='/api/chat'||req.headers.origin!==origin){res.writeHead(403).end();return;}
  const chunks:Buffer[]=[];for await(const chunk of req)chunks.push(Buffer.from(chunk));actual=Buffer.concat(chunks).toString();calls++;sent.push(actual);
  if(mode==='failure'){res.writeHead(503,{'Content-Type':'application/json'}).end('{"error":"simulated unavailable model"}');return;}
  if(mode==='stall'){res.writeHead(200,{'Content-Type':'application/json'});res.write('{"done":');stalled=true;res.on('close',()=>{closed=true;});return;}
  const body=JSON.parse(actual),ctx=JSON.parse(body.messages[0].content);
  const patch={schema:'mwb-ai-suggestions',version:1,contextId:ctx.contextId,baseRevision:ctx.baseRevision,changes:[{op:'setText',node:ctx.selectedComponent,field:'name',value:'Recovered AI dosa',reason:'SESSION_REASON_BROWSER_42'}]};
  res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({done:true,message:{role:'assistant',content:JSON.stringify(patch)}}));
 });
 let browser:Awaited<ReturnType<typeof chromium.launch>>|undefined;
 try{
  await new Promise<void>((ok,fail)=>{localServer.once('error',fail);localServer.listen(11434,'127.0.0.1',ok);});
  browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
  const page=await browser.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});page.setDefaultTimeout(15000);
  const errors:string[]=[],unexpected:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base)&&r.url()!==endpoint)unexpected.push(r.url());});
  await page.goto(base);await page.getByRole('button',{name:'Open sample project'}).click();const frame=page.frameLocator('iframe');
  await frame.getByText('Masala dosa',{exact:true}).click();await page.getByText('Draft saved locally',{exact:true}).waitFor();
  const trigger=page.getByRole('button',{name:'AI context',exact:true});await trigger.click();const panel=page.getByRole('dialog',{name:'AI context workspace'});
  const local=panel.getByRole('region',{name:'Optional local AI adapter'}),model=local.getByLabel('Installed local model'),attest=local.getByLabel(/I configured my local Ollama server/),approval=local.getByLabel(/I reviewed this exact request/),request=local.getByRole('button',{name:'Request local suggestions'}),paste=panel.getByLabel('Paste AI suggestion JSON'),validate=panel.getByRole('button',{name:'Validate suggestions'});
  await panel.getByRole('button',{name:'JSON',exact:true}).click();await model.fill('llama3.2:3b');await attest.check();await approval.check();
  const exact=await local.getByLabel('Exact local AI request').inputValue();await request.click();await local.getByRole('alert').filter({hasText:'HTTP 503'}).waitFor();
  assert.equal(calls,1);assert.equal(actual,exact);assert.equal(await paste.inputValue(),'');assert.ok(await request.isDisabled());assert.equal(await frame.getByText('Recovered AI dosa',{exact:true}).count(),0);
  mode='valid';await approval.check();await request.click();await local.getByText(/Local suggestions received and checked/).waitFor();
  const raw=await paste.inputValue();assert.match(raw,/Recovered AI dosa/);assert.equal(calls,2);assert.equal(actual,exact);assert.equal(await frame.getByText('Recovered AI dosa',{exact:true}).count(),0);
  await validate.click();await panel.getByText('1 suggestion validated. No changes applied.',{exact:true}).waitFor();await panel.getByRole('button',{name:'Approve all changed'}).click();
  await page.evaluate(()=>{const original=IDBObjectStore.prototype.put;Object.defineProperty(window,'restorePut',{value:()=>{IDBObjectStore.prototype.put=original;},configurable:true});IDBObjectStore.prototype.put=function(){throw new DOMException('simulated quota','QuotaExceededError');};});
  await panel.getByRole('button',{name:'Apply 1 approved change'}).click();await panel.getByText(/1 approved change applied as one edit/).waitFor();
  await panel.getByRole('button',{name:'Close',exact:true}).click();await frame.getByText('Recovered AI dosa',{exact:true}).waitFor();await page.getByRole('alert').filter({hasText:'Browser storage is full'}).waitFor();
  await frame.getByText('Recovered AI dosa',{exact:true}).click();await trigger.click();assert.ok(await panel.getByRole('button',{name:'Download context'}).isDisabled());await paste.fill(raw);assert.ok(await validate.isDisabled());await panel.getByRole('button',{name:'Close',exact:true}).click();
  const [failedBackup]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download backup',exact:true}).click()]);const backup=await readFile((await failedBackup.path())!,'utf8');
  assert.match(backup,/Recovered AI dosa/);assert.doesNotMatch(backup,/SESSION_REASON_BROWSER_42|mwb-ai-suggestions|llama3\.2:3b|127\.0\.0\.1:11434/);
  await page.evaluate(()=>{(window as unknown as {restorePut:()=>void}).restorePut();});await page.getByRole('button',{name:'Retry save',exact:true}).click();await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await trigger.click();await panel.getByRole('button',{name:'JSON',exact:true}).click();
  const ctx=JSON.parse(await panel.getByLabel('Exact context payload').inputValue());const fresh=JSON.stringify({schema:'mwb-ai-suggestions',version:1,contextId:ctx.contextId,baseRevision:ctx.baseRevision,changes:[{op:'setText',node:ctx.selectedComponent,field:'name',value:'Must not appear'}]});
  await panel.getByLabel('I reviewed this exact context and approve sharing it manually.').check();const d=page.waitForEvent('download');await panel.getByRole('button',{name:'Download context'}).click();await d;await paste.fill(fresh);await validate.click();await panel.getByText('1 suggestion validated. No changes applied.',{exact:true}).waitFor();
  mode='stall';await model.fill('llama3.2:3b');await attest.check();await approval.check();await request.click();await local.getByText(/Waiting for local model/).waitFor();
  for(let i=0;i<50&&!stalled;i++)await new Promise(ok=>setTimeout(ok,50));assert.ok(stalled);
  await panel.getByRole('button',{name:'Reset AI session'}).click();await panel.getByText(/AI session reset. Previous context approvals were revoked/).waitFor();assert.equal(await model.inputValue(),'');assert.equal(await paste.inputValue(),'');
  for(let i=0;i<50&&!closed;i++)await new Promise(ok=>setTimeout(ok,50));assert.ok(closed,'reset closed stalled response');
  await paste.fill(fresh);await validate.click();await panel.getByRole('alert').filter({hasText:'Unknown context'}).waitFor();await panel.getByRole('button',{name:'Close',exact:true}).click();
  await page.reload();await page.getByRole('button',{name:/Copperleaf.*Local draft/}).click();await frame.getByText('Recovered AI dosa',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();const out=page.frameLocator('iframe[title="Generated website preview"]');await out.getByText('Recovered AI dosa',{exact:true}).waitFor();assert.equal(await out.getByText('Must not appear',{exact:true}).count(),0);
  assert.equal(calls,3);for(const body of sent)assert.doesNotMatch(body,/Recovered AI dosa|Masala dosa|Copperleaf|SESSION_REASON_BROWSER_42/);assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
 }finally{await browser?.close();localServer.closeAllConnections();studio.closeAllConnections();await Promise.all([new Promise<void>(ok=>localServer.close(()=>ok())),new Promise<void>(ok=>studio.close(()=>ok()))]);}
});

test('catalogue admin adds a bakery subtype, opens its starter and preserves revision history',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(12000);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(file).href);
  const admin=page.getByRole('button',{name:/Catalogue admin/});await admin.waitFor();assert.equal(await admin.getAttribute('data-release-new'),['0.3.0','0.3.1','0.3.2','0.3.3','0.3.4'].includes(version)?version:null);await admin.click();
  await page.getByLabel('Subtype name').fill('Bakery');
  await page.getByLabel('Starter preset name').fill('Bakery storefront');
  await page.getByLabel('Menu & prices',{exact:true}).check();
  await page.getByLabel('Shopping basket',{exact:true}).check();
  await page.getByRole('button',{name:'Add catalogue subtype'}).click();
  await page.getByText('Catalogue revision saved on this device.').waitFor();
  await publishCatalogueVersion(page,1);
  await page.getByRole('button',{name:/Website catalogue/}).click();
  await page.getByRole('button',{name:'Use Bakery starter'}).click();
  await page.getByPlaceholder('e.g. Copperleaf Café').fill('Test Bakery');
  await page.getByRole('button',{name:/Create & open editor/}).click();
  await page.frameLocator('iframe').getByText('Masala dosa',{exact:true}).waitFor();
  await page.getByRole('button',{name:'← Projects'}).click();
  await admin.click();
  await page.getByRole('button',{name:'Revise Bakery'}).click();
  await page.getByLabel('Menu & prices',{exact:true}).uncheck();
  await page.getByRole('button',{name:'Save next revision'}).click();
  await page.reload();await admin.click();
  await page.getByText('Bakery storefront · v2',{exact:true}).waitFor();
  await page.getByText('Revision history',{exact:true}).click();
  await page.getByText('v1 · Bakery',{exact:true}).waitFor();
  await page.getByRole('button',{name:/Overview/}).click();
  await page.locator('.project-card').filter({hasText:'Test Bakery'}).click();
  await page.frameLocator('iframe').getByText('Masala dosa',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();
  const out=page.frameLocator('iframe[title="Generated website preview"]');await out.getByText('Masala dosa',{exact:true}).waitFor();
  assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('reviewed plugin registration validates manifest then creates a themed catalogue starter',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(12000);
  const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.goto(pathToFileURL(file).href);
  const admin=page.getByRole('button',{name:/Catalogue admin/});await admin.click();
  const registry=page.locator('.plugin-registry').filter({hasText:'Plugin & capability registry'});assert.equal(await registry.getAttribute('data-release-new'),version==='0.3.1'?version:null);
  await registry.getByText('Plugin & capability registry',{exact:true}).click();
  await registry.getByRole('button',{name:'Load example manifest'}).click();
  const input=registry.getByLabel('Plugin manifest JSON');const example=await input.inputValue();
  await input.fill(JSON.stringify({...JSON.parse(example),permissions:[]}));
  await registry.getByRole('button',{name:'Validate manifest'}).click();await registry.getByRole('alert').filter({hasText:'Permissions must exactly match'}).waitFor();
  await input.fill(example);await registry.getByRole('button',{name:'Validate manifest'}).click();
  const register=registry.getByRole('button',{name:'Register reviewed manifest'});assert.equal(await register.isEnabled(),false);
  await registry.getByLabel('Approve this exact manifest').check();await register.click();
  await registry.getByText('Manifest reviewed and registered locally.').waitFor();
  await page.reload();await admin.click();await registry.getByText('Plugin & capability registry',{exact:true}).click();
  await registry.getByRole('button',{name:'Use Bakery starter configuration'}).click();
  await page.getByLabel('Subtype name').fill('Plugin Bakery');await page.getByLabel('Starter preset name').fill('Plugin preset');
  await page.getByText('Registered theme: Cozy / Warm / Snug Simple',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Add catalogue subtype'}).click();
  await publishCatalogueVersion(page,1);
  await page.getByRole('button',{name:/Website catalogue/}).click();await page.getByRole('button',{name:'Use Plugin Bakery starter'}).click();
  // Cozy is not in the initial six choices; reveal it and verify the applied theme.
  await page.getByRole('button',{name:'Show all 29 aesthetics'}).click();
  assert.equal(await page.getByRole('button',{name:'Cozy / Warm / Snug Simple',exact:true}).getAttribute('aria-pressed'),'true');
  await page.getByPlaceholder('e.g. Copperleaf Café').fill('Plugin Bakery Test');
  await page.getByRole('button',{name:/Create & open editor/}).click();
  await page.frameLocator('iframe').getByText('Masala dosa',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();
  const out=page.frameLocator('iframe[title="Generated website preview"]');await out.getByText('Masala dosa',{exact:true}).waitFor();
  assert.equal(await out.locator('[data-release-new]').count(),0);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await browser.close();}
});

async function publishCatalogueVersion(page:import('playwright').Page,version:number){
 await page.getByRole('button',{name:'Preview v'+version,exact:true}).click();
 await page.getByRole('button',{name:'Test v'+version,exact:true}).click();
 await page.getByRole('button',{name:'Approve v'+version,exact:true}).click();
 await page.getByRole('button',{name:'Publish v'+version,exact:true}).click();
 await page.getByRole('button',{name:'Confirm publish v'+version,exact:true}).click();
}
test('catalogue lifecycle publishes only approved version, retires, rolls back and keeps project pins',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(12000);
  const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.goto(pathToFileURL(file).href);
  const admin=page.getByRole('button',{name:/Catalogue admin/});await admin.click();
  await page.getByLabel('Subtype name').fill('Lifecycle Bakery');await page.getByLabel('Starter preset name').fill('Versioned bakery');await page.getByLabel('Menu & prices',{exact:true}).check();
  await page.getByRole('button',{name:'Add catalogue subtype'}).click();
  const release=page.getByLabel('Release v1 Lifecycle Bakery',{exact:true});assert.equal(await release.getAttribute('data-release-new'),['0.3.2','0.3.3'].includes(version)?version:null);
  assert.equal(await release.getByRole('button',{name:'Test v1'}).isEnabled(),false);
  await page.getByRole('button',{name:/Website catalogue/}).click();assert.equal(await page.getByRole('button',{name:'Use Lifecycle Bakery starter'}).count(),0);
  await admin.click();await publishCatalogueVersion(page,1);
  await page.getByRole('button',{name:/Website catalogue/}).click();await page.getByRole('button',{name:'Use Lifecycle Bakery starter'}).click();
  await page.getByPlaceholder('e.g. Copperleaf Café').fill('Pinned Bakery');await page.getByRole('button',{name:/Create & open editor/}).click();await page.frameLocator('iframe').getByText('Masala dosa',{exact:true}).waitFor();
  await page.getByRole('button',{name:'← Projects'}).click();await admin.click();await page.getByRole('button',{name:'Revise Lifecycle Bakery'}).click();await page.getByLabel('Menu & prices',{exact:true}).uncheck();await page.getByRole('button',{name:'Save next revision'}).click();await publishCatalogueVersion(page,2);
  await page.getByRole('button',{name:'Retire v2',exact:true}).click();await page.getByRole('button',{name:'Confirm retire v2',exact:true}).click();
  await page.getByRole('button',{name:/Website catalogue/}).click();assert.equal(await page.getByRole('button',{name:'Use Lifecycle Bakery starter'}).count(),0);
  await admin.click();await page.getByText('Revision history',{exact:true}).click();
  await page.getByRole('button',{name:'Rollback to v1',exact:true}).click();await page.getByRole('button',{name:'Confirm rollback v1',exact:true}).click();
  await page.reload();await page.getByRole('button',{name:/Website catalogue/}).click();await page.getByRole('button',{name:'Use Lifecycle Bakery starter'}).waitFor();
  await page.getByRole('button',{name:/Overview/}).click();const tile=page.locator('.project-card').filter({hasText:'Pinned Bakery'});await tile.getByText('Catalogue revision v1',{exact:true}).waitFor();await tile.click();await page.frameLocator('iframe').getByText('Masala dosa',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await browser.close();}
});

test('catalogue impact, independent migration, emergency disable and draft reference guard',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(12000);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(file).href);
  const admin=page.getByRole('button',{name:/Catalogue admin/});await admin.click();
  await page.getByLabel('Subtype name').fill('Impact Bakery');await page.getByLabel('Starter preset name').fill('Impact starter');await page.getByLabel('Menu & prices',{exact:true}).check();await page.getByRole('button',{name:'Add catalogue subtype'}).click();await publishCatalogueVersion(page,1);
  await page.getByRole('button',{name:/Website catalogue/}).click();await page.getByRole('button',{name:'Use Impact Bakery starter'}).click();await page.getByPlaceholder('e.g. Copperleaf Café').fill('Impact Source');await page.getByRole('button',{name:/Create & open editor/}).click();await page.frameLocator('iframe').getByText('Masala dosa',{exact:true}).waitFor();
  await page.getByRole('button',{name:/Version history/}).click();const history=page.getByRole('dialog',{name:'Version history'});await history.getByLabel('Snapshot name').fill('Pinned origin');await history.getByRole('button',{name:'Save snapshot'}).click();await history.getByText('Snapshot saved locally.').waitFor();await history.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('button',{name:'← Projects'}).click();await admin.click();await page.getByRole('button',{name:'Revise Impact Bakery'}).click();await page.getByLabel('Shopping basket',{exact:true}).check();await page.getByRole('button',{name:'Save next revision'}).click();await publishCatalogueVersion(page,2);
  const panel=page.locator('details.plugin-registry').filter({hasText:'Catalogue impact & migration'});assert.equal(await panel.getAttribute('data-release-new'),version==='0.3.3'?version:null);await panel.getByText('Catalogue impact & migration',{exact:true}).click();
  await panel.getByLabel('Analyse revision').selectOption({label:'Impact Bakery · v1 · superseded'});await panel.getByRole('button',{name:'Generate impact report'}).click();await panel.getByText('1 pinned project(s) · 1 snapshot(s)',{exact:true}).waitFor();
  await panel.getByText(/Removal blocked: Only never-published/).waitFor();await panel.getByLabel('Project to migrate').selectOption({label:'Impact Source'});await panel.getByLabel('Apply target ordering features').check();await panel.getByRole('button',{name:'Review migration'}).click();await panel.getByRole('button',{name:'Create migrated copy'}).click();await panel.getByText('Migrated copy created. Original project is unchanged.').waitFor();
  await page.getByRole('button',{name:'Revise Impact Bakery'}).click();await page.getByRole('button',{name:'Save next revision'}).click();await panel.getByLabel('Analyse revision').selectOption({label:'Impact Bakery · v3 · draft'});await panel.getByRole('button',{name:'Generate impact report'}).click();await panel.getByRole('button',{name:'Remove unused draft'}).click();await panel.getByRole('button',{name:'Confirm draft removal'}).click();await panel.getByText('Unused draft removed.').waitFor();
  await page.getByRole('button',{name:'Emergency disable v2',exact:true}).click();await page.getByRole('button',{name:'Confirm emergency-disable v2',exact:true}).click();
  await page.getByRole('button',{name:/Website catalogue/}).click();assert.equal(await page.getByRole('button',{name:'Use Impact Bakery starter'}).count(),0);
  await page.getByRole('button',{name:/Overview/}).click();
  const original=page.locator('.project-card').filter({hasText:'Impact Source'}).filter({hasText:'Catalogue revision v1'});await original.waitFor();
  const migrated=page.locator('.project-card').filter({hasText:'Impact Source · migrated v2'});await migrated.getByText('Catalogue revision v2',{exact:true}).waitFor();
  await migrated.click();await page.frameLocator('iframe').getByText('Masala dosa',{exact:true}).waitFor();await page.getByRole('button',{name:'Review & export'}).click();await page.frameLocator('iframe[title="Generated website preview"]').getByRole('heading',{name:'Your basket'}).waitFor();
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('administration audit persists successful actions, filters and exports without private content',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(12000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(file).href);const admin=page.getByRole('button',{name:/Catalogue admin/});await admin.click();
  const audit=page.locator('.admin-audit');assert.equal(await audit.getAttribute('data-release-new'),version==='0.3.4'?version:null);
  await page.getByLabel('Subtype name').fill('Private Bakery Name');await page.getByLabel('Starter preset name').fill('Private preset');await page.getByRole('button',{name:'Add catalogue subtype'}).click();
  await publishCatalogueVersion(page,1);await page.getByRole('button',{name:'Emergency disable v1',exact:true}).click();await page.getByRole('button',{name:'Confirm emergency-disable v1',exact:true}).click();
  await page.getByRole('button',{name:'Recover disabled v1',exact:true}).click();await page.getByRole('button',{name:'Confirm recover v1',exact:true}).click();
  await page.getByRole('button',{name:'Rollback to v1',exact:true}).click();await page.getByRole('button',{name:'Confirm rollback v1',exact:true}).click();
  await page.reload();await admin.click();await audit.getByText('Administration audit trail',{exact:true}).click();
  await audit.getByText('7 of 7 recorded events',{exact:true}).waitFor();await audit.getByLabel('Filter audit action').selectOption('rollback');await audit.getByText('1 of 7 recorded events',{exact:true}).waitFor();
  const downloadPromise=page.waitForEvent('download');await audit.getByRole('button',{name:'Export audit JSON'}).click();const exported=await downloadPromise;
  const data=JSON.parse(await readFile((await exported.path())!,'utf8'));assert.equal(data.events.length,7);assert.equal(data.events[6].action,'rollback');assert.doesNotMatch(JSON.stringify(data),/Private Bakery Name|Private preset/);
  await page.evaluate(()=>localStorage.setItem('mwb-admin-audit-v1','broken'));await audit.getByRole('button',{name:'Refresh audit'}).click();await audit.getByRole('alert').waitFor();
  await page.getByRole('button',{name:'Revise Private Bakery Name'}).click();await page.getByRole('button',{name:'Save next revision'}).click();await page.getByText(/Change saved, but the local audit record could not be written/).waitFor();assert.equal(await page.evaluate(()=>localStorage.getItem('mwb-admin-audit-v1')),'broken');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Reference Lab analyzes HTML and prose offline without executing source or changing projects',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
  const requests:string[]=[],errors:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(file).href);await page.getByText('No projects yet',{exact:true}).waitFor();
  await page.getByRole('button',{name:/Reference Lab/}).click();
  await page.getByRole('heading',{name:'Reference Lab'}).waitFor();
  if(version==='0.4.0'||version==='0.4.1')assert.equal(await page.getByRole('button',{name:/Reference Lab/}).getAttribute('data-release-new'),version);
  const source='<script>window.__referenceExecuted=true;fetch("https://reference.invalid")</script>\n<header>Brand</header>\n<main class="hero"><h1>Reference title</h1><img src="https://reference.invalid/x" onerror="window.__referenceExecuted=true"></main>';
  await page.getByLabel('Choose reference file').setInputFiles({name:'synthetic.html',mimeType:'text/html',buffer:Buffer.from(source)});
  await page.waitForFunction(()=>document.querySelector<HTMLInputElement>('input[aria-label="Reference source name"]')?.value==='synthetic.html');
  await page.getByRole('button',{name:'Analyze reference'}).click();
  await page.locator('.reference-observation').filter({hasText:'Reference title'}).waitFor();
  await page.getByText('Line 3',{exact:true}).first().waitFor();
  assert.equal(await page.evaluate(()=>Object.hasOwn(window,'__referenceExecuted')),false);
  assert.equal(await page.locator('.reference-observations img, .reference-observations script').count(),0);
  const downloadPromise=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download report JSON'}).click();
  assert.equal((await downloadPromise).suggestedFilename(),'mwb-reference-report.json');
  await page.getByRole('button',{name:'Clear source & report'}).click();
  await page.getByText('No reference analyzed',{exact:true}).waitFor();
  assert.equal(await page.getByLabel('Reference source',{exact:true}).inputValue(),'');
  await page.getByLabel('Reference type').selectOption('prose');
  await page.getByLabel('Reference source',{exact:true}).fill('Hero\n- pricing\nContact');
  await page.getByRole('button',{name:'Analyze reference'}).click();
  assert.equal(await page.getByText('Inferred',{exact:true}).count(),3);
  for(const width of [320,390,768,1440]){
   await page.setViewportSize({width,height:850});
   assert.ok(await page.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth),'Reference Lab width '+width);
  }
  await page.getByRole('button',{name:/Overview/}).click();
  await page.getByText('No projects yet',{exact:true}).waitFor();
  await page.getByRole('button',{name:/Reference Lab/}).click();
  await page.getByText('No reference analyzed',{exact:true}).waitFor();
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('URL Reference Lab shows offline evidence and explicitly approved live loopback report with synthetic upstream',async()=>{
 const {createReferenceWorker,newReferenceWorkerToken,inspectPublicURL}=await import('../packages/reference/urlWorker.ts');
 const {referenceWorkerPort}=await import('../packages/reference/url.ts');
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const built=await readFile(file);
 const token=newReferenceWorkerToken();let upstream=0;
 const worker=createReferenceWorker(token,async(url,signal)=>inspectPublicURL(url,signal,{resolve:async()=>['8.8.8.8'],get:async()=>{upstream++;return {status:200,contentType:'text/html',body:new TextEncoder().encode('<header><nav>Fixture navigation</nav></header>\n<main><h1>Public fixture heading</h1><script>fetch("https://blocked.invalid")</script></main>')};}}));
 const studio=createServer((_req,res)=>{res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});res.end(built);});
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  await new Promise<void>((ok,fail)=>{worker.once('error',fail);worker.listen(referenceWorkerPort,'127.0.0.1',ok);});
  await new Promise<void>((ok,fail)=>{studio.once('error',fail);studio.listen(5173,'127.0.0.1',ok);});
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(12000);
  const requests:string[]=[],errors:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(file).href);
  await page.getByRole('button',{name:/Reference Lab/}).click();
  await page.getByLabel('Reference type').selectOption('url');
  assert.equal(await page.getByRole('button',{name:'Analyze public URL'}).isDisabled(),true);
  await page.getByRole('button',{name:'Try offline URL example'}).click();
  await page.getByText('Synthetic offline example — no request',{exact:true}).waitFor();
  assert.equal(requests.length,0);
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:850});assert.ok(await page.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth),'URL reference width '+width);}
  await page.getByRole('button',{name:'Clear URL & report'}).click();await page.getByText('No reference analyzed',{exact:true}).waitFor();
  await page.goto('http://127.0.0.1:5173/');
  await page.getByRole('button',{name:/Reference Lab/}).click();await page.getByLabel('Reference type').selectOption('url');
  await page.getByLabel('Public HTTPS URL').fill('https://127.0.0.1/');
  await page.getByText(/Private, local and IP-literal destinations/).waitFor();
  await page.getByLabel('Public HTTPS URL').fill('https://example.com/');
  await page.getByLabel('Local worker session token').fill(token);
  assert.equal(await page.getByRole('button',{name:'Analyze public URL'}).isDisabled(),true);
  assert.equal(upstream,0);
  await page.getByLabel(/I have permission to inspect/).check();
  await page.getByRole('button',{name:'Analyze public URL'}).click();
  await page.getByText('Captured public HTML',{exact:true}).waitFor();
  await page.locator('.reference-observation').filter({hasText:'Public fixture heading'}).waitFor();
  assert.equal(upstream,1);assert.equal(await page.getByLabel(/I have permission to inspect/).isChecked(),false);
  assert.ok(requests.every(url=>url.startsWith('http://127.0.0.1:5173/')||url.startsWith('http://127.0.0.1:'+referenceWorkerPort+'/v1/reference')));
  assert.deepEqual(errors,[]);
  await page.getByRole('button',{name:'Clear URL & report'}).click();assert.equal(await page.getByLabel('Local worker session token').inputValue(),'');
  await page.getByText('No reference analyzed',{exact:true}).waitFor();
 }finally{await browser.close();await new Promise<void>(r=>studio.close(()=>r()));await new Promise<void>(r=>worker.close(()=>r()));}
});

test('Video Reference Lab samples a real local silent recording, reviews timestamps and clears evidence offline',async()=>{
 const {syntheticVideo}=await import('./fixtures/video-fixture.ts');
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});page.setDefaultTimeout(15000);
  const requests:string[]=[],errors:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(file).href);await page.getByRole('button',{name:/Reference Lab/}).click();
  await page.getByLabel('Reference type').selectOption('video');
  await page.getByRole('button',{name:'Try offline video example'}).click();
  await page.getByText(/Synthetic offline example — no video file/).waitFor();
  await page.getByRole('button',{name:'Review frame 00:00.000'}).click();
  await page.getByLabel('Visible video section').selectOption('header');await page.getByLabel('Video evidence confidence').selectOption('observed');
  await page.getByRole('button',{name:'Save frame review'}).click();await page.getByRole('alert').filter({hasText:'describe what is actually visible'}).waitFor();
  await page.getByLabel('Video evidence note').fill('Header contains navigation links.');await page.getByRole('button',{name:'Save frame review'}).click();
  await page.getByText(/Saved review: Header \/ navigation · User-observed/).waitFor();
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:850});assert.ok(await page.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth),'Video reference width '+width);}
  await page.getByRole('button',{name:'Clear video & report'}).click();await page.getByText('No reference analyzed',{exact:true}).waitFor();
  await page.getByLabel('Choose video recording').setInputFiles({name:'invalid.webm',mimeType:'video/webm',buffer:Buffer.from('not a video file')});await page.getByText(/file signature does not match/).waitFor();
  await page.getByLabel('Choose video recording').setInputFiles({name:'synthetic.webm',mimeType:'video/webm',buffer:syntheticVideo});
  await page.getByRole('button',{name:'Analyze video frames'}).click();await page.getByText('Timestamped frames ready for review.',{exact:true}).waitFor();
  assert.equal(await page.locator('.reference-frame').count(),2);
  await page.getByText(/2 timestamped frames · 0 reviewed · 1 detected pixel changes/).waitFor();
  await page.getByLabel('Manual video timestamp').fill('0.5');await page.getByRole('button',{name:'Capture timestamp'}).click();await page.getByText('Manual timestamp captured.',{exact:true}).waitFor();
  assert.equal(await page.locator('.reference-frame').count(),3);
  await page.getByRole('button',{name:'Review frame 00:00.500'}).click();await page.getByLabel('Video evidence note').fill('Unknown intermediate state');await page.getByRole('button',{name:'Save frame review'}).click();await page.getByText(/Saved review: Unknown \/ other · Uncertain/).waitFor();
  const downloaded=page.waitForEvent('download');await page.getByRole('button',{name:'Download video report JSON'}).click();const d=await downloaded;assert.equal(d.suggestedFilename(),'mwb-video-reference-report.json');
  const reportText=await readFile((await d.path())!,'utf8');assert.doesNotMatch(reportText,/data:image|base64|blob:/);const json=JSON.parse(reportText);assert.equal(json.frames.length,3);assert.equal(json.source.intake,'file');
  await page.getByRole('button',{name:'Clear video & report'}).click();await page.getByText('No reference analyzed',{exact:true}).waitFor();assert.equal(await page.locator('.reference-frame').count(),0);
  assert.equal(requests.length,0);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Reference blueprint requires explicit approval, excludes uncertainty and creates a header-only original draft',async()=>{
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});page.setDefaultTimeout(15000);
  const requests:string[]=[],errors:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(file).href);await page.getByRole('button',{name:/Reference Lab/}).click();
  const type=page.getByLabel('Reference type'),panel=page.getByRole('region',{name:'Selective component blueprint'}),submit=panel.getByRole('button',{name:'Create approved new draft'});
  await type.selectOption('prose');await page.getByLabel('Reference source',{exact:true}).fill('Header\nHero\nFAQ');await page.getByRole('button',{name:'Analyze reference'}).click();await panel.getByLabel('Select Header & navigation').waitFor();assert.equal(await submit.isDisabled(),true);
  await type.selectOption('url');await page.getByRole('button',{name:'Try offline URL example'}).click();await panel.getByLabel('Select Header & navigation').waitFor();
  await type.selectOption('video');await page.getByRole('button',{name:'Try offline video example'}).click();await panel.getByText(/No eligible components/).waitFor();
  await page.getByRole('button',{name:'Review frame 00:00.000'}).click();await page.getByLabel('Visible video section').selectOption('header');await page.getByLabel('Video evidence note').fill('Possible header');await page.getByRole('button',{name:'Save frame review'}).click();assert.equal(await panel.getByLabel('Select Header & navigation').count(),0);
  await page.getByLabel('Video evidence confidence').selectOption('observed');await page.getByRole('button',{name:'Save frame review'}).click();await panel.getByLabel('Select Header & navigation').waitFor();
  await type.selectOption('html');await page.getByLabel('Reference source',{exact:true}).fill('<header><nav>PRIVATE_NAV</nav></header><main class="hero"><h1>PRIVATE_HERO</h1></main><footer>PRIVATE_FOOTER</footer>');
  await page.getByRole('button',{name:'Analyze reference'}).click();await panel.getByLabel('Select Header & navigation').waitFor();
  assert.equal(await panel.getByLabel('Select Header & navigation').isChecked(),false);
  await panel.getByLabel('Select Header & navigation').check();await panel.getByLabel('Blueprint brand name').fill('Original Blueprint');
  assert.equal(await submit.isDisabled(),true);await panel.getByLabel('Approve selected blueprint').check();assert.equal(await submit.isDisabled(),false);
  await panel.getByLabel('Blueprint original theme').selectOption('midnight');assert.equal(await submit.isDisabled(),true);
  await panel.getByLabel('Select Hero').check();await panel.getByLabel('Select Hero').uncheck();await panel.getByLabel('Approve selected blueprint').check();
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:850});assert.ok(await page.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth),'Blueprint width '+width);}
  await submit.click();await page.getByRole('button',{name:'Review & export'}).waitFor();await page.getByRole('button',{name:'Review & export'}).click();
  const frame=page.frameLocator('iframe[title="Generated website preview"]');await frame.getByText('Original Blueprint',{exact:true}).waitFor();
  assert.equal(await frame.locator('header').count(),1);assert.equal(await frame.locator('footer').count(),0);assert.equal(await frame.getByText(/PRIVATE_/).count(),0);
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('M6 acceptance creates only approved headers from all four inputs and preserves saved projects after reference deletion',async()=>{
 const {createReferenceWorker,newReferenceWorkerToken,inspectPublicURL}=await import('../packages/reference/urlWorker.ts');
 const {referenceWorkerPort}=await import('../packages/reference/url.ts');
 const {syntheticVideo}=await import('./fixtures/video-fixture.ts');
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const bytes=await readFile(resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html'));
 const token=newReferenceWorkerToken();let upstream=0,slowStarted=false,slowCancelled=false;
 const worker=createReferenceWorker(token,async(url,signal)=>inspectPublicURL(url,signal,{resolve:async()=>['8.8.8.8'],get:async(target,_ip,abort)=>{
  upstream++;if(target.includes('slow-reference')){slowStarted=true;await new Promise<void>((_ok,fail)=>{const timer=setTimeout(()=>fail(Error('Slow fixture timed out')),10000);const cancel=()=>{clearTimeout(timer);slowCancelled=true;fail(Error('Cancelled'));};if(abort.aborted)cancel();else abort.addEventListener('abort',cancel,{once:true});});}
  return {status:200,contentType:'text/html',body:new TextEncoder().encode('<header><nav>M6_PRIVATE_URL</nav></header><main class="hero"><h1>M6_PRIVATE_URL_HEADING</h1><script>window.__m6Executed=true;fetch("https://blocked.invalid")</script></main><footer>Fixture footer</footer>')};
 }}));
 const studio=createServer((_req,res)=>{res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});res.end(bytes);});
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  await new Promise<void>((ok,fail)=>{worker.once('error',fail);worker.listen(referenceWorkerPort,'127.0.0.1',ok);});
  await new Promise<void>((ok,fail)=>{studio.once('error',fail);studio.listen(5173,'127.0.0.1',ok);});
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});page.setDefaultTimeout(15000);
  const requests:string[]=[],errors:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:5173/');
  await page.getByRole('button',{name:'Open sample project'}).click();await page.locator('.topline .status').filter({hasText:'Draft saved locally'}).waitFor();await page.getByRole('button',{name:'← Projects'}).click();
  async function backup(){const p=page.waitForEvent('download');await page.getByRole('button',{name:'Download workspace backup'}).click();return JSON.parse(await readFile((await (await p).path())!,'utf8'));}
  const initial=await backup();assert.equal(initial.projects.length,1);
  await page.getByRole('button',{name:/Reference Lab/}).click();
  const kind=page.getByLabel('Reference type'),panel=page.getByRole('region',{name:'Selective component blueprint'}),clear=page.getByRole('button',{name:'Clear reference session'});
  if(version==='0.4.4')assert.equal(await clear.getAttribute('data-release-new'),version);
  const names=['M6 Original HTML','M6 Original Prose','M6 Original URL','M6 Original Video'];
  async function createHeader(name:string){
   await panel.getByLabel('Select Header & navigation').check();await panel.getByLabel('Blueprint brand name').fill(name);await panel.getByLabel('Approve selected blueprint').check();
   await panel.getByRole('button',{name:'Create approved new draft'}).click();await page.getByRole('button',{name:'Review & export'}).waitFor();
   await page.locator('.topline .status').filter({hasText:'Draft saved locally'}).waitFor();
   await page.getByRole('button',{name:'Review & export'}).click();const frame=page.frameLocator('iframe[title="Generated website preview"]');await frame.getByText(name,{exact:true}).waitFor();
   assert.equal(await frame.locator('header').count(),1);assert.equal(await frame.locator('footer').count(),0);assert.equal(await frame.getByText(/M6_PRIVATE_/).count(),0);
   const downloaded=page.waitForEvent('download');await page.getByRole('button',{name:/Save editable project JSON/}).click();const portable=JSON.parse(await readFile((await (await downloaded).path())!,'utf8'));
   assert.deepEqual(Object.values(portable.nodes).map(n=>(n as {type:string}).type).sort(),['header','logo','navItem']);assert.doesNotMatch(JSON.stringify(portable),/M6_PRIVATE_|sample\.example/);
   await page.getByRole('button',{name:/Back to editor/}).click();await page.getByRole('button',{name:'← Projects'}).click();await page.getByText('No reference analyzed',{exact:true}).waitFor();
   assert.equal(await page.getByLabel('Reference source',{exact:true}).inputValue(),'');
  }
  await page.getByLabel('Choose reference file').setInputFiles({name:'M6_PRIVATE_HTML.html',mimeType:'text/html',buffer:Buffer.from('<header><nav>M6_PRIVATE_NAV</nav></header><main class="hero"><h1>M6_PRIVATE_HEADER</h1><script>window.__m6Executed=true</script></main><footer>Do not copy</footer>')});
  await page.waitForFunction(()=>!(document.querySelector('textarea[aria-label="Reference source"]') as HTMLTextAreaElement).disabled&&!!(document.querySelector('textarea[aria-label="Reference source"]') as HTMLTextAreaElement).value);
  await page.getByRole('button',{name:'Analyze reference'}).click();await createHeader(names[0]!);
  await kind.selectOption('prose');await page.getByLabel('Reference source',{exact:true}).fill('Header M6_PRIVATE_PROSE\nHero\nFooter');await page.getByRole('button',{name:'Analyze reference'}).click();await createHeader(names[1]!);
  async function requestURL(path:string){await kind.selectOption('url');await page.getByLabel('Public HTTPS URL').fill('https://example.com/'+path);await page.getByLabel('Local worker session token').fill(token);await page.getByLabel(/I have permission to inspect/).check();await page.getByRole('button',{name:'Analyze public URL'}).click();}
  await requestURL('M6_PRIVATE_URL');await page.getByText('Captured public HTML',{exact:true}).waitFor();await createHeader(names[2]!);
  await kind.selectOption('video');await page.getByLabel('Choose video recording').setInputFiles({name:'M6_PRIVATE_VIDEO.webm',mimeType:'video/webm',buffer:syntheticVideo});await page.getByRole('button',{name:'Analyze video frames'}).click();await page.getByText('Timestamped frames ready for review.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Review frame 00:00.000'}).click();await page.getByLabel('Visible video section').selectOption('header');await page.getByLabel('Video evidence confidence').selectOption('observed');await page.getByLabel('Video evidence note').fill('Top band visible M6_PRIVATE_NOTE');await page.getByRole('button',{name:'Save frame review'}).click();await createHeader(names[3]!);
  // Clear during a real loopback request; no late response may reappear.
  await new Promise(r=>setTimeout(r,1050));await requestURL('slow-reference');
  for(let i=0;i<100&&!slowStarted;i++)await new Promise(r=>setTimeout(r,25));assert.equal(slowStarted,true);
  await clear.click();await page.getByText('No reference analyzed',{exact:true}).waitFor();assert.equal(await page.getByLabel('Public HTTPS URL').inputValue(),'');assert.equal(await page.getByLabel('Local worker session token').inputValue(),'');
  for(let i=0;i<100&&!slowCancelled;i++)await new Promise(r=>setTimeout(r,25));assert.equal(slowCancelled,true);assert.equal(await panel.count(),0);assert.equal(upstream,2);
  assert.equal(await page.evaluate(()=>Object.hasOwn(window,'__m6Executed')),false);
  await page.getByRole('button',{name:/Overview/}).click();const final=await backup();assert.equal(final.projects.length,5);assert.deepEqual(final.projects.find((p:{id:string})=>p.id===initial.projects[0].id),initial.projects[0]);assert.doesNotMatch(JSON.stringify(final),/M6_PRIVATE_|sample\.example/);assert.equal(JSON.stringify(final).includes(token),false);assert.equal(new Set(final.projects.map((p:{id:string})=>p.id)).size,5);
  await page.reload();await page.getByRole('heading',{name:'Your projects'}).waitFor();for(const name of names)await page.getByRole('button',{name:new RegExp(name+'.*Local draft')}).waitFor();
  const stored=await page.evaluate(async()=>{
   const db=await new Promise<IDBDatabase>((ok,fail)=>{const q=indexedDB.open('mwb-workspace');q.onsuccess=()=>ok(q.result);q.onerror=()=>fail(q.error);});
   try{const records=await Promise.all(Array.from(db.objectStoreNames).map(name=>new Promise<unknown[]>((ok,fail)=>{const q=db.transaction(name,'readonly').objectStore(name).getAll();q.onsuccess=()=>ok(q.result);q.onerror=()=>fail(q.error);})));return JSON.stringify({records,local:{...localStorage},session:{...sessionStorage}});}finally{db.close();}
  });assert.doesNotMatch(stored,/M6_PRIVATE_|sample\.example/);assert.equal(stored.includes(token),false);
  assert.ok(requests.every(url=>url.startsWith('http://127.0.0.1:5173/')||url.startsWith('http://127.0.0.1:'+referenceWorkerPort+'/v1/reference')));assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise<void>(r=>studio.close(()=>r()));await new Promise<void>(r=>worker.close(()=>r()));}
});

test('Reference session clears mode changes, stale file reads, report URLs and real video object URLs',async()=>{
 const {syntheticVideo}=await import('./fixtures/video-fixture.ts');
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html');
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});page.setDefaultTimeout(15000);
  await page.addInitScript(()=>{
   const created:Record<string,string>={},revoked:string[]=[];const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);
   URL.createObjectURL=(blob)=>{const url=create(blob);created[url]=blob instanceof Blob?blob.type:'other';return url;};URL.revokeObjectURL=(url)=>{revoked.push(url);revoke(url);};
   Object.assign(window,{__referenceURLTracking:{created,revoked}});
  });
  await page.goto(pathToFileURL(file).href);await page.getByRole('button',{name:/Reference Lab/}).click();
  const kind=page.getByLabel('Reference type'),source=page.getByLabel('Reference source',{exact:true}),clear=page.getByRole('button',{name:'Clear reference session'}),panel=page.getByRole('region',{name:'Selective component blueprint'});
  await source.fill('<header>PRIVATE_SESSION</header><footer>Other</footer>');await page.getByRole('button',{name:'Analyze reference'}).click();
  await panel.getByLabel('Select Header & navigation').check();await panel.getByLabel('Blueprint brand name').fill('Unsubmitted brand');await panel.getByLabel('Approve selected blueprint').check();
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download report JSON'}).click();await download;
  await clear.click();assert.equal(await source.inputValue(),'');await page.getByText('No reference analyzed',{exact:true}).waitFor();assert.equal(await panel.count(),0);
  const tracked=()=>page.evaluate(()=> (window as unknown as {__referenceURLTracking:{created:Record<string,string>;revoked:string[]}}).__referenceURLTracking);
  let trace=await tracked();const reportURLs=Object.keys(trace.created).filter(url=>trace.created[url]==='application/json');assert.ok(reportURLs.length>0);assert.ok(reportURLs.every(url=>trace.revoked.includes(url)));
  await source.fill('PRIVATE_SWITCH');await kind.selectOption('prose');assert.equal(await source.inputValue(),'');await source.fill('Header PRIVATE_BRIEF');await kind.selectOption('url');await kind.selectOption('html');assert.equal(await source.inputValue(),'');
  // Force a late file completion after clear. It must neither reinsert text nor change type.
  await page.evaluate(()=>{
   const native=window.FileReader;class HeldReader extends EventTarget{static LOADING=1;readyState=0;result:ArrayBuffer|null=null;readAsArrayBuffer(){this.readyState=1;setTimeout(()=>{this.result=new TextEncoder().encode('PRIVATE_LATE_FILE').buffer;this.readyState=2;this.dispatchEvent(new Event('load'));},400);}abort(){this.readyState=2;this.dispatchEvent(new Event('abort'));}}
   Object.assign(window,{FileReader:HeldReader,__nativeReferenceReader:native});
  });
  await page.getByLabel('Choose reference file').setInputFiles({name:'late.md',mimeType:'text/plain',buffer:Buffer.from('Header private')});await clear.click();await page.waitForTimeout(550);assert.equal(await source.inputValue(),'');assert.equal(await kind.inputValue(),'html');
  await page.evaluate(()=>{window.FileReader=(window as unknown as {__nativeReferenceReader:typeof FileReader}).__nativeReferenceReader;});
  await kind.selectOption('video');await page.getByLabel('Choose video recording').setInputFiles({name:'private-recording.webm',mimeType:'video/webm',buffer:syntheticVideo});await page.getByRole('button',{name:'Analyze video frames'}).click();await page.getByText('Timestamped frames ready for review.',{exact:true}).waitFor();
  await clear.click();await page.getByText('No reference analyzed',{exact:true}).waitFor();assert.equal(await page.locator('.reference-frame').count(),0);assert.equal(await page.getByRole('button',{name:'Analyze video frames'}).isDisabled(),true);
  trace=await tracked();const mediaURLs=Object.keys(trace.created).filter(url=>trace.created[url]==='video/webm');assert.ok(mediaURLs.length>0);assert.ok(mediaURLs.every(url=>trace.revoked.includes(url)));
  await kind.selectOption('html');await source.fill('<header>PRIVATE_LEAVE</header>');await page.getByRole('button',{name:'Analyze reference'}).click();await page.getByRole('button',{name:/Overview/}).click();await page.getByRole('button',{name:/Reference Lab/}).click();assert.equal(await source.inputValue(),'');await page.getByText('No reference analyzed',{exact:true}).waitFor();
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:850});assert.ok(await page.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth),'Reference session width '+width);}
 }finally{await browser.close();}
});

test('Tenant access lab shows original offline policy matrix and enforces real local fixture sessions',async()=>{
 const {TenantStore}=await import('../packages/tenant/store.ts');
 const {TenantSessions}=await import('../packages/tenant/sessions.ts');
 const {fixturePrincipals,tenantPort}=await import('../packages/tenant/policy.ts');
 const {createTenantWorker}=await import('../packages/tenant/worker.ts');
 const {portfolio,cafe}=await import('../fixtures/projects.ts');
 const {version}=JSON.parse(await readFile('package.json','utf8'));
 const file=resolve('apps/studio/preview-dist','Master-Website-Builder-v'+version+'-preview.html'),bytes=await readFile(file);
 const store=new TenantStore(),sessions=new TenantSessions(fixturePrincipals),editorToken=sessions.issue('alpha-editor'),ownerToken=sessions.issue('alpha-owner');
 store.create(fixturePrincipals[0]!,'alpha',{...portfolio,title:'Alpha fixture'});store.create(fixturePrincipals[4]!,'beta',{...cafe,title:'Beta private fixture'});
 const worker=createTenantWorker(store,sessions),studio=createServer((_req,res)=>{res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});res.end(bytes);});
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 try{
  await new Promise<void>((ok,fail)=>{worker.once('error',fail);worker.listen(tenantPort,'127.0.0.1',ok);});await new Promise<void>((ok,fail)=>{studio.once('error',fail);studio.listen(5173,'127.0.0.1',ok);});
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});page.setDefaultTimeout(15000);const requests:string[]=[],errors:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(file).href);await page.getByRole('button',{name:/Tenant access lab/}).click();await page.getByRole('heading',{name:'Tenant access lab'}).waitFor();
  if(version==='0.5.0')assert.equal(await page.getByRole('button',{name:/Tenant access lab/}).getAttribute('data-release-new'),version);
  await page.getByRole('button',{name:'Check access'}).click();await page.getByText(/Allowed — explicit tenant role/).waitFor();await page.getByLabel('Fixture target tenant').selectOption('beta');await page.getByRole('button',{name:'Check access'}).click();await page.getByText(/Denied — no membership/).waitFor();
  await page.getByLabel('Fixture target tenant').selectOption('alpha');await page.getByLabel('Fixture operation').selectOption('recovery:export');await page.getByRole('button',{name:'Check access'}).click();await page.getByText(/Denied — the tenant role/).waitFor();assert.equal(await page.getByRole('button',{name:'Connect test session'}).isDisabled(),true);assert.equal(requests.length,0);
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:850});assert.ok(await page.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth),'Tenant lab width '+width);}
  await page.goto('http://127.0.0.1:5173/');await page.getByRole('button',{name:/Tenant access lab/}).click();
  async function connect(token:string){await page.getByLabel('Tenant session token').fill(token);await page.getByRole('button',{name:'Connect test session'}).click();await page.getByText('Connected to local test identity.',{exact:true}).waitFor();}
  await connect(editorToken);await page.getByRole('button',{name:'List protected drafts'}).click();await page.getByText('1 protected drafts listed.',{exact:true}).waitFor();
  await page.getByLabel('Request tenant').selectOption('beta');await page.getByRole('button',{name:'List protected drafts'}).click();await page.getByRole('alert').filter({hasText:'404'}).waitFor();assert.equal(await page.getByText('Beta private fixture',{exact:true}).count(),0);
  await page.getByLabel('Request tenant').selectOption('alpha');await page.getByRole('button',{name:'Prepare recovery bundle'}).click();await page.getByRole('alert').filter({hasText:'403'}).waitFor();
  await page.getByRole('button',{name:'Create sample draft'}).click();await page.getByText('Synthetic draft created in this tenant.',{exact:true}).waitFor();await page.getByLabel('Protected draft title').fill('Alpha edited synthetic');await page.getByRole('button',{name:'Save new revision'}).click();await page.getByText('Draft revision saved.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Clear local session'}).click();assert.equal(await page.getByLabel('Tenant session token').inputValue(),'');await connect(ownerToken);await page.getByRole('button',{name:'Prepare recovery bundle'}).click();await page.getByText(/Private recovery bundle prepared: 2 draft/).waitFor();
  const downloaded=page.waitForEvent('download');await page.getByRole('button',{name:'Download test recovery'}).click();const json=await readFile((await (await downloaded).path())!,'utf8');assert.doesNotMatch(json,/Beta private fixture/);assert.equal(json.includes(ownerToken),false);
  await page.getByRole('button',{name:'Restore recovery copies'}).click();await page.getByText('2 independent recovery copies created.',{exact:true}).waitFor();assert.equal(store.list(fixturePrincipals[0]!,'alpha').length,4);assert.equal(store.list(fixturePrincipals[4]!,'beta').length,1);
  await page.getByRole('button',{name:'Revoke test session'}).click();await page.waitForFunction(()=>!(document.querySelector('input[aria-label="Tenant session token"]') as HTMLInputElement).value);assert.equal(sessions.authenticate(ownerToken),null);
  await page.getByRole('button',{name:/Overview/}).click();await page.getByText('No projects yet',{exact:true}).waitFor();assert.ok(requests.every(url=>url.startsWith('http://127.0.0.1:5173/')||url.startsWith('http://127.0.0.1:'+tenantPort+'/v1/')));assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise<void>(r=>studio.close(()=>r()));await new Promise<void>(r=>worker.close(()=>r()));store.close();}
});
