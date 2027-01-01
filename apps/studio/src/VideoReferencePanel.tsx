import {useEffect,useRef,useState,type Dispatch,type SetStateAction} from 'react';
import {captureManualVideoFrame,offlineVideoExample,sampleLocalVideo,validateVideoFile} from './videoReference.ts';
import {removeVideoReview,reviewVideoFrame,timestamp,videoLimits,videoPatterns,type ReviewConfidence,type VideoPattern,type VideoSession} from '../../../packages/reference/video.ts';
import {newFeature} from './releasePreview.ts';
const mark=()=>newFeature('0.4.2');
const patternLabels:Record<VideoPattern,string>={unknown:'Unknown / other',header:'Header / navigation',hero:'Hero',intro:'Introduction',feature:'Features / cards',faq:'FAQ',cta:'Call to action',footer:'Footer'};
export function VideoReferencePanel({session,onSession}:{session:VideoSession|null;onSession:Dispatch<SetStateAction<VideoSession|null>>}){
 const [file,setFile]=useState<File|null>(null),[url,setUrl]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState(''),[manualSeconds,setManualSeconds]=useState('');
 const active=useRef<AbortController|null>(null),objectURL=useRef(''),job=useRef(0);
 function release(){active.current?.abort();active.current=null;if(objectURL.current){URL.revokeObjectURL(objectURL.current);objectURL.current='';}job.current++;}
 useEffect(()=>()=>release(),[]);
 function clear(){release();setFile(null);setUrl('');setBusy(false);setStatus('');setError('');setManualSeconds('');onSession(null);}
 async function choose(next:File|undefined){
  if(!next)return;clear();const current=job.current;setBusy(true);
  try{await validateVideoFile(next);if(job.current!==current)return;const blob=URL.createObjectURL(next);objectURL.current=blob;setUrl(blob);setFile(next);}
  catch(e){if(job.current===current)setError(e instanceof Error?e.message:'Video file is invalid.');}
  finally{if(job.current===current)setBusy(false);}
 }
 async function analyze(){
  if(!file||!url||active.current)return;
  const controller=new AbortController();active.current=controller;setBusy(true);setError('');setStatus('Reading video metadata…');onSession(null);
  try{const result=await sampleLocalVideo(file,url,controller.signal,(done,total)=>{if(active.current===controller)setStatus('Sampling frame '+done+' of '+total+'…');});if(active.current===controller&&!controller.signal.aborted){onSession(result);setStatus('Timestamped frames ready for review.');}}
  catch(e){if(active.current===controller)setError(controller.signal.aborted?'Video analysis cancelled.':e instanceof Error?e.message:'Video analysis failed.');}
  finally{if(active.current===controller){active.current=null;setBusy(false);}}
 }
 async function captureManual(){
  if(!session||session.report.source.intake!=='file'||!url||!manualSeconds.trim()||active.current)return;
  const ms=Math.round(Number(manualSeconds)*1000);
  if(!Number.isSafeInteger(ms)||ms<0||ms>=session.report.source.durationMs){setError('Enter an in-range time in seconds.');return;}
  const controller=new AbortController();active.current=controller;setBusy(true);setError('');setStatus('Capturing selected timestamp…');
  try{const result=await captureManualVideoFrame(session,url,ms,controller.signal);if(active.current===controller&&!controller.signal.aborted){onSession(current=>current?.sessionId===result.sessionId?{...result,report:{...result.report,frames:result.report.frames.map(f=>({...f,review:current.report.frames.find(old=>old.id===f.id)?.review??null}))}}:current);setManualSeconds('');setStatus('Manual timestamp captured.');}}
  catch(e){if(active.current===controller)setError(controller.signal.aborted?'Video analysis cancelled.':e instanceof Error?e.message:'Frame capture failed.');}
  finally{if(active.current===controller){active.current=null;setBusy(false);}}
 }
 return <div className="reference-video-panel" {...mark()}>
 <p className="muted">Select a local recording you have permission to inspect. The browser samples still frames locally; nothing is transmitted or stored. Review visible content manually rather than guessing behaviour.</p>
 <label className="secondary import-button">Choose video recording<input aria-label="Choose video recording" type="file" accept=".mp4,.mov,.m4v,.webm,.ogv,.ogg,video/mp4,video/webm,video/ogg,video/quicktime" disabled={busy} onChange={e=>{void choose(e.target.files?.[0]);e.target.value='';}}/></label>
 {file&&<div className="reference-provenance"><strong>{file.name}</strong><small>{(file.size/1_000_000).toFixed(2)} MB · local file</small></div>}
 <div className="home-actions"><button className="primary" disabled={!file||busy} onClick={()=>void analyze()} {...mark()}>Analyze video frames</button><button className="secondary" disabled={!active.current||!busy} onClick={()=>active.current?.abort()}>Cancel video analysis</button></div>
 <div className="home-actions"><button className="secondary" disabled={busy} onClick={()=>{clear();onSession(offlineVideoExample());}} {...mark()}>Try offline video example</button><button className="secondary" onClick={clear}>Clear video & report</button></div>
 {session?.report.source.intake==='file'&&<div className="reference-video-manual" {...mark()}><h3>Capture a missing state</h3><p className="muted">Choose a timestamp between 0 and {(session.report.source.durationMs/1000).toFixed(3)} seconds. Up to four extra still frames.</p><label>Time in seconds<input type="number" min={0} max={session.report.source.durationMs/1000} step="0.001" aria-label="Manual video timestamp" value={manualSeconds} disabled={busy} onChange={e=>setManualSeconds(e.target.value)}/></label><button className="secondary" disabled={busy||!manualSeconds.trim()||session.report.frames.filter(f=>f.origin==='manual').length>=videoLimits.manual} onClick={()=>void captureManual()}>Capture timestamp</button></div>}
 {status&&<p role="status">{status}</p>}{error&&<p role="alert" className="warning">{error}</p>}
 <small className="muted">100 MB · 0.5 s–5 min · up to 24 samples + 4 manual frames · browser-supported codecs only · no audio analysis.</small>
 </div>;
}
export function VideoReportView({session,onSession,downloadReport}:{session:VideoSession;onSession:(value:VideoSession)=>void;downloadReport:(name:string,data:string)=>void}){
 const {report,thumbnails}=session;
 const [selected,setSelected]=useState(report.frames[0]?.id??''),[pattern,setPattern]=useState<VideoPattern>('unknown'),[confidence,setConfidence]=useState<ReviewConfidence>('uncertain'),[note,setNote]=useState(''),[error,setError]=useState('');
 const frame=report.frames.find(row=>row.id===selected)??report.frames[0]!;
 function choose(id:string){const found=report.frames.find(f=>f.id===id);if(!found)return;setSelected(id);setPattern(found.review?.pattern??'unknown');setConfidence(found.review?.confidence??'uncertain');setNote(found.review?.note??'');setError('');}
 function save(){try{onSession({...session,report:reviewVideoFrame(report,frame.id,pattern,confidence,note)});setError('');}catch(e){setError(e instanceof Error?e.message:'Review could not be saved.');}}
 return <div className="reference-video-report" {...mark()}>
 <div className="reference-provenance"><strong>{report.source.name}</strong><small>{report.source.intake==='example'?'Synthetic offline example — no video file':report.source.width+' × '+report.source.height+' · '+(report.source.bytes/1_000_000).toFixed(2)+' MB'} · {timestamp(report.source.durationMs)}</small></div>
 <p role="status"><strong>{report.frames.length}</strong> timestamped frames · {report.frames.filter(f=>f.review!==null).length} reviewed · {report.frames.filter(f=>f.change==='changed').length} detected pixel changes</p>
 <div className="reference-video-frames" aria-label="Timestamped video frames">{report.frames.map(f=><button type="button" key={f.id} className={'reference-frame '+(f.id===frame.id?'selected':'')} aria-pressed={f.id===frame.id} aria-label={'Review frame '+timestamp(f.timeMs)} onClick={()=>choose(f.id)}><img alt="" src={thumbnails[f.id]}/><strong>{timestamp(f.timeMs)}</strong><small>{f.change==='initial'?'First sample':f.change==='manual'?'Manual capture':f.change==='changed'?'Pixel change':'Similar frame'}{f.review?' · Reviewed':''}</small></button>)}</div>
 <div className="reference-frame-review" {...mark()}><h3>Review frame at {timestamp(frame.timeMs)}</h3>
 <img className="reference-frame-large" src={thumbnails[frame.id]} alt={'Sampled visual evidence at '+timestamp(frame.timeMs)}/>
 <small>{frame.group===null?'Additional manual evidence':'Similarity group '+frame.group}{frame.difference===null?'':' · '+Math.round(frame.difference*100)+'% normalized pixel difference'} · Not a confirmed interaction or scene transition.</small>
 <label>Visible section<select aria-label="Visible video section" value={pattern} onChange={e=>setPattern(e.target.value as VideoPattern)}>{videoPatterns.map(p=><option key={p} value={p}>{patternLabels[p]}</option>)}</select></label>
 <label>Evidence confidence<select aria-label="Video evidence confidence" value={confidence} onChange={e=>setConfidence(e.target.value as ReviewConfidence)}><option value="uncertain">Uncertain / not verified</option><option value="observed">I can see this on the frame</option></select></label>
 <label>Visual evidence note<textarea aria-label="Video evidence note" rows={3} maxLength={300} value={note} onChange={e=>setNote(e.target.value)} placeholder="Describe visible elements only (e.g. navigation links, headline and action button)."/></label>
 <div className="home-actions"><button className="primary" onClick={save}>Save frame review</button><button className="secondary" disabled={!frame.review} onClick={()=>{onSession({...session,report:removeVideoReview(report,frame.id)});setPattern('unknown');setConfidence('uncertain');setNote('');setError('');}}>Remove frame review</button></div>
 {frame.review&&<p role="status">Saved review: {patternLabels[frame.review.pattern]} · {frame.review.confidence==='observed'?'User-observed':'Uncertain'}{frame.review.note?' · '+frame.review.note:''}</p>}
 {error&&<p role="alert" className="warning">{error}</p>}</div>
 <h3>Limits & missing evidence</h3><ul>{report.limitations.map(t=><li key={t}>{t}</li>)}</ul>
 <button className="secondary" onClick={()=>downloadReport('mwb-video-reference-report.json',JSON.stringify(report,null,2))}>Download video report JSON</button><small className="muted">No original video or thumbnail embedded in the report. Notes may contain visible text; review before sharing.</small>
 </div>;
}
