import {useRef,useState} from 'react';
import {contextMaxBytes} from './aiContext.ts';
import {validateSuggestions,type AIReceipt,type ValidatedSuggestion} from './aiSuggestions.ts';
import type {WorkspaceProject} from './projects.ts';
import {newFeature} from './releasePreview.ts';
export function AISuggestionPanel({project,saved,receipts}:{project:WorkspaceProject;saved:boolean;receipts:readonly AIReceipt[]}){
 const [raw,setRaw]=useState(''),[error,setError]=useState(''),[validated,setValidated]=useState<{raw:string;revision:number;rows:ValidatedSuggestion[]}>(),[loading,setLoading]=useState(false);
 const generation=useRef(0);
 function reset(value:string){generation.current++;setLoading(false);setRaw(value);setError('');setValidated(undefined);}
 async function load(file?:File){
  if(!file)return;const request=++generation.current;setLoading(true);setError('');setValidated(undefined);setRaw('');
  try{if(file.size>contextMaxBytes)throw Error('Suggestion file exceeds 64 KB.');const value=await file.text();if(request===generation.current)setRaw(value);}
  catch(e){if(request===generation.current)setError(e instanceof Error?e.message:'Unable to read the JSON file.');}
  finally{if(request===generation.current)setLoading(false);}
 }
 function validate(){if(!saved||loading)return;setError('');setValidated(undefined);try{const result=validateSuggestions(project,raw,receipts);setValidated({raw,revision:project.updated,rows:result.resolved});}catch(e){setError(e instanceof Error?e.message:'Suggestion validation failed.');}}
 const current=saved&&validated?.raw===raw&&validated.revision===project.updated?validated:undefined;
 return <section className="ai-suggestion-panel" {...newFeature('0.2.1')}>
 <div className="section-title"><h3>Import AI suggestions</h3><span className="pill">Validation only</span></div>
 <p className="muted">Copy or download an approved context first. Keep this editor session open while obtaining suggestions. Closing the context panel is safe; leaving the project or reloading clears its local context receipts. A changed draft requires a fresh context.</p>
 <p className="muted">{receipts.filter(r=>r.projectId===project.id&&r.baseRevision===project.updated).length} approved context(s) for this revision. Suggestions never change the website in this release.</p>
 <label className="secondary import-button">Upload suggestion JSON<input aria-label="Upload suggestion JSON" type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];e.target.value='';void load(f);}}/></label>
 <label>Paste AI suggestion JSON<textarea aria-label="Paste AI suggestion JSON" value={raw} spellCheck={false} maxLength={contextMaxBytes+1} onChange={e=>reset(e.target.value)} {...newFeature('0.2.1')}/></label>
 <div className="inline-options"><button className="primary" disabled={!saved||!raw.trim()||loading} onClick={validate} {...newFeature('0.2.1')}>Validate suggestions</button><button className="secondary" disabled={!raw&&!error&&!loading} onClick={()=>reset('')}>Clear</button></div>
 {error&&<p role="alert" className="warning">{error}</p>}
 {current&&<div role="status" className="ai-validation-result"><strong>{current.rows.length} suggestion{current.rows.length===1?'':'s'} validated. No changes applied.</strong><ul>{current.rows.map(({change,target},i)=><li key={i}><code>{target.alias}</code> · {target.type} · {change.op==='setText'?'Text':'Style'}: {change.field}</li>)}</ul><p className="muted">Comparison, approval and applying changes arrive in the next release.</p></div>}
 </section>;
}
