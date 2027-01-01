import {useRef,useState} from 'react';
import {analyzeReference,referenceLimit,type ReferenceKind,type ReferenceReport} from '../../../packages/reference/index.ts';
import {newFeature} from './releasePreview.ts';
import {download} from './ExportPanel.tsx';
import {URLReferencePanel} from './URLReferencePanel.tsx';
import {ReferenceBlueprintPanel} from './ReferenceBlueprintPanel.tsx';
import type {WorkspaceProject} from './projects.ts';
import {VideoReferencePanel,VideoReportView} from './VideoReferencePanel.tsx';
import type {VideoSession} from '../../../packages/reference/video.ts';
import type {URLReferenceReport} from '../../../packages/reference/url.ts';
const mark=()=>newFeature('0.4.0','0.4.1','0.4.2','0.4.3');
export function ReferenceLab({onCreate}:{onCreate:(project:WorkspaceProject)=>void}){
 const [kind,setKind]=useState<ReferenceKind|'url'|'video'>('html'),[source,setSource]=useState(''),[name,setName]=useState('Pasted reference'),[intake,setIntake]=useState<'paste'|'file'>('paste'),[report,setReport]=useState<ReferenceReport|URLReferenceReport|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const job=useRef(0);const [reportRevision,setReportRevision]=useState(0);const [videoSession,setVideoSession]=useState<VideoSession|null>(null);
 function clear(){job.current++;setSource('');setName('Pasted reference');setIntake('paste');setReport(null);setError('');setBusy(false);}
 async function load(file:File|undefined){
  if(!file)return;clear();const current=job.current;
  if(!/\.(html?|txt|md)$/i.test(file.name)||file.size>referenceLimit){setError('Choose an HTML, TXT or Markdown file up to 2.5 MB.');return;}
  setBusy(true);
  try{const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());if(job.current!==current)return;if(text.includes('\0'))throw Error('Choose a UTF-8 text file.');
   setSource(text);setName(file.name);setIntake('file');setKind(/\.html?$/i.test(file.name)?'html':'prose');
  }catch{if(job.current===current)setError('Could not read this file as UTF-8 text.');}finally{if(job.current===current)setBusy(false);}
 }
 function analyze(){if(kind==='url'||kind==='video')return;setError('');setReport(null);try{setReport(analyzeReference(kind,source,name,intake));setReportRevision(v=>v+1); }catch(e){setError(e instanceof Error?e.message:'Reference could not be analyzed.');}}
 return <section className="reference-lab" {...mark()}>
 <header className="reference-heading"><div><h1>Reference Lab</h1><p className="muted">Inspect the structure of HTML, a written brief, public URL or video recording before designing an original website.</p></div><span className="pill">Local analysis · v0.4.3</span></header>
 <div className="reference-grid">
 <section className="reference-card" {...mark()}><h2>Source</h2>
 <p className="muted">Only use references you have permission to analyze. Imported source is never executed or saved to your projects. URL mode requires an explicit local request.</p>
 <label>Reference type<select aria-label="Reference type" value={kind} onChange={e=>{job.current++;setBusy(false);setKind(e.target.value as ReferenceKind|'url'|'video');setReport(null);setVideoSession(null);setError('');}}><option value="html">HTML / single-file website</option><option value="prose">Text / written brief</option><option value="url" {...newFeature('0.4.1')}>Public website URL</option><option value="video" {...newFeature('0.4.2')}>Video recording</option></select></label>
 {kind==='video'?<VideoReferencePanel session={videoSession} onSession={setVideoSession}/>:kind==='url'?<URLReferencePanel onReport={value=>{setReport(value);setReportRevision(v=>v+1);}} onClear={()=>setReport(null)}/>:<>
 <label className="secondary import-button">Choose reference file<input aria-label="Choose reference file" type="file" accept=".html,.htm,.txt,.md,text/html,text/plain" onChange={e=>{void load(e.target.files?.[0]);e.target.value='';}}/></label>
 <label>Source name<input aria-label="Reference source name" maxLength={180} value={name} onChange={e=>{setName(e.target.value);setReport(null);}}/></label>
 <label>{kind==='html'?'Paste HTML source':'Paste written reference'}<textarea aria-label="Reference source" spellCheck={false} rows={14} disabled={busy} value={source} onChange={e=>{setSource(e.target.value);if(intake==='file'){setName('Edited: '+name);setIntake('paste');}setReport(null);setError('');}} placeholder={kind==='html'?'<header>…</header>\n<main>…</main>':'Hero, service cards, contact section…'}/></label>
 <div className="home-actions"><button className="primary" disabled={busy||!source.trim()} onClick={analyze}>Analyze reference</button><button className="secondary" onClick={clear}>Clear source & report</button></div>
 <small className="muted">Up to 2.5 MB · Session only · Leaving this page clears the reference.</small>
 {error&&<p role="alert" className="warning">{error}</p>}</>}
 </section>
 <section className="reference-card" {...mark()}><h2>Structure report</h2>
 {videoSession?<VideoReportView key={videoSession.sessionId} session={videoSession} onSession={setVideoSession}/>:report?<><div className="reference-provenance"><strong>{report.source.name}</strong><small>{report.source.kind.toUpperCase()} · {report.source.intake} · {report.source.lines} lines · {report.source.bytes.toLocaleString()} bytes</small></div>
 {'urlEvidence' in report&&<div className="reference-url-evidence" {...newFeature('0.4.1')}><h3>URL evidence</h3><span className="pill">{report.urlEvidence.mode==='offline-example'?'Synthetic offline example — no request':'Captured public HTML'}</span><dl><dt>Requested</dt><dd>{report.urlEvidence.requested}</dd><dt>Final page</dt><dd>{report.urlEvidence.final}</dd><dt>HTTP response</dt><dd>{report.urlEvidence.status} · {report.urlEvidence.contentType} · {report.urlEvidence.responseBytes.toLocaleString()} bytes</dd><dt>{report.urlEvidence.mode==='offline-example'?'Illustrative time':'Captured at (UTC)'}</dt><dd>{report.urlEvidence.capturedAt}</dd><dt>Redirects</dt><dd>{report.urlEvidence.redirects.length}</dd></dl>{report.urlEvidence.redirects.map((hop,i)=><p key={i}>{hop.status} · {hop.from} → {hop.to}</p>)}<p className="muted">HTML evidence only. Visual layout, computed styles, viewport variations and interaction states are not verified.</p></div>}
 <p role="status"><strong>{report.observations.length}</strong> observations · {report.ignored.activeContainers} excluded containers · {report.ignored.eventAttributes} event attributes ignored · {report.ignored.resourceAttributes} resource/style attributes ignored</p>
 <div className="reference-observations">{report.observations.map((row,i)=><article key={i} className="reference-observation"><div><strong>{row.pattern}</strong><span className={'reference-confidence '+row.confidence}>{row.confidence==='observed'?'Source marker':'Inferred'}</span></div><small>Line {row.line}</small><p>{row.evidence}</p><small>Proposal: {row.proposal}</small></article>)}</div>
 <h3>Limits & missing evidence</h3><ul>{report.limitations.map(limit=><li key={limit}>{limit}</li>)}</ul>
 <button className="secondary" onClick={()=>download('mwb-reference-report.json',JSON.stringify(report,null,2),'application/json')}>Download report JSON</button><p className="muted">Reports may contain source excerpts. Review before sharing. Select and explicitly approve original components below.</p></>:<div className="reference-empty"><strong>No reference analyzed</strong><p>Add a source and select Analyze reference to see source lines, detected sections and proposed blocks.</p></div>}
 </section></div>
 {videoSession?<ReferenceBlueprintPanel key={videoSession.sessionId+JSON.stringify(videoSession.report)} report={videoSession.report} onCreate={onCreate}/>:report?<ReferenceBlueprintPanel key={reportRevision} report={report} onCreate={onCreate}/>:null}
 </section>;
}
