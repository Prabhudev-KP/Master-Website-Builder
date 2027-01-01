import {test} from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {addStaticPost} from '../apps/studio/src/pages.ts';
import {walkTrial} from '../apps/studio/src/trial.ts';
import {buildAIContext,type ContextOptions} from '../apps/studio/src/aiContext.ts';
import {createAIReceipt,rememberAIReceipt,receiptLimit,reviewSuggestions,prepareSuggestionApplication,validateSuggestions} from '../apps/studio/src/aiSuggestions.ts';
import {buildLocalAIRequest,localAITimeout,requestLocalSuggestions,type LocalAIRequest} from '../apps/studio/src/localAI.ts';
import {toPortable,buildWebsite} from '../apps/studio/src/portable.ts';
import {buildSourceArchive,readSourceArchive} from '../apps/studio/src/sourceArchive.ts';
import {makeBackup,parseBackup} from '../apps/studio/src/storage.ts';
const options:ContextOptions={scope:'selection',activePage:'home',selection:'hero',goal:'improve-readability',includeCopy:false,contextId:'ctx-12345678-1234-4234-8234-123456789abc'};
function setup(){
 const project=newProject('cafe',defaultBrand),context=buildAIContext(project,options),receipt=createAIReceipt(project,context);
 const model='llama3.2:3b',format='json' as const;
 const input:LocalAIRequest={project,context,model,format,approvedBody:buildLocalAIRequest(model,context,format),cloudDisabled:true,origin:'http://127.0.0.1:5173',topLevel:true,signal:new AbortController().signal};
 const raw=JSON.stringify({schema:'mwb-ai-suggestions',version:1,contextId:receipt.contextId,baseRevision:receipt.baseRevision,changes:[{op:'setText',node:context.envelope.selectedComponent,field:'title',value:'Approved breakfast' ,reason:'SESSION_ONLY_REASON_42'}]});
 return {project,context,receipt,input,raw};
}
test('M4 privacy canaries stay out of transmitted whole-project context, even in optional filtered public copy',async()=>{
 let p=newProject('cafe',{...defaultBrand,name:'CANARY_BRAND_42',tagline:'CANARY_TAGLINE_42',logo:'data:image/png;base64,Q0FOQVJZX0xPR08='});
 p={...p,projectName:'CANARY_DRAFT_42',exportOptions:{basket:true,message:true,destination:'15550123456'}};
 p=addStaticPost(p,'CANARY_PAGE_42','/blog/canary-route','private@example.com','canary-page-id').project;
 const hero=walkTrial(p.data.content).find(n=>n.type==='Hero')!;hero.props.eyebrow='Public welcome';hero.props.title='API key CANARY_CREDENTIAL_42';hero.props.description='private@example.com';
 const hidden=walkTrial(p.data.content).find(n=>n.type==='Dish')!;hidden.props.hidden=true;hidden.props.name='CANARY_HIDDEN_42';
 for(const includeCopy of [false,true]){
  const context=buildAIContext(p,{...options,scope:'project',includeCopy});
  const model='llama3.2:3b',format='json' as const,approvedBody=buildLocalAIRequest(model,context,format);
  let captured='';await assert.rejects(requestLocalSuggestions({project:p,context,format,model,approvedBody,cloudDisabled:true,origin:'http://localhost:5173',topLevel:true,signal:new AbortController().signal},async(_url,init)=>{captured=String(init?.body);return new Response('unavailable',{status:503});}),/HTTP 503/);
  const actual=JSON.parse(captured).messages[0].content;assert.equal(actual,context.json);
  for(const canary of ['CANARY_BRAND_42','CANARY_TAGLINE_42','Q0FOQVJZX0xPR08=','CANARY_DRAFT_42','15550123456','canary-route','canary-page-id','CANARY_CREDENTIAL_42','private@example.com','CANARY_HIDDEN_42','CANARY_PAGE_42',p.id])assert.ok(!actual.includes(canary),canary);
  assert.equal(actual.includes('Public welcome'),includeCopy);
  if(!includeCopy)assert.ok(!actual.includes('CANARY_PAGE_42'));
 }
});
test('M4 receipts are bounded, evicted receipts and reset sessions fail closed, and an approved revision cannot be replayed',()=>{
 const {project,receipt,raw}=setup();let receipts=rememberAIReceipt([],receipt);
 for(let i=0;i<receiptLimit;i++){const context=buildAIContext(project,{...options,contextId:'ctx-'+crypto.randomUUID()});receipts=rememberAIReceipt(receipts,createAIReceipt(project,context));}
 assert.equal(receipts.length,receiptLimit);assert.throws(()=>validateSuggestions(project,raw,receipts),/Unknown context/);
 assert.throws(()=>validateSuggestions(project,raw,[]),/Unknown context/);
 const review=reviewSuggestions(project,raw,[receipt]),result=prepareSuggestionApplication(project,raw,[receipt],review.token,[0]);
 assert.throws(()=>prepareSuggestionApplication({...result.project,updated:project.updated+1},raw,[receipt],review.token,[0]),/Stale/);
});
test('M4 partial-response cancellation releases stalled reader before accepting any suggestions',async()=>{
 const {input}=setup(),controller=new AbortController();let cancelled=false;
 let start!:()=>void;const started=new Promise<void>(ok=>{start=ok;});
 const stream=new ReadableStream<Uint8Array>({start(c){c.enqueue(new TextEncoder().encode('{"done":'));},pull(){start();},cancel(){cancelled=true;}});
 const pending=requestLocalSuggestions({...input,signal:controller.signal},async()=>new Response(stream,{headers:{'content-type':'application/json'}}));
 await started;controller.abort();await assert.rejects(pending,/cancelled or timed out/);assert.equal(cancelled,true);
});
test('M4 elapsed timeout cancels an incomplete body rather than waiting indefinitely',async t=>{
 const {input}=setup();t.mock.timers.enable({apis:['setTimeout']});let cancelled=false;
 let start!:()=>void;const started=new Promise<void>(ok=>{start=ok;});
 const stream=new ReadableStream<Uint8Array>({start(c){c.enqueue(new TextEncoder().encode('{'));},pull(){start();},cancel(){cancelled=true;}});
 const pending=requestLocalSuggestions(input,async()=>new Response(stream,{headers:{'content-type':'application/json'}}));
 await started;t.mock.timers.tick(localAITimeout);await assert.rejects(pending,/cancelled or timed out/);assert.equal(cancelled,true);
});
test('M4 approved content survives backup and source archive recovery, but session metadata and adapter do not ship in exports',async()=>{
 const {project,receipt,raw}=setup(),review=reviewSuggestions(project,raw,[receipt]);const applied=prepareSuggestionApplication(project,raw,[receipt],review.token,[0]).project;
 const restored=parseBackup(makeBackup([applied]))[0]!,source=await buildSourceArchive(applied),fromSource=await readSourceArchive(source),site=await buildWebsite(toPortable(applied));
 const deployment=Object.values(unzipSync(site.zip)).map(bytes=>strFromU8(bytes)).join('\n'),archive=Object.values(unzipSync(source)).map(bytes=>strFromU8(bytes)).join('\n');
 for(const value of [JSON.stringify(restored),JSON.stringify(fromSource),deployment,archive]){
  assert.match(value,/Approved breakfast/);
  for(const forbidden of [receipt.contextId,'SESSION_ONLY_REASON_42','mwb-ai-suggestions','mwb-ai-context','127.0.0.1:11434','llama3.2:3b'])assert.ok(!value.includes(forbidden),forbidden);
 }
 assert.throws(()=>validateSuggestions(restored,raw,[]),/Unknown context/);
});
