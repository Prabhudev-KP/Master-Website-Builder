import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {unzipSync,strFromU8} from 'fflate';
import {prepareStaging,packageStaging,validateTarget,validateManifest,manifestDiff} from '../packages/deployment/index.ts';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {toPortable} from '../apps/studio/src/portable.ts';
const target={repository:'example/staging-site',pagesProject:'example-site'};
const draft=()=>newProject('blog',defaultBrand);
test('staging package isolates public assets and creates a manual-only targeted workflow and diff',async()=>{
 const first=await prepareStaging(toPortable(draft()),target),files=unzipSync(packageStaging(first));
 assert.ok(files['site/index.html']);assert.ok(files['site/blog/welcome/index.html']);assert.ok(files['site/404.html']);assert.match(strFromU8(files['site/_headers']!),/X-Robots-Tag: noindex, nofollow/);
 assert.equal(Object.keys(files).some(p=>/project-backup|source-manifest|\.env$/.test(p)),false);
 const workflow=strFromU8(files['.github/workflows/mwb-staging.yml']!);assert.match(workflow,/workflow_dispatch/);assert.doesNotMatch(workflow,/^  (push|pull_request):/m);assert.match(workflow,/--branch=mwb-staging/);assert.match(workflow,/environment: mwb-staging/);assert.match(workflow,/\$\{\{ secrets.CLOUDFLARE_API_TOKEN \}\}/);
 const next=await prepareStaging(toPortable(draft()),target,first.manifest);assert.equal(next.diff.added.length,0);assert.equal(next.diff.removed.length,0);
 assert.throws(()=>validateTarget({repository:'bad;cmd',pagesProject:'test'}));assert.throws(()=>validateTarget({repository:'x/y',pagesProject:'a b'}));
 assert.throws(()=>manifestDiff(first.manifest,{...first.manifest,target:{...target,pagesProject:'other'}}),/different/);
 assert.throws(()=>validateManifest({...first.manifest,files:[...first.manifest.files,{path:'../evil',bytes:1,sha256:'0'.repeat(64)}]}),/Invalid/);
});
test('exported runner validates extracted inventory, refuses wrong repository/production branch and checks staging routes',async()=>{
 const prepared=await prepareStaging(toPortable(draft()),target),files=unzipSync(packageStaging(prepared));
 const root=await mkdtemp(join(tmpdir(),'mwb-stage-'));
 try{
 for(const [path,bytes] of Object.entries(files)){const full=join(root,path);await mkdir(dirname(full),{recursive:true});await writeFile(full,bytes);}
 const runner=await import(pathToFileURL(join(root,'scripts/staging.mjs')).href) as {inspect:(root:string)=>Promise<typeof prepared.manifest>;preflight:(p:typeof prepared.manifest,e:Record<string,string>,r:typeof fetch)=>Promise<string>;deploymentOrigin:(url:string,p:typeof prepared.manifest)=>string;smoke:(p:typeof prepared.manifest,origin:string)=>Promise<boolean>};
 const plan=await runner.inspect(root);
 const env={GITHUB_REPOSITORY:target.repository,GITHUB_REF:'refs/heads/mwb-staging',MWB_CONFIRMATION:'DEPLOY STAGING',CLOUDFLARE_ACCOUNT_ID:'0'.repeat(32),CLOUDFLARE_API_TOKEN:'synthetic'};
 const mock=(production_branch:string,source:unknown=null)=>async()=>new Response(JSON.stringify({success:true,result:{name:target.pagesProject,production_branch,source}}));
 assert.equal(await runner.preflight(plan,env,mock('main')),target.pagesProject);
 await assert.rejects(runner.preflight(plan,{...env,GITHUB_REF:'refs/heads/main'},mock('main')),/approval mismatch/);
 await assert.rejects(runner.preflight(plan,env,mock('mwb-staging')),/different production branch/);
 await assert.rejects(runner.preflight(plan,env,mock('main',{type:'github'})),/Direct Upload/);
 assert.equal(runner.deploymentOrigin('https://abcdef12.example-site.pages.dev',plan),'https://abcdef12.example-site.pages.dev');
 assert.throws(()=>runner.deploymentOrigin('https://example-site.pages.dev',plan));assert.throws(()=>runner.deploymentOrigin('https://mwb-staging.example-site.pages.dev',plan));
 let missingHeaders=false;
 const server=createServer((req,res)=>{const path=(req.url??'/').split('?')[0]!;const key=path==='/'?'index.html':path.endsWith('/')?path.slice(1)+'index.html':path.slice(1);const bytes=prepared.files[key];if(!bytes){res.writeHead(404).end();return;}for(const line of strFromU8(prepared.files['_headers']!).split('\n').slice(1)){const i=line.indexOf(':');if(i>0&&!missingHeaders)res.setHeader(line.slice(0,i).trim(),line.slice(i+1).trim());}res.end(bytes);});
 await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{const url='http://127.0.0.1:'+(server.address() as AddressInfo).port;assert.equal(await runner.smoke(plan,url),true);missingHeaders=true;await assert.rejects(runner.smoke(plan,url),/headers/);}
 finally{await new Promise<void>(resolve=>server.close(()=>resolve()));}
 await writeFile(join(root,'site/index.html'),'tampered');await assert.rejects(runner.inspect(root),/Inventory mismatch/);
 }finally{await rm(root,{recursive:true,force:true});}
});
