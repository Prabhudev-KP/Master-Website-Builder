import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { chromium } from 'playwright';
import { cafe, portfolio, withMessageOrder } from '../fixtures/projects.ts';
import { exportStatic } from '../packages/export-static/index.ts';

test('clean static server: selected features, interactions, network isolation and responsive layout', async ()=>{
  const projects = {
    portfolio:exportStatic(portfolio),
    cafe:exportStatic(cafe),
    order:exportStatic(withMessageOrder()),
    removed:exportStatic({...withMessageOrder(),requested:['menu'],order:undefined}),
  };
  const server=createServer((req,res)=>{
    const parts=(req.url??'').split('?')[0]!.split('/').filter(Boolean);
    const name=parts.shift() as keyof typeof projects;
    const project=Object.hasOwn(projects,name)?projects[name]:undefined;
    const path=parts.join('/')||'index.html';
    const content=project?.files.get(path);
    if(content===undefined||path==='_headers'){res.writeHead(404).end();return;}
    const mime=path.endsWith('.css')?'text/css':path.endsWith('.js')?'application/javascript':'text/html; charset=utf-8';
    res.setHeader('Content-Type',mime);
    for(const line of project!.files.get('_headers')!.split('\n').slice(1)){
      const idx=line.indexOf(':');
      if(idx>0)res.setHeader(line.slice(0,idx).trim(),line.slice(idx+1).trim());
    }
    res.end(content);
  });
  await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const base='http://127.0.0.1:'+(server.address() as AddressInfo).port;
  const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})}).catch(async e=>{
    await new Promise<void>(resolve=>server.close(()=>resolve()));throw e;
  });
  try{
    for(const key of Object.keys(projects) as (keyof typeof projects)[]){
      const context=await browser.newContext();
      const page=await context.newPage();
      const requests:string[]=[];const errors:string[]=[];
      page.on('request',r=>requests.push(r.url()));
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
      for(const width of [320,390,768,1440]){
        await page.setViewportSize({width,height:900});
        await page.goto(base+'/'+key+'/');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,key+' '+width);
        assert.equal(await page.locator('h1').count(),1);
      }
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'Skip to content');
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(()=>document.activeElement?.id),'__mwb-main');
      if(key==='order'){
        await page.getByRole('button',{name:'Add Masala dosa'}).click();
        await page.getByRole('button',{name:'Add Masala dosa'}).click();
        assert.match(await page.locator('[data-total]').innerText(),/240\.00/);
        const href=await page.locator('[data-enquiry]').getAttribute('href');
        assert.ok(href?.startsWith('https://wa.me/'));
        assert.match(decodeURIComponent(href!),/Masala dosa × 2/);
        await page.getByRole('button',{name:'Remove one Masala dosa'}).click();
        assert.match(await page.locator('[data-total]').innerText(),/120\.00/);
        await page.getByRole('button',{name:'Remove one Masala dosa'}).click();
        assert.equal(await page.locator('[data-enquiry]').getAttribute('href'),null);
      }else{
        assert.equal(await page.locator('[data-basket]').count(),0);
        assert.ok(requests.every(url=>!url.endsWith('.js')));
      }
      assert.ok(requests.every(url=>url.startsWith(base+'/'+key+'/')));
      assert.deepEqual(errors,[]);
      await context.close();
    }
  }finally{
    await browser.close();
    await new Promise<void>(resolve=>server.close(()=>resolve()));
  }
});
