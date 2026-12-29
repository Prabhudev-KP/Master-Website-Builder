import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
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
  await page.getByRole('button',{name:'Mobile',exact:true}).click();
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
  await app.getByRole('button',{name:'← Projects'}).click();
  const logo=Buffer.from(await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#187a5a';ctx.fillRect(0,0,32,32);return canvas.toDataURL('image/png').split(',')[1]!;}),'base64');
  const entries=[/New blank project/,/Blank canvas/,/Food & Hospitality/,/Portfolio/,/Landing page/];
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
