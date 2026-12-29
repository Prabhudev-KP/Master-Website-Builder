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
  await page.getByRole('button',{name:'Show all 29 aesthetics'}).click();
  await page.getByRole('button',{name:'Art Deco',exact:true}).click();
  await page.getByRole('button',{name:'Compare styles'}).click();
  await page.getByText('Current style',{exact:true}).waitFor();
  await page.getByRole('button',{name:/Create & open editor/}).click();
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
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await browser.close();}
});
