import {DeploymentPanel} from './DeploymentPanel.tsx';
import {buildSourceArchive} from './sourceArchive.ts';
import {FeatureOptions,FeaturePlan} from './FeatureStore.tsx';
import {newFeature} from './releasePreview.ts';
import {walkTrial} from './trial.ts';
import {reviewDraft} from './review.ts';
import {auditBuild} from '../../../packages/quality/index.ts';
import {QualityPanel,type PreviewMeasurement} from './QualityPanel.tsx';
import {useMemo,useState,useRef,useEffect} from 'react';
import {renderStatic} from '../../../packages/export-static/render.ts';
import {resolveFeatures} from '../../../packages/resolver/index.ts';
import {toPortable,buildWebsite,previewHTML} from './portable.ts';
import type {WorkspaceProject,ExportOptions} from './projects.ts';
import {pageList} from './pages.ts';
import type {Project} from '../../../packages/schema/index.ts';
export function download(name:string,data:string|Uint8Array,type:string){
  const blob=new Blob([typeof data==='string'?data:Uint8Array.from(data)],{type});
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'website';
export function ExportPanel({project,options,onChange,onClose}:{project:WorkspaceProject;options:ExportOptions;onChange:(v:ExportOptions)=>void;onClose:()=>void}){
  const dialog=useRef<HTMLDivElement>(null);
  useEffect(()=>{const previous=document.activeElement as HTMLElement|null;dialog.current?.querySelector('button')?.focus();return ()=>{previous?.focus();};},[]);
  const [viewport,setViewport]=useState<'desktop'|'tablet'|'mobile'|'narrow'>('desktop'),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
  const [measurement,setMeasurement]=useState<PreviewMeasurement>();
  const [pageId,setPageId]=useState('home');const [anchor,setAnchor]=useState('');const iframe=useRef<HTMLIFrameElement>(null);
  const hasMenu=pageList(project).some(p=>walkTrial(p.data.content,true).some(n=>n.type==='Menu'));
  const result=useMemo(()=>{
    let p:Project|undefined;
    try{
      p=toPortable(project,options);
      const features=resolveFeatures(p).selected;
      const rendered=renderStatic(p);
      return {p,features,rendered,audit:auditBuild(p,rendered),error:''};
    }catch(e){return {p,error:e instanceof Error?e.message:'Unable to build this project'};}
  },[project,options]);
  const probeKey=pageId+':'+project.updated+':'+Number(options.basket)+':'+Number(options.message)+':'+options.destination;
  const html=useMemo(()=>result.p&&result.rendered?previewHTML(result.p,pageId,anchor,result.rendered,probeKey):undefined,[result,pageId,anchor,probeKey]);
  const draft=useMemo(()=>reviewDraft(project),[project]);
  const blocking=!!result.error||!!result.audit?.errors;
  useEffect(()=>{const listener=(e:MessageEvent)=>{
    if(e.source!==iframe.current?.contentWindow||e.origin!=='null')return;
    if(e.data?.type==='mwb-preview-page'&&pageList(project).some(p=>p.id===e.data.id)){setAnchor(typeof e.data.anchor==='string'?e.data.anchor:'');setPageId(e.data.id);}
    if(e.data?.type==='mwb-preview-quality'&&e.data.key===probeKey&&Number.isInteger(e.data.width)&&Number.isInteger(e.data.scroll)&&e.data.width>0&&e.data.width<=10000&&e.data.scroll>=e.data.width&&e.data.scroll<=1000000)setMeasurement({key:probeKey,width:e.data.width,scroll:e.data.scroll});
  };window.addEventListener('message',listener);return ()=>window.removeEventListener('message',listener);},[project,probeKey]);
  const files=result.rendered?[...result.rendered.files,...result.rendered.binaryFiles].sort(([a],[b])=>a.localeCompare(b)):[];
  async function handleExport(kind:'zip'|'manifest'|'source'){
    if(kind!=='source'&&(!result.p||blocking))return;
    setBusy(true);setNotice('');
    try{const name=slug(project.brand.name);if(kind==='source'){download(name+'-source.zip',await buildSourceArchive({...project,exportOptions:options}),'application/zip');setNotice('Editable source archive prepared.');return;}const built=await buildWebsite(result.p!);
      if(kind==='zip')download(name+'-website.zip',built.zip,'application/zip');
      else download(name+'-manifest.json',JSON.stringify(built.manifest,null,2),'application/json');
      setNotice('Download prepared successfully.');
    }catch(e){setNotice(e instanceof Error?e.message:'Export failed');}finally{setBusy(false);}
  }
  return <div ref={dialog} className="export-overlay" onKeyDown={e=>{if(e.key==='Escape')onClose();}} role="dialog" aria-modal="true" aria-label="Website export"><div className="export-head"><div><button className="back" onClick={onClose}>← Back to editor</button><h1>Review & export</h1><p className="muted">Generate a standalone website from your current draft.</p></div><span className="pill">Static HTML / CSS / JS</span></div>
  <div className="export-grid"><aside className="export-side"><section className="export-card" {...newFeature('0.1.1')}><h2>Optional functionality</h2><p className="muted">Only selected features and their required dependencies are exported.</p>
  <FeatureOptions options={options} hasMenu={hasMenu} onChange={onChange}/>
  <FeaturePlan project={project} options={options}/>
  {options.message&&<label className="destination">Destination number<input aria-label="WhatsApp destination" placeholder="919876543210" inputMode="numeric" maxLength={15} value={options.destination} onChange={e=>onChange({...options,destination:e.target.value.replace(/\D/g,'')})}/><small>International country code and number, digits only. Published in site source.</small></label>}
  {!hasMenu&&<p className="muted">No visible menu; ordering is omitted from this export.</p>}
  {result.features&&<div className="feature-tags">{result.features.map(f=><span key={f}>{f}</span>)}</div>}
  {result.error&&<p className="warning" role="alert">{result.error}</p>}
  </section><QualityPanel audit={result.audit} draft={draft} measurement={measurement?.key===probeKey?measurement:undefined} onDownload={()=>download(slug(project.brand.name)+'-quality.json',JSON.stringify({...(result.audit??{}),draftFindings:draft,buildError:result.error,previewMeasurement:measurement?.key===probeKey?measurement:undefined},null,2),'application/json')}/><section className="export-card" {...newFeature("0.1.4")}><h2>Export files</h2><ul className="file-list">{files.map(([path,content])=><li key={path}><code>{path}</code><small>{Math.ceil((typeof content==='string'?new TextEncoder().encode(content).length:content.byteLength)/102.4)/10} KB</small></li>)}</ul>
  <button className="primary full" disabled={busy||blocking} onClick={()=>void handleExport('zip')}>Download website ZIP <span>↓</span></button>
  <button className="secondary full" disabled={busy} onClick={()=>void handleExport('source')} {...newFeature("0.1.4")}>Download editable source ZIP <span>↓</span></button>
  <button className="secondary full" disabled={!result.p} onClick={()=>result.p&&download(slug(project.brand.name)+'-project.json',JSON.stringify(result.p,null,2),'application/json')}>Save editable project JSON <span>↓</span></button>
  <button className="secondary full" disabled={busy||blocking} onClick={()=>void handleExport('manifest')}>Download build report <span>↓</span></button>
  {notice&&<p role="status" className="muted">{notice}</p>}<p className="muted">Website ZIP contains deployable files only. Editable source ZIP preserves the full private draft for re-import, including incomplete settings. Hosting is a separate step.</p>
  </section><DeploymentPanel key={probeKey.split(':').slice(1).join(':')} project={result.p} blocked={blocking} download={download}/></aside><main className="export-card exported-preview"><div className="section-title"><div><h2>Generated website</h2><p className="muted">Interactive isolated preview. External enquiry links are disabled here.</p></div><div className="preview-switch"><select aria-label="Preview page" value={pageId} onChange={e=>{setAnchor('');setPageId(e.target.value);}}>{pageList(project).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select>{(['desktop','tablet','mobile','narrow'] as const).map(v=><button key={v} aria-pressed={viewport===v} className={viewport===v?'selected':''} onClick={()=>setViewport(v)}>{({desktop:'Desktop',tablet:'Tablet',mobile:'Mobile',narrow:'Narrow'})[v]}</button>)}</div></div>
  {html?<iframe ref={iframe} title="Generated website preview" sandbox="allow-scripts" srcDoc={html} style={{width:({desktop:'100%',tablet:'min(900px, 100%)',mobile:'min(390px, 100%)',narrow:'min(320px, 100%)'})[viewport]}}/>:<div className="export-empty">Resolve the export issue to preview your website.</div>}</main></div></div>;
}
