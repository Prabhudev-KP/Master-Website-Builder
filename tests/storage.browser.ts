import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {newProject,projectKey} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {parseBackup} from '../apps/studio/src/storage.ts';

test('IndexedDB migration, autosave, full backup, clean-profile restore, conflict and quota recovery',async()=>{
 const root=resolve('apps/studio/dist');
 const server=createServer(async(req,res)=>{
   try{const url=(req.url??'/').split('?')[0]!;const path=resolve(root,url==='/'?'index.html':'.'+url);
     if(!path.startsWith(root+'/')){res.writeHead(403).end();return;}
     res.setHeader('Content-Type',path.endsWith('.js')?'application/javascript':path.endsWith('.css')?'text/css':'text/html');
     res.end(await readFile(path));
   }catch{res.writeHead(404).end();}
 });
 await new Promise<void>(ok=>server.listen(0,'127.0.0.1',ok));
 const base='http://127.0.0.1:'+(server.address() as AddressInfo).port;
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})}).catch(async e=>{await new Promise<void>(ok=>server.close(()=>ok()));throw e;});
 try{
   const legacy=newProject('cafe',{...defaultBrand,name:'Migration Café'});
   const raw=JSON.stringify([legacy]);const context=await browser.newContext({viewport:{width:1440,height:900}});
   const page=await context.newPage();page.setDefaultTimeout(10000);
   const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({key,raw})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,raw);},{key:projectKey,raw});
   await page.goto(base);
   await page.getByText('Migrated 1 existing draft to IndexedDB.',{exact:false}).waitFor();
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),projectKey),raw);
   const card=page.getByRole('button',{name:/Migration Café.*Local draft/});
   await card.click();
   const frame=page.frameLocator('iframe');
   await frame.getByText('Masala dosa',{exact:true}).click();
   await page.locator('input[name=name]:visible').first().fill('Saved dosa');
   await frame.getByText('Saved dosa',{exact:true}).waitFor();
   await page.getByText('Draft saved locally',{exact:true}).waitFor();
   await page.reload();await card.click();await frame.getByText('Saved dosa',{exact:true}).waitFor();

   // Concurrent tabs load the same revision; the second writer must not overwrite the first.
   const other=await context.newPage();other.setDefaultTimeout(10000);
   await other.goto(base);await other.getByRole('button',{name:/Migration Café.*Local draft/}).click();
   await frame.getByText('Saved dosa',{exact:true}).click();
   await page.locator('input[name=name]:visible').first().fill('First writer');
   await frame.getByText('First writer',{exact:true}).waitFor();await page.getByText('Draft saved locally',{exact:true}).waitFor();
   const otherFrame=other.frameLocator('iframe');
   await otherFrame.getByText('Saved dosa',{exact:true}).click();
   await other.locator('input[name=name]:visible').first().fill('Second writer');
   await other.getByRole('alert').filter({hasText:'changed in another tab'}).waitFor();
   const [conflictBackup]=await Promise.all([other.waitForEvent('download'),other.getByRole('button',{name:'Download backup',exact:true}).click()]);
   const conflict=parseBackup(JSON.parse(await readFile((await conflictBackup.path())!,'utf8')));
   assert.match(JSON.stringify(conflict),/Second writer/);
   await other.getByRole('button',{name:'← Projects'}).click();
   await other.getByRole('button',{name:'Duplicate Migration Café'}).click();
   await other.getByRole('button',{name:'Confirm full copy'}).click();
   await other.getByText('Project duplicated as an independent draft.').waitFor();
   await other.getByRole('button',{name:/Migration Café.*Local draft.*Draft saved locally/}).waitFor();
   await other.close();

   // Simulated quota failure, retaining uncommitted data in memory and retrying a real transaction.
   await page.evaluate(()=>{
     const original=IDBObjectStore.prototype.put;
     Object.defineProperty(window,'restorePut',{value:()=>{IDBObjectStore.prototype.put=original;},configurable:true});
     IDBObjectStore.prototype.put=function(){throw new DOMException('simulated quota','QuotaExceededError');};
   });
   await frame.getByText('First writer',{exact:true}).click();
   await page.locator('input[name=name]:visible').first().fill('Recover me');
   await page.getByRole('alert').filter({hasText:'Browser storage is full'}).waitFor();
   const [failedBackup]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download backup',exact:true}).click()]);
   assert.match(await readFile((await failedBackup.path())!,'utf8'),/Recover me/);
   await page.evaluate(()=>{(window as unknown as {restorePut:()=>void}).restorePut();});
   await page.getByRole('button',{name:'Retry save',exact:true}).click();await page.getByText('Draft saved locally',{exact:true}).waitFor();
   await page.getByRole('button',{name:'← Projects'}).click();await page.reload();
   await page.getByRole('button',{name:/Migration Café.*Local draft/}).first().click();await frame.getByText('Recover me',{exact:true}).waitFor();
   await page.getByRole('button',{name:'← Projects'}).click();
   const [backup]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download workspace backup'}).click()]);
   const backupBytes=await readFile((await backup.path())!);
   const exported=parseBackup(JSON.parse(backupBytes.toString()));assert.equal(exported.length,2);
   if(process.env.MWB_SCREENSHOTS)await page.screenshot({path:process.env.MWB_SCREENSHOTS+'/workspace.png',fullPage:true});

   // Restore into a clean browser context, twice. IDs are new; existing work remains intact.
   const clean=await browser.newContext();const restore=await clean.newPage();restore.setDefaultTimeout(10000);
   await restore.goto(base);await restore.getByLabel('Restore workspace backup').setInputFiles({name:'workspace.json',mimeType:'application/json',buffer:backupBytes});
   await restore.getByText('Restored 2 projects as independent copies.',{exact:false}).waitFor();
   assert.equal(await restore.locator('.project-card').count(),2);
   await restore.getByLabel('Restore workspace backup').setInputFiles({name:'workspace.json',mimeType:'application/json',buffer:backupBytes});
   await restore.getByText('4 projects',{exact:true}).waitFor();assert.equal(await restore.locator('.project-card').count(),4);
   await restore.reload();await restore.getByText('4 projects',{exact:true}).waitFor();
   await restore.getByLabel('Restore workspace backup').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"format":"mwb-workspace-backup","version":99}')});
   await restore.getByRole('alert').filter({hasText:'Unsupported workspace backup version'}).waitFor();
   assert.equal(await restore.locator('.project-card').count(),4);
   await clean.close();

   // Delete original migrated project; retained localStorage must not resurrect it.
   await page.getByRole('button',{name:'Delete Migration Café'}).first().click();
   await page.getByRole('button',{name:'Confirm delete'}).click();await page.getByText('Project removed.').waitFor();
   await page.reload();await page.getByText('1 project',{exact:true}).waitFor();
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),projectKey),raw);
   assert.deepEqual(errors,[]);await context.close();

   // Corrupt legacy data is never overwritten; raw recovery remains downloadable.
   const broken=await browser.newContext();const bad=await broken.newPage();
   await bad.addInitScript(key=>localStorage.setItem(key,'not valid json'),projectKey);
   await bad.goto(base);await bad.getByRole('alert').filter({hasText:'Storage unavailable'}).waitFor();
   const [recovery]=await Promise.all([bad.waitForEvent('download'),bad.getByRole('button',{name:'Download raw recovery data'}).click()]);
   assert.equal(JSON.parse(await readFile((await recovery.path())!,'utf8')).legacy[projectKey],'not valid json');
   assert.equal(await bad.evaluate(key=>localStorage.getItem(key),projectKey),'not valid json');
   await broken.close();
   const oldest=await browser.newContext();const old=await oldest.newPage();
   await old.addInitScript(data=>localStorage.setItem('mwb-editor-lab-v1',JSON.stringify(data)),legacy.data);
   await old.goto(base);await old.getByText('Migrated 1 existing draft to IndexedDB.',{exact:false}).waitFor();
   await old.getByRole('button',{name:/Copperleaf Café.*Local draft/}).click();
   await old.frameLocator('iframe').getByText('Masala dosa',{exact:true}).waitFor();
   await oldest.close();
 }finally{await browser.close();await new Promise<void>(ok=>server.close(()=>ok()));}
});
