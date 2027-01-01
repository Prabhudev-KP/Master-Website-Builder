import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {buildAIContext} from '../apps/studio/src/aiContext.ts';
import {buildLocalAIRequest,localAIEndpoint,localAIOriginAllowed,localAIModelValid,requestLocalSuggestions,localAIResponseLimit,type LocalAIRequest} from '../apps/studio/src/localAI.ts';
function setup(){
 const project=newProject('cafe',defaultBrand),context=buildAIContext(project,{scope:'selection',activePage:'home',selection:'hero',goal:'improve-layout',includeCopy:false,contextId:'ctx-12345678-1234-4234-8234-123456789abc'});
 const model='llama3.2:3b',format='json' as const,approvedBody=buildLocalAIRequest(model,context,format);
 const input:LocalAIRequest={project,context,model,format,approvedBody,cloudDisabled:true,origin:'http://127.0.0.1:5173',topLevel:true,signal:new AbortController().signal};
 const patch={schema:'mwb-ai-suggestions',version:1,contextId:context.envelope.contextId,baseRevision:project.updated,changes:[{op:'setText',node:context.envelope.selectedComponent,field:'title',value:'Proposed breakfast'}]};
 const response=(content=JSON.stringify(patch))=>new Response(JSON.stringify({done:true,message:{role:'assistant',content}}),{headers:{'content-type':'application/json'}});
 return {input,patch,response};
}
test('local adapter origin and model policies reject hosted, embedded, opaque, altered host and cloud or URL names',()=>{
 for(const origin of ['http://localhost:5173','http://127.0.0.1:5173','http://[::1]:5173'])assert.equal(localAIOriginAllowed(origin,true),true);
 for(const origin of ['null','file://','https://localhost.evil.test','http://127.0.0.2','https://example.com','http://127.0.0.1:5173/path','http://user@localhost','http://0.0.0.0'])assert.equal(localAIOriginAllowed(origin,true),false);
 assert.equal(localAIOriginAllowed('http://localhost:5173',false),false);
 for(const model of ['llama3.2:3b','qwen2.5-coder:7b','gemma3'])assert.equal(localAIModelValid(model),true);
 for(const model of ['gpt:cloud','gpt-cloud','remote-foo','https://example.com','foo/bar','a b',''])assert.equal(localAIModelValid(model),false);
});
test('local adapter sends exact approved redacted body once to fixed endpoint and returns a validated staged response without editing',async()=>{
 const {input,response,patch}=setup(),original=JSON.stringify(input.project);let calls=0;
 const result=await requestLocalSuggestions(input,async(url,init)=>{
  calls++;assert.equal(url,localAIEndpoint);assert.equal(init?.body,input.approvedBody);assert.equal(init?.method,'POST');assert.equal(init?.credentials,'omit');assert.equal(init?.redirect,'error');assert.equal(init?.referrerPolicy,'no-referrer');assert.equal(init?.cache,'no-store');
  const body=JSON.parse(String(init?.body));assert.equal(body.messages[0].content,input.context.json);assert.equal(body.stream,false);assert.equal(body.options.num_predict,2048);assert.doesNotMatch(String(init?.body),/Copperleaf|Masala dosa/);assert.deepEqual(init?.headers,{'Content-Type':'application/json'});return response();
 });
 assert.equal(calls,1);assert.equal(result.raw,JSON.stringify(patch));assert.equal(result.receipt.projectId,input.project.id);assert.equal(JSON.stringify(input.project),original);
});
test('local adapter never calls fetch without local top-level origin, exact consent, server attestation, current revision and valid model',async()=>{
 const {input}=setup();let calls=0;const fetcher:typeof fetch=async()=>{calls++;throw Error('unexpected');};
 for(const invalid of [{...input,origin:'https://example.com'},{...input,topLevel:false},{...input,cloudDisabled:false},{...input,approvedBody:'wrong'},{...input,model:'gpt-cloud'},{...input,project:{...input.project,updated:input.project.updated+1}}])await assert.rejects(requestLocalSuggestions(invalid,fetcher));
 const aborted=new AbortController();aborted.abort();await assert.rejects(requestLocalSuggestions({...input,signal:aborted.signal},fetcher));assert.equal(calls,0);
});
test('local adapter rejects network errors, redirects, oversized, incomplete and out-of-scope or invalid suggestions',async()=>{
 const {input,response,patch}=setup();
 await assert.rejects(requestLocalSuggestions(input,async()=>{throw Error('unreachable');}),/Cannot reach/);
 for(const output of [new Response('error',{status:503}),new Response('text'),new Response('{',{headers:{'content-type':'application/json'}}),new Response(JSON.stringify({done:false,message:{role:'assistant',content:'x'}}),{headers:{'content-type':'application/json'}}),new Response(JSON.stringify({done:true,message:{role:'assistant',content:'x',tool_calls:[{}]}}),{headers:{'content-type':'application/json'}}),new Response('large',{headers:{'content-type':'application/json','content-length':String(localAIResponseLimit+1)}}),new Response('x'.repeat(localAIResponseLimit+1),{headers:{'content-type':'application/json'}}),response(JSON.stringify({...patch,contextId:'ctx-abcdef00-1234-4234-8234-123456789abc'})),response(JSON.stringify({...patch,changes:[{op:'setText',node:'page-1/node-999',field:'title',value:'Bad'}]})),response(JSON.stringify({...patch,changes:[{op:'run',node:'page-1/node-1',field:'title',value:'Bad'}]}))]){
  await assert.rejects(requestLocalSuggestions(input,async()=>output));
 }
 const redirected=response();Object.defineProperty(redirected,'redirected',{value:true});await assert.rejects(requestLocalSuggestions(input,async()=>redirected),/redirect refused/);
});
test('local adapter cancellation prevents a late valid response from becoming staged',async()=>{
 const {input,response}=setup(),controller=new AbortController();let called=false;
 const pending=requestLocalSuggestions({...input,signal:controller.signal},async(_url,init)=>{called=true;assert.ok(init?.signal);controller.abort();return response();});
 await assert.rejects(pending,/cancelled or timed out/);assert.ok(called);
});
