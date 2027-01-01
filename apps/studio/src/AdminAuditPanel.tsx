import {useEffect,useState} from 'react';
import {adminAuditKey,auditActions,auditChanged,auditLimit,readAdminAudit,type AuditEvent} from './adminAudit.ts';
import {newFeature} from './releasePreview.ts';
import {download} from './ExportPanel.tsx';
const mark=()=>newFeature('0.3.4');
function load(){try{return {rows:readAdminAudit(localStorage),error:''};}catch(e){return {rows:[] as AuditEvent[],error:e instanceof Error?e.message:'Audit storage unavailable'};}}
export function AdminAuditPanel(){
 const [state,setState]=useState(load),[filter,setFilter]=useState('all'),[writeFailure,setWriteFailure]=useState(false);
 useEffect(()=>{function refresh(event:Event){if(event instanceof CustomEvent&&event.detail===false)setWriteFailure(true);setState(load());}
 function storage(e:StorageEvent){if(e.key===adminAuditKey||e.key===null)setState(load());}
 window.addEventListener(auditChanged,refresh);window.addEventListener('storage',storage);
 return()=>{window.removeEventListener(auditChanged,refresh);window.removeEventListener('storage',storage);};},[]);
 const visible=state.rows.filter(e=>filter==='all'||e.action===filter).slice().reverse();
 return <><details className="admin-audit" {...mark()}><summary>Administration audit trail</summary>
 <p className="muted">Successful local administration changes only. Latest {auditLimit} events; older records expire. This is a device history, not a tamper-proof or server-authenticated log.</p>
 {state.error?<p role="alert" className="warning">{state.error}</p>:<>
 <div className="home-actions"><label>Filter audit action<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All actions</option>{auditActions.map(a=><option key={a} value={a}>{a}</option>)}</select></label>
 <button className="secondary" onClick={()=>setState(load())}>Refresh audit</button>
 <button className="secondary" disabled={!state.rows.length} onClick={()=>download('mwb-administration-audit.json',JSON.stringify({schemaVersion:1,events:state.rows},null,2),'application/json')}>Export audit JSON</button></div>
 <p role="status">{visible.length} of {state.rows.length} recorded events</p>
 {visible.length?<div className="audit-events">{visible.map((e,i)=><article className="feature-row" key={i}><strong>{e.action} · v{e.version}</strong><small>{e.target}{e.sourceVersion!==undefined?' · from v'+e.sourceVersion:''}</small><time dateTime={e.time}>{new Date(e.time).toLocaleString()}</time></article>)}</div>:<p className="muted">No matching audit events.</p>}
 </>}
 </details>{writeFailure&&<p role="alert" className="warning">An administration change was saved without its audit record. Check available browser storage before continuing. Earlier records were not deliberately cleared.</p>}</>;
}
