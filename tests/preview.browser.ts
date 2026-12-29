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
  await page.getByRole('button',{name:'Open sample project'}).click();
  await page.getByRole('button',{name:'Brand settings'}).click();
  await page.getByRole('button',{name:'Show all 29 aesthetics'}).click();
  await page.getByRole('button',{name:'Art Deco',exact:true}).click();
  await page.getByRole('button',{name:'Compare styles'}).click();
  await page.getByText('Current style',{exact:true}).waitFor();
  await page.getByRole('button',{name:/Save brand & open editor/}).click();
  await page.frameLocator('iframe').getByText('Masala dosa',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Review & export'}).click();
  await page.frameLocator('iframe[title="Generated website preview"]').getByText('Masala dosa',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await browser.close();}
});
