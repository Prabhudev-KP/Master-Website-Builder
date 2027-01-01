import {LocalAIAdapter} from './LocalAIAdapter.tsx';
import {AISuggestionPanel} from './AISuggestionPanel.tsx';
import {createAIReceipt,type AIReceipt} from './aiSuggestions.ts';
import {useEffect,useMemo,useRef,useState} from 'react';
import {buildAIContext,contextChoices,contextGoals,type ContextGoal,type ContextScope} from './aiContext.ts';
import {newFeature} from './releasePreview.ts';
import {download} from './ExportPanel.tsx';
import type {WorkspaceProject} from './projects.ts';
export function AIContextPanel({project,activePage,initialSelection,saved,receipts,onReceipt,onApply,onClose,onReset,sessionReset}:{onReset:()=>void;sessionReset:boolean;project:WorkspaceProject;activePage:string;initialSelection:string;saved:boolean;receipts:readonly AIReceipt[];onReceipt:(receipt:AIReceipt)=>void;onApply:(raw:string,token:string,approved:number[])=>number;onClose:()=>void}){
 const choices=useMemo(()=>contextChoices(project,activePage),[project,activePage]);
 const [scope,setScope]=useState<ContextScope>('selection'),[selection,setSelection]=useState(()=>choices.some(c=>c.id===initialSelection)?initialSelection:'');
 const [goal,setGoal]=useState<ContextGoal>('improve-layout'),[includeCopy,setIncludeCopy]=useState(false),[format,setFormat]=useState<'text'|'json'>('text');
 const contextId=useMemo(()=> 'ctx-'+crypto.randomUUID(),[project.id,project.updated,activePage,scope,selection,goal,includeCopy]);const [approved,setApproved]=useState(''),[notice,setNotice]=useState('');
 const box=useRef<HTMLDivElement>(null);const [localResult,setLocalResult]=useState<{raw:string;key:string}>();
 useEffect(()=>{const prior=document.activeElement as HTMLElement|null;box.current?.querySelector('button')?.focus();return()=>prior?.focus();},[]);
 const result=useMemo(()=>{try{return {context:buildAIContext(project,{scope,activePage,selection,goal,includeCopy,contextId}),error:''};}catch(e){return {error:e instanceof Error?e.message:'Context unavailable.'};}},[project,activePage,scope,selection,goal,includeCopy,contextId]);
 const payload=result.context?(format==='text'?result.context.brief:result.context.json):'';
 const canShare=saved&&!!payload&&approved===payload;
 function reset(){setApproved('');setNotice('');}
 async function copy(){if(!canShare||!result.context)return;const receipt=createAIReceipt(project,result.context);try{await navigator.clipboard.writeText(payload);onReceipt(receipt);setNotice('Copied the reviewed context. Paste it only where you intend to share it.');}catch{setNotice('Clipboard unavailable. Use Download context and copy the saved file manually.');}}
 return <div ref={box} className="pages-panel ai-context-panel" role="dialog" aria-modal="true" aria-label="AI context workspace" onKeyDown={e=>{if(e.key==='Escape')onClose();}} {...newFeature('0.2.0','0.2.2','0.2.3','0.2.4')}>
 <div className="pages-panel-head"><div><h2>AI context workspace</h2><p className="muted">Prepare a minimal context for manual or optional local AI collaboration. No account required.</p></div><div className="inline-options"><button className="secondary" onClick={onReset} title="Revoke all approved contexts, discard staged suggestions and cancel pending local AI. Website edits stay unchanged." {...newFeature('0.2.4')}>Reset AI session</button><button className="secondary" onClick={onClose}>Close</button></div></div>
 {sessionReset&&<p role="status" className="ai-session-reset" {...newFeature('0.2.4')}>AI session reset. Previous context approvals were revoked. Website edits were not changed.</p>}
 <div className="ai-context-grid"><section className="ai-context-settings">
 <label>Context scope<select aria-label="Context scope" value={scope} onChange={e=>{setScope(e.target.value as ContextScope);reset();}} {...newFeature('0.2.0')}><option value="selection">Selected component (visible subtree)</option><option value="page">Active page / layout</option><option value="project">Project (visible components)</option></select></label>
 {scope==='selection'&&<label>Context component<select aria-label="Context component" value={selection} onChange={e=>{setSelection(e.target.value);reset();}}><option value="">Choose a visible component</option>{choices.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>}
 <label>Design goal<select aria-label="Design goal" value={goal} onChange={e=>{setGoal(e.target.value as ContextGoal);reset();}}>{contextGoals.map(g=><option key={g} value={g}>{({ 'improve-layout':'Improve layout','improve-readability':'Improve readability','review-accessibility':'Review accessibility','review-structure':'Review structure'})[g]}</option>)}</select></label>
 <label className="ai-context-check"><input type="checkbox" checked={includeCopy} onChange={e=>{setIncludeCopy(e.target.checked);reset();}}/> Include reviewed public copy (optional)</label>
 <p className="muted">By default all authored copy is replaced by placeholders. Hidden layers, media, fonts, raw IDs, project/page metadata, URL fields, account settings and destinations are omitted. Optional public copy also withholds known project identity or metadata when repeated in visible fields. Other private names or unidentified secrets can still remain. Review the exact payload before sharing.</p>
 <p className="muted">No project files, image bytes or credentials are shared. Suggestion import validates approved local contexts. Review every change, then explicitly apply only approved suggestions.</p>
 {!saved&&<p className="warning" role="alert">Wait for the draft to save successfully before sharing context.</p>}
 </section><section className="ai-context-review">
 <div className="section-title"><h3>Exact payload review</h3><div className="inline-options"><button className={format==='text'?'primary':'secondary'} aria-pressed={format==='text'} onClick={()=>{setFormat('text');reset();}}>Text</button><button className={format==='json'?'primary':'secondary'} aria-pressed={format==='json'} onClick={()=>{setFormat('json');reset();}}>JSON</button></div></div>
 {result.error&&<p className="warning" role="alert">{result.error}</p>}
 {result.context&&<p className="muted">{result.context.nodeCount} components · {new TextEncoder().encode(payload).length.toLocaleString()} bytes · {result.context.redactedFields} copy fields omitted · saved revision {project.updated}</p>}
 <textarea readOnly aria-label="Exact context payload" value={payload} spellCheck={false} {...newFeature('0.2.0')}/>
 <label className="ai-context-check"><input type="checkbox" disabled={!payload||!saved} checked={!!payload&&approved===payload&&saved} onChange={e=>{setApproved(e.target.checked?payload:'');setNotice('');}}/> I reviewed this exact context and approve sharing it manually.</label>
 <div className="inline-options"><button className="secondary" disabled={!canShare} onClick={()=>void copy()} {...newFeature('0.2.0')}>Copy context</button><button className="primary" disabled={!canShare} onClick={()=>{if(!canShare||!result.context)return;download('mwb-ai-context.'+(format==='json'?'json':'txt'),payload,format==='json'?'application/json':'text/plain');onReceipt(createAIReceipt(project,result.context));setNotice('Downloaded the reviewed context. No network request was made.');}} {...newFeature('0.2.0')}>Download context</button></div>
 {notice&&<p role="status" className="muted">{notice}</p>}
 </section></div><LocalAIAdapter key={contextId+format} project={project} context={result.context} format={format} saved={saved} onResult={(raw,receipt)=>{onReceipt(receipt);setLocalResult({raw,key:crypto.randomUUID()});}}/><AISuggestionPanel key={localResult?.key??'manual'} initialRaw={localResult?.raw} project={project} saved={saved} receipts={receipts} onApply={onApply}/></div>;
}
