import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,type Locator} from 'playwright';
async function assertStyle(locator:Locator,expected:{radius:string;padding:string}){
 let actual:{radius:string;padding:string}|undefined;
 const deadline=Date.now()+8000;
 while(Date.now()<deadline){
  actual=await locator.evaluate(el=>{const css=getComputedStyle(el);return {radius:css.borderRadius,padding:css.padding};},undefined,{timeout:2000});
  if(actual.radius===expected.radius&&actual.padding===expected.padding)return;
  await new Promise(ok=>setTimeout(ok,100));
 }
 assert.deepEqual(actual,expected);
}
test('style selection, live canvas overrides, reload and generated preview',async()=>{
 const root=resolve('apps/studio/dist');
 const server=createServer(async(req,res)=>{try{const raw=(req.url??'/').split('?')[0]!;const file=resolve(root,raw==='/'?'index.html':'.'+raw);if(!file.startsWith(root+'/')){res.writeHead(403).end();return;}res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(await readFile(file));}catch{res.writeHead(404).end();}});
 await new Promise<void>(ok=>server.listen(0,'127.0.0.1',ok));
 let browser: Awaited<ReturnType<typeof chromium.launch>>|undefined;
 try{
  browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(12000);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+(server.address() as AddressInfo).port);
  await page.getByRole('button',{name:'Open sample project'}).click();
  await page.getByRole('button',{name:'Brand settings'}).click();
  await page.getByRole('button',{name:/Brutalism \/ Neo-Brutalism/}).click();
  await page.getByRole('button',{name:'Show all 29 aesthetics'}).click();
  await page.getByRole('button',{name:'Art Deco',exact:true}).waitFor();
  await page.getByRole('checkbox',{name:'Hybrid style'}).check();
  await page.getByLabel('Secondary aesthetic').selectOption('organic');
  await page.getByText('Custom style controls',{exact:true}).click();
  await page.getByRole('spinbutton',{name:'Custom radius'}).fill('22');
  await page.getByRole('textbox',{name:'Style preset name'}).fill('My blend');
  await page.getByRole('button',{name:'Save preset'}).click();
  await page.getByRole('button',{name:'Compare styles'}).click();
  await page.getByLabel('Compare against').selectOption('editorial');
  await page.getByRole('button',{name:'Apply comparison style'}).click();
  await page.getByRole('button',{name:'Restore previous style'}).click();
  assert.equal(await page.getByRole('checkbox',{name:'Hybrid style'}).isChecked(),true);
  await page.getByRole('checkbox',{name:'Lock aesthetic'}).check();
  assert.equal(await page.getByRole('button',{name:'Art Deco',exact:true}).isDisabled(),true);
  await page.getByRole('button',{name:'Browse all 62 design options'}).click();
  await page.getByText('Immersive 3D / WebGL / Spatial Design',{exact:true}).waitFor();
  if(process.env.MWB_SCREENSHOTS)await page.screenshot({path:process.env.MWB_SCREENSHOTS+'/design-picker.png',fullPage:true});
  await page.getByRole('button',{name:/Save brand & open editor/}).click();
  const frame=page.frameLocator('iframe');
  await frame.getByText('Masala dosa',{exact:true}).click();
  await page.getByRole('spinbutton',{name:'radius',exact:true}).fill('23');
  await page.getByRole('spinbutton',{name:'padding',exact:true}).fill('12');
  await assertStyle(frame.locator('article').filter({hasText:'Masala dosa'}),{radius:'23px',padding:'12px'});
  await page.getByRole('button',{name:'Save draft'}).click();
  await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await page.reload();
  await page.getByRole('button',{name:/Copperleaf Café.*Local draft/}).click();
  await frame.getByText('Masala dosa',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Brand settings'}).click();
  assert.equal(await page.getByRole('checkbox',{name:'Lock aesthetic'}).isChecked(),true);
  await page.getByRole('button',{name:'Apply My blend'}).waitFor();
  assert.equal(await page.getByRole('checkbox',{name:'Hybrid style'}).isChecked(),true);
  await page.getByRole('button',{name:/Save brand & open editor/}).click();
  await frame.getByText('Masala dosa',{exact:true}).waitFor();
  await assertStyle(frame.locator('article').filter({hasText:'Masala dosa'}),{radius:'23px',padding:'12px'});
  await page.getByRole('button',{name:'Review & export'}).click();
  const preview=page.frameLocator('iframe[title="Generated website preview"]');
  await preview.getByText('Masala dosa',{exact:true}).waitFor();
  await assertStyle(preview.locator('.cards li').filter({hasText:'Masala dosa'}),{radius:'23px',padding:'12px'});
  assert.deepEqual(errors,[]);
 }finally{try{await browser?.close();}finally{await new Promise<void>(ok=>server.close(()=>ok()));}}
});
