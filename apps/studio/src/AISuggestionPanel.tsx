import {useRef,useState} from 'react';
import {contextMaxBytes} from './aiContext.ts';
import {reviewSuggestions,type AIReceipt,type ValidatedSuggestion} from './aiSuggestions.ts';
import type {WorkspaceProject} from './projects.ts';
import {newFeature} from './releasePreview.ts';
type Decision='pending'|'approved'|'rejected';
function display(value:ValidatedSuggestion['before']){return value===null?'Not set (inherits default)':value===''?'(Empty text)':String(value);}
export function AISuggestionPanel({project,saved,receipts,onApply,initialRaw=''}:{initialRaw?:string;project:WorkspaceProject;saved:boolean;receipts:readonly AIReceipt[];onApply:(raw:string,token:string,approved:number[])=>number}){
 const [raw,setRaw]=useState(initialRaw),[error,setError]=useState(''),[validated,setValidated]=useState<{raw:string;revision:number;rows:ValidatedSuggestion[];token:string}>(),[loading,setLoading]=useState(false);
 const [decisions,setDecisions]=useState<Decision[]>([]),[notice,setNotice]=useState('');
 const generation=useRef(0),applying=useRef(false);
 function reset(value:string){generation.current++;setLoading(false);setRaw(value);setError('');setValidated(undefined);setDecisions([]);setNotice('');}
 async function load(file?:File){
  if(!file)return;const request=++generation.current;setLoading(true);setError('');setValidated(undefined);setRaw('');setDecisions([]);setNotice('');
  try{if(file.size>contextMaxBytes)throw Error('Suggestion file exceeds 64 KB.');const value=await file.text();if(request===generation.current)setRaw(value);}
  catch(e){if(request===generation.current)setError(e instanceof Error?e.message:'Unable to read the JSON file.');}
  finally{if(request===generation.current)setLoading(false);}
 }
 function validate(){if(!saved||loading)return;setError('');setNotice('');setValidated(undefined);setDecisions([]);try{const result=reviewSuggestions(project,raw,receipts);setValidated({raw,revision:project.updated,...result});setDecisions(result.rows.map(r=>r.before===r.after?'rejected':'pending'));}catch(e){setError(e instanceof Error?e.message:'Suggestion validation failed.');}}
 const current=saved&&validated?.raw===raw&&validated.revision===project.updated?validated:undefined;
 const approved=decisions.flatMap((d,i)=>d==='approved'?[i]:[]);
 function decide(i:number,value:Decision){setDecisions(previous=>previous.map((d,index)=>index===i?value:d));setError('');}
 function apply(){
  if(!current||!approved.length||decisions.includes('pending')||applying.current)return;
  applying.current=true;setError('');
  try{const count=onApply(raw,current.token,approved);reset('');setNotice(`${count} approved change${count===1?'':'s'} applied as one edit. Close this panel to view the canvas. Use the editor Undo button to reverse the entire edit. Saving uses the normal local draft workflow.`);}
  catch(e){setError(e instanceof Error?e.message:'Unable to apply suggestions.');}
  finally{applying.current=false;}
 }
 return <section className="ai-suggestion-panel" {...newFeature('0.2.1','0.2.2')}>
 <div className="section-title"><h3>Import AI suggestions</h3><span className="pill">Manual review</span></div>
 <p className="muted">Copy or download an approved context first, or obtain suggestions through the optional local adapter. Keep this editor session open while obtaining suggestions. Closing the context panel is safe; leaving the project or reloading clears its local context receipts. A changed draft or Reset AI session requires a fresh context.</p>
 <p className="muted">{receipts.filter(r=>r.projectId===project.id&&r.baseRevision===project.updated).length} approved context(s) for this revision. Suggestions change the website only when you explicitly apply them.</p>
 <label className="secondary import-button">Upload suggestion JSON<input aria-label="Upload suggestion JSON" type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];e.target.value='';void load(f);}}/></label>
 <label>Paste AI suggestion JSON<textarea aria-label="Paste AI suggestion JSON" value={raw} spellCheck={false} maxLength={contextMaxBytes+1} onChange={e=>reset(e.target.value)} {...newFeature('0.2.1')}/></label>
 <div className="inline-options"><button className="primary" disabled={!saved||!raw.trim()||loading} onClick={validate} {...newFeature('0.2.1','0.2.2')}>Validate suggestions</button><button className="secondary" disabled={!raw&&!error&&!loading&&!notice} onClick={()=>reset('')}>Clear</button></div>
 {error&&<p role="alert" className="warning">{error}</p>}
 {notice&&<p role="status" className="ai-validation-result" {...newFeature('0.2.2')}>{notice}</p>}
 {validated&&!current&&<p className="warning">Review expired or draft not saved. Validate again before applying.</p>}
 {current&&<div className="ai-validation-result" {...newFeature('0.2.2')}>
 <strong role="status">{current.rows.length} suggestion{current.rows.length===1?'':'s'} validated. No changes applied.</strong>
 <p className="muted">Compare actual stored values below. Changes may inherit responsive overrides. These values are local only and are not sent anywhere.</p>
 <div className="ai-diff-list">{current.rows.map(({change,target,before,after},i)=><article className="ai-diff-card" key={i}>
 <div className="section-title"><strong>{i+1}. {target.type} · {change.field}</strong><code>{target.alias}</code></div>
 <div className="ai-diff-values"><div><small>Before</small><div className="ai-diff-before">{display(before)}</div></div><div><small>After</small><div className="ai-diff-after">{display(after)}</div></div></div>
 {change.reason&&<p className="muted">Suggestion reason: {change.reason}</p>}
 {before===after?<span className="muted">Unchanged · skipped</span>:<div className="inline-options" role="group" aria-label={`Review change ${i+1}`}><button className={decisions[i]==='approved'?'primary':'secondary'} aria-pressed={decisions[i]==='approved'} onClick={()=>decide(i,'approved')}>✓ Approve</button><button className={decisions[i]==='rejected'?'primary':'secondary'} aria-pressed={decisions[i]==='rejected'} onClick={()=>decide(i,'rejected')}>× Reject</button><span className="muted">{decisions[i]}</span></div>}
 </article>)}</div>
 <div className="inline-options ai-review-actions"><button className="secondary" onClick={()=>setDecisions(current.rows.map(r=>r.before===r.after?'rejected':'approved'))}>Approve all changed</button><button className="secondary" onClick={()=>setDecisions(current.rows.map(()=> 'rejected'))}>Reject all</button><button className="primary" disabled={!approved.length||decisions.includes('pending')} onClick={apply}>Apply {approved.length} approved change{approved.length===1?'':'s'}</button></div>
 <p className="muted">{approved.length} approved · {decisions.filter(d=>d==='rejected').length} rejected or unchanged · {decisions.filter(d=>d==='pending').length} pending. Applying creates one undoable editor transaction.</p>
 </div>}
 </section>;
}
