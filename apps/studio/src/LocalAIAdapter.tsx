import {useEffect,useRef,useState} from 'react';
import {buildLocalAIRequest,localAIEndpoint,localAIModelValid,localAIOriginAllowed,requestLocalSuggestions} from './localAI.ts';
import type {buildAIContext} from './aiContext.ts';
import type {AIReceipt} from './aiSuggestions.ts';
import type {WorkspaceProject} from './projects.ts';
import {newFeature} from './releasePreview.ts';
export function LocalAIAdapter({project,context,format,saved,onResult}:{project:WorkspaceProject;context?:ReturnType<typeof buildAIContext>;format:'text'|'json';saved:boolean;onResult:(raw:string,receipt:AIReceipt)=>void}){
 const [model,setModel]=useState(''),[cloudDisabled,setCloudDisabled]=useState(false),[approved,setApproved]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const active=useRef<AbortController|null>(null);
 const origin=window.location.origin,topLevel=window.top===window,local=localAIOriginAllowed(origin,topLevel);
 let body='';if(context&&localAIModelValid(model)){try{body=buildLocalAIRequest(model,context,format);}catch{/* Invalid context remains unavailable. */}}
 const eligible=local&&saved&&!!body&&cloudDisabled;
 // Changing scope/format remounts this adapter. An unsaved revision also aborts pending work.
 useEffect(()=>()=>{active.current?.abort();active.current=null;},[]);
 useEffect(()=>{if(!saved){active.current?.abort();}},[saved]);
 function clear(){setApproved('');setError('');setNotice('');}
 async function request(){
  if(!eligible||approved!==body||!context||active.current)return;
  const controller=new AbortController();active.current=controller;setBusy(true);setError('');setNotice('');setApproved('');
  try{
   const result=await requestLocalSuggestions({project,context,format,model,approvedBody:body,cloudDisabled,origin,topLevel,signal:controller.signal});
   if(active.current!==controller||controller.signal.aborted)return;
   onResult(result.raw,result.receipt);setNotice('Local suggestions received and checked. They are staged below for your manual validation and approval. No changes applied.');
  }catch(e){if(active.current===controller)setError(e instanceof Error?e.message:'Local AI request failed.');}
  finally{if(active.current===controller){active.current=null;setBusy(false);}}
 }
 function cancel(){active.current?.abort();}
 return <section className="local-ai-panel" {...newFeature('0.2.3','0.2.4')} aria-label="Optional local AI adapter">
 <div className="section-title"><h3>Optional local AI</h3><span className="pill">Ollama · off by default</span></div>
 <p className="muted">Use an already installed local model at <code>{localAIEndpoint}</code>. No keys, model downloads or cloud fallback. Start Ollama in local-only mode (OLLAMA_NO_CLOUD=1), then restart it. The builder cannot independently verify your server's cloud configuration.</p>
 {!local&&<p className="warning">Live connection is disabled in file, hosted and embedded previews. Open the builder through a top-level localhost development server to use it. Manual export and import remain available.</p>}
 <label>Installed local model<input aria-label="Installed local model" placeholder="e.g. llama3.2:3b" value={model} maxLength={120} disabled={busy} onChange={e=>{setModel(e.target.value);setCloudDisabled(false);clear();}}/></label>
 {model&&!localAIModelValid(model)&&<p className="warning">Use an installed local model name, without a cloud tag or URL.</p>}
 <label className="ai-context-check"><input type="checkbox" checked={cloudDisabled} disabled={busy||!local} onChange={e=>{setCloudDisabled(e.target.checked);clear();}}/> I configured my local Ollama server to disable cloud features and will use a locally installed model.</label>
 <label>Exact local request<textarea aria-label="Exact local AI request" readOnly value={body} placeholder="Choose a valid model and context to inspect the exact request." spellCheck={false}/></label>
 <p className="muted">One request at a time · 2,048 output token cap · 120-second timeout · 256 KB response cap. Only the reviewed context is sent, not full project files. A successful request replaces the current suggestion input/review, not the website. Model output remains untrusted.</p>
 <label className="ai-context-check"><input type="checkbox" checked={!!body&&approved===body} disabled={!eligible||busy} onChange={e=>setApproved(e.target.checked?body:'')}/> I reviewed this exact request and approve sending it to the local server once.</label>
 <div className="inline-options"><button className="primary" disabled={!eligible||approved!==body||busy} onClick={()=>void request()} {...newFeature('0.2.3','0.2.4')}>Request local suggestions</button><button className="secondary" disabled={!busy} onClick={cancel}>Cancel request</button></div>
 {busy&&<p role="status">Waiting for local model…</p>}{notice&&<p role="status" className="ai-validation-result">{notice}</p>}{error&&<p role="alert" className="warning">{error}</p>}
 </section>;
}
