import {useEffect,useRef,useState} from 'react';
import {normalizeReferenceURL,offlineURLExample,referenceWorkerOriginAllowed,type URLReferenceReport} from '../../../packages/reference/url.ts';
import {requestURLReference} from './urlReference.ts';
import {newFeature} from './releasePreview.ts';
const mark=()=>newFeature('0.4.1');
export function URLReferencePanel({onReport,onClear}:{onReport:(report:URLReferenceReport)=>void;onClear:()=>void}){
 const [url,setUrl]=useState(''),[token,setToken]=useState(''),[approved,setApproved]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const active=useRef<AbortController|null>(null);const origin=window.location.origin,topLevel=window.top===window,local=referenceWorkerOriginAllowed(origin,topLevel);
 useEffect(()=>()=>{active.current?.abort();active.current=null;},[]);
 let normalized='',validation='';if(url.trim()){try{normalized=normalizeReferenceURL(url);}catch(e){validation=e instanceof Error?e.message:'Invalid URL.';}}
 const validToken=/^[a-f0-9]{48}$/.test(token);
 function clear(){active.current?.abort();active.current=null;setUrl('');setToken('');setApproved('');setBusy(false);setError('');onClear();}
 async function analyze(){
  if(!local||!normalized||approved!==normalized||!validToken||active.current)return;
  const controller=new AbortController();active.current=controller;setApproved('');setBusy(true);setError('');onClear();
  try{const report=await requestURLReference({url:normalized,approvedURL:approved,token,origin,topLevel,signal:controller.signal});if(active.current===controller&&!controller.signal.aborted)onReport(report);}
  catch(e){if(active.current===controller)setError(controller.signal.aborted?'URL analysis cancelled.':e instanceof Error?e.message:'URL analysis failed.');}
  finally{if(active.current===controller){active.current=null;setBusy(false);}}
 }
 return <div className="reference-url-panel" {...mark()}>
 <p className="muted">Analyze one public HTTPS page using a separate loopback worker. No site credentials, cookies, scripts or external assets are used. Only the returned HTML is inspected.</p>
 {!local?<div className="reference-url-notice" role="note"><strong>Offline preview mode</strong><p>Live requests are disabled in file, hosted or embedded previews. Run <code>pnpm dev</code> and <code>pnpm reference:worker</code> in separate terminals, then open the local builder on port 5173. Try the synthetic example below without any network request.</p></div>:<div className="reference-url-notice"><strong>Local worker</strong><p>Run <code>pnpm reference:worker</code> in a separate terminal. Paste its session token below. The token stays in this panel and only authenticates to the local worker.</p></div>}
 <label>Public HTTPS URL<input aria-label="Public HTTPS URL" inputMode="url" placeholder="https://your-owned-site.com/" maxLength={2048} value={url} disabled={busy} onChange={e=>{setUrl(e.target.value);setApproved('');setError('');onClear();}}/></label>
 {validation&&<p role="alert" className="warning">{validation}</p>}
 <label>Local worker session token<input type="password" autoComplete="off" aria-label="Local worker session token" maxLength={48} value={token} disabled={!local||busy} onChange={e=>{setToken(e.target.value.trim());setApproved('');setError('');}}/></label>
 {normalized&&<p className="reference-request-url"><strong>Approved target:</strong> {normalized}</p>}
 <label className="reference-permission"><input type="checkbox" checked={!!normalized&&approved===normalized} disabled={!local||!normalized||!validToken||busy} onChange={e=>setApproved(e.target.checked?normalized:'')}/> I have permission to inspect this public page and its public redirects. The URL contains no secret or private path.</label>
 <div className="home-actions"><button className="primary" disabled={!local||!normalized||!validToken||approved!==normalized||busy} onClick={()=>void analyze()} {...mark()}>Analyze public URL</button><button className="secondary" disabled={!busy} onClick={()=>active.current?.abort()}>Cancel request</button></div>
 <div className="home-actions"><button className="secondary" disabled={busy} onClick={()=>{setError('');setApproved('');onReport(offlineURLExample());}} {...mark()}>Try offline URL example</button><button className="secondary" onClick={clear}>Clear URL & report</button></div>
 {busy&&<p role="status">Inspecting public HTML…</p>}{error&&<p role="alert" className="warning">{error}</p>}
 <small className="muted">HTTPS only · no query/fragment, IP literals, private networks or nonstandard ports · 3 redirects · 15 s worker limit · 2.5 MB HTML cap. Blocked pages require an authorized HTML export.</small>
 </div>;
}
