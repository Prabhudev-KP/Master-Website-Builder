// Optional Ollama native chat adapter. No discovery, external URLs, credentials or model downloads.
import {contextMaxBytes,type buildAIContext} from './aiContext.ts';
import {createAIReceipt,validateSuggestions} from './aiSuggestions.ts';
import type {WorkspaceProject} from './projects.ts';
export const localAIEndpoint='http://127.0.0.1:11434/api/chat';
export const localAIResponseLimit=256_000,localAITimeout=120_000,localAIMaxTokens=2048;
export function localAIOriginAllowed(origin:string,topLevel:boolean){
 if(!topLevel)return false;
 try{const u=new URL(origin);return (u.protocol==='http:'||u.protocol==='https:')&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)&&u.origin===origin;}catch{return false;}
}
export function localAIModelValid(model:string){
 // Cloud-tagged model names are refused; the server must separately have cloud features disabled.
 return /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}(?::[a-zA-Z0-9][a-zA-Z0-9._-]{0,39})?$/.test(model)&&!/(?:cloud|remote)/i.test(model);
}
export function buildLocalAIRequest(model:string,context:ReturnType<typeof buildAIContext>,format:'text'|'json'){
 if(!localAIModelValid(model))throw Error('Enter an installed local model name (no cloud tags or URLs).');
 const payload=format==='text'?context.brief:context.json;
 if(new TextEncoder().encode(payload).byteLength>contextMaxBytes)throw Error('Context exceeds the allowed size.');
 return JSON.stringify({model,messages:[{role:'user',content:payload}],stream:false,format:'json',options:{temperature:0.2,num_predict:localAIMaxTokens}},null,2);
}
async function boundedBody(response:Response,signal:AbortSignal){
 const len=response.headers.get('content-length');
 if(len!==null&&(!/^\d+$/.test(len)||Number(len)>localAIResponseLimit))throw Error('Local AI response exceeds the 256 KB limit.');
 if(!response.body)throw Error('Local AI returned no response body.');
 const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let bytes=0,body='';
 // Cancel the reader itself as well as fetch, so a stalled response body cannot keep the UI waiting.
 const cancel=()=>{void reader.cancel().catch(()=>{});};
 signal.addEventListener('abort',cancel,{once:true});
 try{for(;;){signal.throwIfAborted();const {done,value}=await reader.read();signal.throwIfAborted();if(done)break;bytes+=value.byteLength;if(bytes>localAIResponseLimit)throw Error('Local AI response exceeds the 256 KB limit.');body+=decoder.decode(value,{stream:true});}return body+decoder.decode();}
 finally{signal.removeEventListener('abort',cancel);cancel();reader.releaseLock();}
}
export type LocalAIRequest={project:WorkspaceProject;context:ReturnType<typeof buildAIContext>;format:'text'|'json';model:string;approvedBody:string;cloudDisabled:boolean;origin:string;topLevel:boolean;signal:AbortSignal};
export async function requestLocalSuggestions(input:LocalAIRequest,fetcher:typeof fetch=fetch){
 const {project,context,format,model,approvedBody,cloudDisabled,origin,topLevel,signal}=input;
 if(!localAIOriginAllowed(origin,topLevel))throw Error('Run the builder as a top-level local website first. Manual mode remains available.');
 if(!cloudDisabled)throw Error('Confirm that your local server has cloud features disabled.');
 const body=buildLocalAIRequest(model,context,format);
 if(body!==approvedBody)throw Error('Review and approve the exact request first.');
 const receipt=createAIReceipt(project,context);
 const controller=new AbortController(),cancel=()=>controller.abort();
 signal.throwIfAborted();signal.addEventListener('abort',cancel,{once:true});
 const timer=setTimeout(cancel,localAITimeout);
 try{
  let response:Response;
  try{response=await fetcher(localAIEndpoint,{method:'POST',headers:{'Content-Type':'application/json'},body,credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});}
  catch{throw Error(controller.signal.aborted?'Local AI request cancelled or timed out.':'Cannot reach the local AI server. Check Ollama, the installed model and browser origin permissions; manual import still works.');}
  controller.signal.throwIfAborted();
  if(response.redirected||(response.url&&response.url!==localAIEndpoint))throw Error('Local AI redirect refused.');
  if(!response.ok)throw Error('Local AI returned HTTP '+response.status+'. Check the server and installed model.');
  if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')??''))throw Error('Local AI did not return a JSON response.');
  const envelopeText=await boundedBody(response,controller.signal);
  controller.signal.throwIfAborted();
  let envelope:unknown;try{envelope=JSON.parse(envelopeText);}catch{throw Error('Local AI returned invalid JSON.');}
  if(!envelope||typeof envelope!=='object'||Array.isArray(envelope))throw Error('Invalid local AI response.');
  const {done,message}=envelope as {done?:unknown;message?:{role?:unknown;content?:unknown;tool_calls?:unknown}};
  if(done!==true||message?.role!=='assistant'||typeof message.content!=='string'||(message.tool_calls!==undefined&&(!Array.isArray(message.tool_calls)||message.tool_calls.length>0)))throw Error('Incomplete or unsupported local AI response.');
  const raw=message.content;
  // Require exact context, allowed scope and schema before an import is made available.
  validateSuggestions(project,raw,[receipt]);
  controller.signal.throwIfAborted();
  return {raw,receipt};
 }catch(e){if(controller.signal.aborted)throw Error('Local AI request cancelled or timed out.');throw e;}
 finally{clearTimeout(timer);signal.removeEventListener('abort',cancel);controller.abort();}
}
