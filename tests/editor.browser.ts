import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import {unzipSync,strFromU8} from 'fflate';

test('editor lab: nested editing, pointer reorder, local restore and mobile preview',async()=>{
  const root=resolve('apps/studio/dist');
  let generated:Record<string,Uint8Array>={};
  const server=createServer(async(req,res)=>{
    try{
      const raw=(req.url??'/').split('?')[0]!;
      if(raw.startsWith('/generated/')){
        const path=raw.slice('/generated/'.length)||'index.html';
        const content=generated[path];if(!content||path==='_headers'){res.writeHead(404).end();return;}
        res.setHeader('Content-Type',path.endsWith('.png')?'image/png':path.endsWith('.css')?'text/css':path.endsWith('.js')?'application/javascript':'text/html; charset=utf-8');
        for(const line of strFromU8(generated['_headers']!).split('\n').slice(1)){const i=line.indexOf(':');if(i>0)res.setHeader(line.slice(0,i).trim(),line.slice(i+1).trim());}
        res.end(content);return;
      }
      const file=resolve(root,raw==='/'?'index.html':'.'+raw);
      if(!file.startsWith(root+'/')&&!file.startsWith(root+'\\')){res.writeHead(403).end();return;}
      const content=await readFile(file);
      res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');
      res.end(content);
    }catch{res.writeHead(404).end();}
  });
  await new Promise<void>((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
  const base='http://127.0.0.1:'+(server.address() as AddressInfo).port;
  const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})}).catch(async e=>{await new Promise<void>(ok=>server.close(()=>ok()));throw e;});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    page.setDefaultTimeout(8000);const errors:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    if(process.env.MWB_SCREENSHOTS)await page.screenshot({path:process.env.MWB_SCREENSHOTS+'/dashboard.png'});
    await page.getByRole('button',{name:'Open sample project'}).click();
    await page.getByLabel('Main editing toolbox').waitFor();assert.equal(await page.locator('[data-release-new]').count(),0);
    const frame=page.frameLocator('iframe');
    await frame.getByText('Copperleaf',{exact:true}).click();
    await page.locator('input[name=name]:visible').first().fill('Copperleaf Studio');
    await frame.getByText('Copperleaf Studio',{exact:true}).waitFor();
    await frame.getByText('Masala dosa',{exact:true}).click();
    await page.locator('input[name=name]:visible').first().fill('Rava dosa');
    await frame.getByText('Rava dosa',{exact:true}).waitFor();
    await page.getByRole('button',{name:'↶ Undo',exact:true}).click();
    await frame.getByText('Masala dosa',{exact:true}).waitFor();
    await page.getByRole('button',{name:'↷ Redo',exact:true}).click();
    await frame.getByText('Rava dosa',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Save draft'}).click();
    await page.getByText('Draft saved locally',{exact:true}).waitFor();
    await page.reload();
    await page.getByRole('button',{name:/Copperleaf Café.*Local draft/}).click();
    await frame.getByText('Rava dosa',{exact:true}).waitFor();
    await frame.getByText('Copperleaf Studio',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Switch to Mobile viewport'}).click();
    await frame.locator('body').waitFor();
    assert.equal(await frame.locator('body').evaluate(e=>e.scrollWidth<=e.ownerDocument.defaultView!.innerWidth),true);
    for(let i=0;i<20;i++){if(await frame.locator('header').evaluate(e=>getComputedStyle(e).flexDirection)==='column')break;await page.waitForTimeout(100);}
    assert.equal(await frame.locator('header').evaluate(e=>getComputedStyle(e).flexDirection),'column');
    await frame.locator('header').click({position:{x:5,y:5}});
    await page.getByText('No',{exact:true}).filter({visible:true}).first().click();
    for(let i=0;i<20;i++){if(await frame.locator('header').evaluate(e=>getComputedStyle(e).flexDirection)==='row')break;await page.waitForTimeout(100);}
    assert.equal(await frame.locator('header').evaluate(e=>getComputedStyle(e).flexDirection),'row');
    const desktop=page.getByRole('button',{name:'Switch to Desktop viewport'});if(await desktop.isEnabled())await desktop.click();
    await page.getByText('Outline',{exact:true}).first().click();
    await page.getByLabel('Workspace navigation').getByRole('button',{name:'Media library',exact:true}).waitFor();
    const layers=page.locator('[role=group][aria-roledescription=draggable]');
    await layers.filter({hasText:/^Menu$/}).getByRole('button',{name:'Expand'}).click();
    const dishes=layers.filter({hasText:/^Menu item$/});
    const a=await dishes.first().boundingBox(),z=await dishes.last().boundingBox();
    assert.ok(a&&z);
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2+8,{steps:5});
    await page.mouse.move(z.x+z.width/2,z.y+z.height-2,{steps:20});
    await page.waitForTimeout(300);await page.mouse.up();
    for (let i=0;i<20;i++){
      if(await frame.locator('h3').first().innerText()==='Filter coffee')break;
      await page.waitForTimeout(100);
    }
    assert.deepEqual(await frame.locator('h3').allTextContents(),['Filter coffee','Rava dosa']);
    await page.getByLabel('Move component').selectOption('dish-dosa');
    await page.getByRole('button',{name:'↑ Move up'}).focus();
    await page.keyboard.press('Enter');
    await frame.getByText('Rava dosa',{exact:true}).waitFor();
    assert.deepEqual(await frame.locator('h3').allTextContents(),['Rava dosa','Filter coffee']);
    await page.getByRole('button',{name:'↶ Undo',exact:true}).click();
    await frame.getByText('Filter coffee',{exact:true}).waitFor();
    assert.deepEqual(await frame.locator('h3').allTextContents(),['Filter coffee','Rava dosa']);
    await page.getByRole('button',{name:'Save draft'}).click();
    await page.getByText('Draft saved locally',{exact:true}).waitFor();
    await page.reload();
    await page.getByRole('button',{name:/Copperleaf Café.*Local draft/}).click();
    await frame.getByText('Rava dosa',{exact:true}).waitFor();
    assert.deepEqual(await frame.locator('h3').allTextContents(),['Filter coffee','Rava dosa']);
    await page.getByRole('button',{name:'Review & export'}).click();
    const preview=page.frameLocator('iframe[title="Generated website preview"]');
    await preview.getByText('Rava dosa',{exact:true}).waitFor();
    await page.getByLabel('WhatsApp enquiry').check();
    await page.getByLabel('WhatsApp destination').fill('15550100100');
    await preview.getByRole('button',{name:'Add Rava dosa'}).click();
    assert.match(await preview.locator('[data-total]').innerText(),/120\.00/);
    if(process.env.MWB_SCREENSHOTS)await page.screenshot({path:process.env.MWB_SCREENSHOTS+'/export.png',fullPage:true});
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/Download website ZIP/}).click()]);
    generated=unzipSync(await readFile((await download.path())!));
    assert.ok(generated['assets/message.js']);
    const site=await browser.newPage({viewport:{width:390,height:800}});
    await site.goto(base+'/generated/');
    await site.getByRole('button',{name:'Add Rava dosa'}).click();
    await site.getByRole('button',{name:'Add Rava dosa'}).click();
    assert.match(await site.locator('[data-total]').innerText(),/240\.00/);
    assert.equal(await site.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.match(await site.locator('[data-enquiry]').getAttribute('href')??'',/https:\/\/wa\.me\/15550100100/);
    await site.close();
    await page.getByLabel('Shopping basket').uncheck();
    const [plain]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/Download website ZIP/}).click()]);
    assert.equal(Object.keys(unzipSync(await readFile((await plain.path())!))).some(k=>k.endsWith('.js')),false);
    await page.getByRole('button',{name:'← Back to editor'}).click();
    await page.getByRole('button',{name:'← Projects'}).click();
    await page.getByRole('button',{name:/Portfolio/}).click();
    await page.getByPlaceholder('e.g. Copperleaf Café').fill('Dev Studio');
    await page.getByPlaceholder('A short line that describes your brand').fill('Build with confidence');
    const logo=await page.evaluate(()=>{
      const c=document.createElement('canvas');c.width=32;c.height=32;const ctx=c.getContext('2d')!;
      ctx.fillStyle='#146f50';ctx.fillRect(0,0,24,32);ctx.fillStyle='#b5632b';ctx.fillRect(24,0,8,32);
      return c.toDataURL('image/png').split(',')[1]!;
    });
    await page.locator('input[type=file]').setInputFiles({name:'logo.png',mimeType:'image/png',buffer:Buffer.from(logo,'base64')});
    await page.getByText('From logo',{exact:true}).waitFor();
    await page.getByLabel('Appearance').selectOption('dark');
    if(process.env.MWB_SCREENSHOTS)await page.screenshot({path:process.env.MWB_SCREENSHOTS+'/branding.png',fullPage:true});
    await page.getByRole('button',{name:/Create & open editor/}).click();
    await frame.getByText('Build with confidence',{exact:true}).waitFor();
    assert.equal(await frame.getByAltText('Dev Studio logo').count(),1);
    await page.getByRole('button',{name:'← Projects'}).click();
    await page.reload();
    await page.getByRole('button',{name:/Dev Studio.*Local draft/}).click();
    await frame.getByText('Build with confidence',{exact:true}).waitFor();
    assert.equal(await frame.getByAltText('Dev Studio logo').count(),1);
    await page.getByRole('button',{name:'Brand settings'}).click();
    await page.getByPlaceholder('e.g. Copperleaf Café').fill('Dev Design');
    await page.getByRole('button',{name:/Save brand & open editor/}).click();
    await frame.getByAltText('Dev Design logo').waitFor();
    await frame.getByText('Build with confidence',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Review & export'}).click();
    await preview.getByAltText('Dev Design logo').waitFor();
    const [portfolioZip]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/Download website ZIP/}).click()]);
    generated=unzipSync(await readFile((await portfolioZip.path())!));
    assert.ok(generated['assets/logo.png']);assert.equal(Object.keys(generated).some(k=>k.endsWith('.js')),false);
    const [json]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/Save editable project JSON/}).click()]);
    const backup=await readFile((await json.path())!);
    await page.getByRole('button',{name:'← Back to editor'}).click();
    await page.getByRole('button',{name:'← Projects'}).click();
    await page.getByLabel('Import project JSON').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:backup});
    await frame.getByAltText('Dev Design logo').waitFor();
    await frame.getByText('Build with confidence',{exact:true}).waitFor();
    await page.getByRole('button',{name:'← Projects'}).click();
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
    await new Promise<void>(ok=>server.close(()=>ok()));
  }
});
