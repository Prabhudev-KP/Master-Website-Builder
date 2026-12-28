import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

test('editor lab: nested editing, pointer reorder, local restore and mobile preview',async()=>{
  const root=resolve('apps/studio/dist');
  const server=createServer(async(req,res)=>{
    try{
      const raw=(req.url??'/').split('?')[0]!;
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
    const errors:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    const frame=page.frameLocator('iframe');
    await frame.getByText('Copperleaf',{exact:true}).click();
    await page.locator('input[name=name]:visible').first().fill('Copperleaf Studio');
    await frame.getByText('Copperleaf Studio',{exact:true}).waitFor();
    await frame.getByText('Masala dosa',{exact:true}).click();
    await page.locator('input[name=name]:visible').first().fill('Rava dosa');
    await frame.getByText('Rava dosa',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Save trial draft'}).click();
    assert.equal(await page.locator('.status').innerText(),'Draft saved locally');
    await page.reload();
    await frame.getByText('Rava dosa',{exact:true}).waitFor();
    await frame.getByText('Copperleaf Studio',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Switch to Mobile viewport'}).click();
    await frame.locator('body').waitFor();
    assert.equal(await frame.locator('body').evaluate(e=>e.scrollWidth<=e.ownerDocument.defaultView!.innerWidth),true);
    await page.getByRole('button',{name:'Switch to Desktop viewport'}).click();
    await page.getByText('Outline',{exact:true}).first().click();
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
    await page.getByRole('button',{name:'Save trial draft'}).click();
    await page.reload();
    await frame.getByText('Rava dosa',{exact:true}).waitFor();
    assert.deepEqual(await frame.locator('h3').allTextContents(),['Filter coffee','Rava dosa']);
    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
    await new Promise<void>(ok=>server.close(()=>ok()));
  }
});
test.todo('undo/redo must restore the content and ordering of nested slot edits (trial failed)');
test.todo('keyboard-only reordering and explicit mobile per-field override (not yet passed)');
