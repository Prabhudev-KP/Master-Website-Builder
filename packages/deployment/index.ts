import {zipSync,strToU8} from 'fflate';
import {renderStatic} from '../export-static/render.ts';
import {auditBuild} from '../quality/index.ts';
import type {Project} from '../schema/index.ts';
import {stagingScript,stagingWorkflow} from './templates.ts';
export const stagingBranch='mwb-staging';
export const maxFiles=20_000,maxFileBytes=25*1024*1024;
export type Target={repository:string;pagesProject:string};
export type Entry={path:string;bytes:number;sha256:string};
export type StagingManifest={format:'mwb-staging-manifest';version:1;target:Target;branch:typeof stagingBranch;files:Entry[]};
export function validateTarget(input:Target):Target{
 const repository=input.repository.trim(),pagesProject=input.pagesProject.trim().toLowerCase();
 if(!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?\/[A-Za-z0-9_.-]{1,100}$/.test(repository)||['.','..'].includes(repository.split('/')[1]!))throw new Error('Enter a GitHub repository as owner/name.');
 if(!/^[a-z0-9](?:[a-z0-9-]{0,56}[a-z0-9])?$/.test(pagesProject)||pagesProject.includes('--'))throw new Error('Enter an existing Cloudflare Pages project name (letters, numbers and hyphens).');
 return {repository,pagesProject};
}
export const safeSitePath=(path:string)=>/^(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(path)&&!path.split('/').some(s=>s==='.'||s==='..'||s==='functions'||s==='_worker.js')&&path.length<=512;
export function validateManifest(input:unknown):StagingManifest{
 if(!input||typeof input!=='object')throw new Error('Invalid staging manifest');
 const m=input as StagingManifest;
 if(m.format!=='mwb-staging-manifest'||m.version!==1||m.branch!==stagingBranch||!Array.isArray(m.files)||m.files.length>maxFiles)throw new Error('Unsupported staging manifest');
 const target=validateTarget(m.target),seen=new Set<string>();
 const files=m.files.map(f=>{if(!f||typeof f.path!=='string'||!safeSitePath(f.path)||seen.has(f.path)||!Number.isSafeInteger(f.bytes)||f.bytes<0||f.bytes>maxFileBytes||typeof f.sha256!=='string'||! /^[a-f0-9]{64}$/.test(f.sha256))throw new Error('Invalid staging file inventory');seen.add(f.path);return {path:f.path,bytes:f.bytes,sha256:f.sha256};});
 for(const path of ['index.html','_headers','404.html'])if(!seen.has(path))throw new Error('Missing staging file '+path);
 return {format:'mwb-staging-manifest',version:1,target,branch:stagingBranch,files};
}
export function manifestDiff(current:StagingManifest,baseline?:StagingManifest){
 const a=validateManifest(current),b=baseline?validateManifest(baseline):undefined;
 if(b&&(b.target.repository.toLowerCase()!==a.target.repository.toLowerCase()||b.target.pagesProject!==a.target.pagesProject))throw new Error('The previous manifest belongs to a different deployment target.');
 const old=new Map(b?.files.map(f=>[f.path,f])),now=new Map(a.files.map(f=>[f.path,f]));
 return {baseline:!!b,added:a.files.filter(f=>!old.has(f.path)).map(f=>f.path),changed:a.files.filter(f=>old.has(f.path)&&old.get(f.path)!.sha256!==f.sha256).map(f=>f.path),removed:(b?.files??[]).filter(f=>!now.has(f.path)).map(f=>f.path),unchanged:a.files.filter(f=>old.get(f.path)?.sha256===f.sha256).length};
}
const sha=async(data:Uint8Array)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(data)))].map(n=>n.toString(16).padStart(2,'0')).join('');
export async function prepareStaging(project:Project,targetInput:Target,baseline?:StagingManifest){
 const target=validateTarget(targetInput),rendered=renderStatic(project);if(auditBuild(project,rendered).errors)throw new Error('Resolve blocking export findings first.');
 const files:Record<string,Uint8Array>={};
 for(const [path,data] of [...rendered.files,...rendered.binaryFiles]){if(!safeSitePath(path))throw new Error('Unsafe output path: '+path);files[path]=typeof data==='string'?strToU8(data):data;}
 files['_headers']=strToU8(rendered.files.get('_headers')!.trimEnd()+'\n  X-Robots-Tag: noindex, nofollow\n');
 files['404.html']=strToU8('<!doctype html><html lang="en"><meta charset="utf-8"><title>Page not found</title><h1>Page not found</h1><p><a href="/">Return home</a></p></html>');
 const entries=Object.entries(files).sort(([a],[b])=>a.localeCompare(b));
 if(entries.length>maxFiles||entries.some(([,data])=>data.length>maxFileBytes))throw new Error('Cloudflare Pages Free static file limits exceeded.');
 const manifest=validateManifest({format:'mwb-staging-manifest',version:1,target,branch:stagingBranch,files:await Promise.all(entries.map(async([path,data])=>({path,bytes:data.length,sha256:await sha(data)})))});
 return {manifest,diff:manifestDiff(manifest,baseline),files};
}
export function packageStaging(prepared:Awaited<ReturnType<typeof prepareStaging>>){
 const {manifest,diff,files}=prepared;
 const readme=`# Master Website Builder — staging handoff

Target repository: https://github.com/${manifest.target.repository}
Existing Cloudflare Pages Direct Upload project: ${manifest.target.pagesProject}
Preview branch: ${stagingBranch}

No account has been connected, and no data has been pushed or deployed. Review staging-diff.json against an exported prior manifest (or inspect against your repository if no baseline was provided). This handoff contains generated public site content, not editable drafts.

1. Create or select a dedicated existing Direct Upload Pages project. Its production branch must NOT be mwb-staging. Do not attach a production domain to this preview. Disable provider automatic builds and configure Cloudflare Access if the preview must remain private; noindex is not access control.
2. Use a dedicated GitHub repository matching the target above. Review every file, then explicitly commit the handoff to the mwb-staging branch. Replace the site/ directory as a whole to remove stale assets. Never overwrite an unrelated repository. GitHub requires the dispatch workflow to exist on the default branch; review and add just the workflow file there first, without a push-triggered deployment.
3. Configure the GitHub environment mwb-staging, restrict it to the mwb-staging branch, and require reviewers if your GitHub plan supports it. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN as environment secrets (Pages Edit for the intended account only). Never place secrets in this project or chat. The token is used only on the runner. Verify the selected account and Pages project before dispatch.
4. Run the MWB staging workflow manually on mwb-staging, typing DEPLOY STAGING. The preflight checks target, exact file inventory, hashes and actual production branch. Wrangler uploads only site/. The smoke check verifies the deployment URL, generated routes and headers, assets and a 404. A failed check is not a successful deployment. Do not promote to production.
5. Roll back staging by restoring site/ and staging-manifest.json from a known-good staging commit, reviewing the diff, committing on mwb-staging and manually dispatching again. This uploads a new preview; it does not invoke any production rollback. Keep previous commit SHAs and their manifests. If the remote deployment fails, check Cloudflare status and credentials before retrying.

Local inventory check: node scripts/staging.mjs inspect
Hosting assumptions (checked 1 January 2027): Cloudflare Pages static requests are free on Free and paid plans. Free plan allows 20,000 files; 25 MiB max per file. This package has no Functions, databases, payment or AI runtime. Domain, GitHub Actions usage, paid providers, access controls and taxes are not included. Recheck the account limits and pricing before use:
https://developers.cloudflare.com/pages/platform/limits/
https://developers.cloudflare.com/pages/functions/pricing/
https://developers.cloudflare.com/pages/get-started/direct-upload/
https://docs.github.com/en/actions/concepts/workflows-and-actions/deployment-environments
`;
 return zipSync({...Object.fromEntries(Object.entries(files).map(([path,data])=>['site/'+path,data])),'staging-manifest.json':strToU8(JSON.stringify(manifest,null,2)),'staging-diff.json':strToU8(JSON.stringify(diff,null,2)),'README.md':strToU8(readme),'scripts/staging.mjs':strToU8(stagingScript),'.github/workflows/mwb-staging.yml':strToU8(stagingWorkflow)},{level:6,mtime:new Date('2026-01-01T00:00:00Z')});
}
