import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {unzipSync,strFromU8} from 'fflate';

test('page management, shared layout editing, preview navigation and real exported routes',async()=>{
 const root=resolve('apps/studio/dist');let generated:Record<string,Uint8Array>={};
 const server=createServer(async(req,res)=>{
  try{const raw=(req.url??'/').split('?')[0]!;
   if(raw.startsWith('/generated/')){
    let path=raw.slice('/generated/'.length);if(!path||path.endsWith('/'))path+='index.html';const content=generated[path];if(!content||path==='_headers'){res.writeHead(404).end();return;}
    res.setHeader('Content-Type',path.endsWith('.css')?'text/css':path.endsWith('.js')?'application/javascript':path.endsWith('.png')?'image/png':'text/html; charset=utf-8');
    for(const line of strFromU8(generated['_headers']!).split('\n').slice(1)){const i=line.indexOf(':');if(i>0)res.setHeader(line.slice(0,i).trim(),line.slice(i+1).trim());}
    res.end(content);return;
   }
   const file=resolve(root,raw==='/'?'index.html':'.'+raw);if(!file.startsWith(root+'/')){res.writeHead(403).end();return;}
   res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(await readFile(file));
  }catch{res.writeHead(404).end();}
 });
 await new Promise<void>(ok=>server.listen(0,'127.0.0.1',ok));
 const base='http://127.0.0.1:'+(server.address() as AddressInfo).port;
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})}).catch(async e=>{await new Promise<void>(ok=>server.close(()=>ok()));throw e;});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(10000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);
  await page.getByRole('button',{name:'Open sample project'}).click();
  await page.getByRole('button',{name:'Pages & layout'}).click();
  await page.getByLabel('Page title',{exact:true}).fill('Our story');
  await page.getByLabel('Page URL',{exact:true}).fill('/company/about');
  await page.getByLabel('SEO description').fill('A story about our café.');
  await page.getByRole('button',{name:'Create page'}).click();
  const frame=page.frameLocator('iframe');
  await frame.getByRole('heading',{name:'Our story'}).waitFor();
  await frame.getByRole('heading',{name:'Our story'}).click();
  await page.locator('textarea[name="title"]:visible').fill('Our café story');
  await frame.getByRole('heading',{name:'Our café story'}).waitFor();
  await page.getByRole('button',{name:'Pages & layout'}).click();
  await page.getByRole('button',{name:'Enable shared header & footer'}).click();
  await frame.getByText('Copperleaf',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Pages & layout'}).click();
  await page.getByRole('button',{name:'Add missing page links'}).click();
  await frame.getByText('Our story',{exact:true}).waitFor();
  await frame.getByText('Copperleaf',{exact:true}).click();
  await page.locator('input[name=name]:visible').first().fill('Shared Coffee');
  await frame.getByText('Shared Coffee',{exact:true}).waitFor();
  await page.getByRole('button',{name:'↶ Undo',exact:true}).click();await frame.getByText('Copperleaf',{exact:true}).waitFor();
  await page.getByRole('button',{name:'↷ Redo',exact:true}).click();await frame.getByText('Shared Coffee',{exact:true}).waitFor();
  await page.getByText('Draft saved locally',{exact:true}).waitFor();
  await page.reload();
  await page.getByRole('button',{name:/Copperleaf Café.*Local draft/}).click();
  await page.getByRole('button',{name:'Review & export'}).click();
  const preview=page.frameLocator('iframe[title="Generated website preview"]');
  await preview.getByText('Shared Coffee',{exact:true}).waitFor();
  await preview.getByRole('link',{name:'Our story',exact:true}).click();
  await preview.getByRole('heading',{name:'Our café story'}).waitFor();
  await preview.getByText('Shared Coffee',{exact:true}).waitFor();
  assert.equal(await preview.locator('meta[name=description]').getAttribute('content'),'A story about our café.');
  if(process.env.MWB_SCREENSHOTS)await page.screenshot({path:process.env.MWB_SCREENSHOTS+'/pages-preview.png',fullPage:true});
  await page.getByLabel('Shopping basket').check();
  const [zip]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/Download website ZIP/}).click()]);generated=unzipSync(await readFile((await zip.path())!));
  assert.ok(generated['company/about/index.html']);assert.ok(generated['assets/basket.js']);
  const site=await browser.newPage({viewport:{width:390,height:800}});site.setDefaultTimeout(10000);
  await site.goto(base+'/generated/');await site.getByRole('link',{name:'Our story',exact:true}).click();
  await site.getByRole('heading',{name:'Our café story'}).waitFor();
  assert.match(site.url(),/\/generated\/company\/about\/$/);
  assert.equal(await site.locator('script').count(),0);
  assert.equal(await site.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await site.getByRole('link',{name:'Home',exact:true}).click();await site.getByRole('button',{name:'Add Masala dosa'}).click();assert.match(await site.locator('[data-total]').innerText(),/120\.00/);await site.close();
  const [json]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/Save editable project JSON/}).click()]);
  const jsonBytes=await readFile((await json.path())!);
  await page.getByRole('button',{name:'← Back to editor'}).click();
  await page.getByRole('button',{name:'Pages & layout'}).click();
  await page.getByRole('button',{name:/Our story.*company\/about/}).click();await page.getByRole('button',{name:'Duplicate page'}).click();
  await page.getByRole('button',{name:'Pages & layout'}).click();
  await page.getByRole('button',{name:/Our story copy/}).click();
  await page.getByRole('button',{name:'Delete page',exact:true}).click();
  await page.getByRole('button',{name:'Confirm page deletion'}).click();
  assert.equal(await page.getByLabel('Active page').locator('option').count(),3);
  await page.getByRole('button',{name:'↶ Undo',exact:true}).click();
  assert.equal(await page.getByLabel('Active page').locator('option').count(),4);
  await page.getByRole('button',{name:'↷ Redo',exact:true}).click();
  assert.equal(await page.getByLabel('Active page').locator('option').count(),3);
  await page.getByRole('button',{name:'Pages & layout'}).click();
  await page.getByRole('button',{name:'Detach shared layout',exact:true}).click();
  await page.getByRole('button',{name:'Confirm detach layout'}).click();
  assert.equal(await page.getByLabel('Active page').locator('option').count(),2);
  await page.getByRole('button',{name:'↶ Undo',exact:true}).click();
  assert.equal(await page.getByLabel('Active page').locator('option').count(),3);
  await page.getByRole('button',{name:'← Projects'}).click();
  await page.getByLabel('Import project JSON').setInputFiles({name:'website.json',mimeType:'application/json',buffer:jsonBytes});
  await page.getByRole('button',{name:'Review & export'}).click();
  await preview.getByRole('link',{name:'Our story',exact:true}).click();
  await preview.getByRole('heading',{name:'Our café story'}).waitFor();
  assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise<void>(ok=>server.close(()=>ok()));}
});
