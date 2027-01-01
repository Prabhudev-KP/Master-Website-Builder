// The generated runner is intentionally dependency-free. It is exported as text,
// not executed by the interactive builder.
export const stagingScript=String.raw`import {readFile,readdir,lstat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const hash=b=>createHash('sha256').update(b).digest('hex');
const safe=p=>typeof p==='string'&&/^(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(p)&&p.length<=512&&!p.split('/').some(s=>['.','..','functions','_worker.js'].includes(s));
const fail=m=>{throw new Error(m)};
export async function inspect(root='.') {
 const plan=JSON.parse(await readFile(join(root,'staging-manifest.json'),'utf8'));
 if(plan.format!=='mwb-staging-manifest'||plan.version!==1||plan.branch!=='mwb-staging'||! /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?\/[A-Za-z0-9_.-]{1,100}$/.test(plan.target?.repository)||! /^[a-z0-9](?:[a-z0-9-]{0,56}[a-z0-9])?$/.test(plan.target?.pagesProject)||!Array.isArray(plan.files)||plan.files.length>20000)fail('Invalid staging manifest');
 const actual=new Map();
 async function walk(dir,prefix=''){
  for(const f of await readdir(dir,{withFileTypes:true})){
   const path=prefix+f.name,full=join(dir,f.name);
   if(!safe(path)||f.isSymbolicLink())fail('Unsafe site entry '+path);
   if(f.isDirectory())await walk(full,path+'/');
   else if(f.isFile()){const stat=await lstat(full);if(stat.size>25*1024*1024||actual.size>=20000)fail('File limit exceeded');const bytes=await readFile(full);actual.set(path,{bytes:bytes.length,sha256:hash(bytes)});}
   else fail('Unsupported site entry');
  }
 }
 if(!(await lstat(join(root,'site'))).isDirectory())fail('Missing site directory');await walk(join(root,'site'));
 if(actual.size!==plan.files.length||!['index.html','404.html','_headers'].every(p=>actual.has(p)))fail('Missing or unexpected site files');
 const seen=new Set();
 for(const f of plan.files){const a=actual.get(f.path);if(!safe(f.path)||seen.has(f.path)||!a||a.bytes!==f.bytes||a.sha256!==f.sha256)fail('Inventory mismatch: '+f.path);seen.add(f.path);}
 return plan;
}
export async function preflight(plan,env=process.env,request=fetch){
 if(env.GITHUB_REPOSITORY?.toLowerCase()!==plan.target.repository.toLowerCase()||env.GITHUB_REF!=='refs/heads/mwb-staging'||env.MWB_CONFIRMATION!=='DEPLOY STAGING')fail('Repository, branch or approval mismatch');
 const account=env.CLOUDFLARE_ACCOUNT_ID,token=env.CLOUDFLARE_API_TOKEN;
 if(!/^[a-f0-9]{32}$/i.test(account??'')||!token)fail('Missing Cloudflare environment secrets');
 const response=await request('https://api.cloudflare.com/client/v4/accounts/'+account+'/pages/projects/'+plan.target.pagesProject,{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!response.ok)fail('Cloudflare project lookup failed: '+response.status);
 const body=await response.json(),p=body.result;
 if(body.success!==true||p?.name!==plan.target.pagesProject||!p.production_branch||p.production_branch.toLowerCase()===plan.branch||p.source?.type)fail('Target must be an existing Direct Upload project with a different production branch');
 return plan.target.pagesProject;
}
export function deploymentOrigin(raw,plan){
 const u=new URL(raw);
 const suffix='.'+plan.target.pagesProject+'.pages.dev';
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||!u.hostname.endsWith(suffix)||! /^[a-f0-9]{8,64}$/.test(u.hostname.slice(0,-suffix.length))||u.hostname.slice(0,-suffix.length)===plan.branch)fail('Expected immutable Pages preview URL, not production or branch alias');
 return u.origin;
}
export async function smoke(plan,origin,request=fetch){
 const root=new URL(origin);
 async function get(path){
  let url=new URL(path,root);for(let i=0;i<4;i++){if(url.origin!==root.origin)fail('Unexpected redirect origin');const res=await request(url,{redirect:'manual',signal:AbortSignal.timeout(20000)});if(res.status>=300&&res.status<400){const loc=res.headers.get('location');if(!loc)fail('Missing redirect location');url=new URL(loc,url);continue;}return res;}fail('Too many redirects');
 }
 for(const f of plan.files){
  if(f.path==='_headers'||f.path==='404.html')continue;
  const route=f.path==='index.html'?'/':f.path.endsWith('/index.html')?'/'+f.path.slice(0,-'index.html'.length):'/'+f.path;
  const res=await get(route);if(res.status!==200)fail('Route failed '+route+': '+res.status);
  if(hash(Buffer.from(await res.arrayBuffer()))!==f.sha256)fail('Deployed bytes differ: '+route);
  if(f.path.endsWith('.html')&&(!res.headers.get('content-security-policy')?.includes("default-src 'none'")||res.headers.get('x-content-type-options')!=='nosniff'||res.headers.get('referrer-policy')!=='no-referrer'||!res.headers.get('x-robots-tag')?.includes('noindex')))fail('Missing security or staging headers at '+route);
 }
 const missing=await get('/mwb-missing-'+plan.files[0].sha256.slice(0,20));if(missing.status!==404)fail('Missing route did not return 404');
 return true;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const command=process.argv[2],plan=await inspect();
 if(command==='inspect')console.log('Verified '+plan.files.length+' static files.');
 else if(command==='preflight'){await preflight(plan);console.log('Approved staging target verified.');}
 else if(command==='smoke'){await smoke(plan,deploymentOrigin(process.env.MWB_DEPLOYMENT_URL,plan));console.log('Staging routes, file hashes, headers and 404 verified.');}
 else fail('Unknown command');
}
`;
export const stagingWorkflow=`name: MWB staging
on:
  workflow_dispatch:
    inputs:
      confirmation:
        description: Type DEPLOY STAGING to approve the preview upload
        required: true
        type: string
permissions:
  contents: read
concurrency:
  group: mwb-staging
  cancel-in-progress: false
jobs:
  deploy:
    if: github.ref == 'refs/heads/mwb-staging' && inputs.confirmation == 'DEPLOY STAGING'
    runs-on: ubuntu-latest
    environment: mwb-staging
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
      - name: Validate approved staging target
        env:
          MWB_CONFIRMATION: \${{ inputs.confirmation }}
          CLOUDFLARE_ACCOUNT_ID: \${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          CLOUDFLARE_API_TOKEN: \${{ secrets.CLOUDFLARE_API_TOKEN }}
        run: node scripts/staging.mjs preflight
      - name: Read validated project name
        id: target
        run: node -e "const p=require('./staging-manifest.json'); require('node:fs').appendFileSync(process.env.GITHUB_OUTPUT,'project='+p.target.pagesProject+'\\n')"
      - name: Upload preview only
        id: upload
        uses: cloudflare/wrangler-action@v4
        with:
          apiToken: \${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: \${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: pages deploy site --project-name=\${{ steps.target.outputs.project }} --branch=mwb-staging
      - name: Verify actual preview site
        env:
          MWB_DEPLOYMENT_URL: \${{ steps.upload.outputs.deployment-url }}
        run: node scripts/staging.mjs smoke
`;
