import {useState} from 'react';
import {newFeature} from './releasePreview.ts';
import type {BuildAudit,AuditIssue} from '../../../packages/quality/index.ts';
export type PreviewMeasurement={key:string;width:number;scroll:number};
export function QualityPanel({audit,draft,measurement,onDownload}:{audit?:BuildAudit;draft:AuditIssue[];measurement?:PreviewMeasurement;onDownload:()=>void}){
 const [filter,setFilter]=useState('All findings');
 const kb=(n:number)=>(n/1024).toFixed(1)+' KiB';
 const issues=[...draft,...(audit?.issues??[])],errors=issues.filter(i=>i.level==='error').length;
 const filtered=issues.filter(i=>filter==='All findings'||(filter==='Blocking only'?i.level==='error':i.area===filter));
 return <section className="export-card quality-panel" {...newFeature('0.1.2','0.1.3')} aria-label="Build quality checks">
  <div className="section-title"><h2>Build quality checks</h2><span className={errors||!audit?'quality-error':'quality-pass'}>{errors?errors+' blocking':audit?'No blocking issues':'Build unavailable'}</span></div>
  {audit&&<div className="quality-metrics">{[['JavaScript · gzip',kb(audit.metrics.jsGzipBytes)],['CSS · gzip',kb(audit.metrics.cssGzipBytes)],['Media',kb(audit.metrics.mediaBytes)],['Total files',kb(audit.metrics.totalBytes)]].map(([label,value])=><div key={label}><small>{label}</small><b>{value}</b></div>)}</div>}
  {(['Links & assets','Accessibility','Content','Security','SEO','Performance'] as const).map(area=><div className="quality-line" key={area}><b>{area==='SEO'?'SEO & language':area==='Security'?'Generated security headers':area==='Content'?'Sample content':area}</b><span>{issues.some(i=>i.area===area)?'Review':audit?'Pass':'Not built'}</span></div>)}
  <div className="quality-line"><b>Responsive preview</b><span aria-live="polite">{measurement?(measurement.scroll<=measurement.width?'No overflow':'Horizontal overflow')+' · '+measurement.width+' px':audit?'Measuring…':'Not built'}</span></div>
  <div {...newFeature('0.1.3')}><label>Filter review findings<select aria-label="Filter review findings" value={filter} onChange={e=>setFilter(e.target.value)}>{['All findings','Blocking only','Links & assets','Accessibility','Content','Security','SEO','Performance'].map(f=><option key={f}>{f}</option>)}</select></label>
  <details open><summary>Review {filtered.length} findings</summary>{filtered.length?<ul className="quality-findings">{filtered.map((i,index)=><li key={index} className={i.level==='error'?'quality-error':'quality-warn'}><b>{i.level==='error'?'Blocking':'Review'} · {i.area}{i.page?' · '+i.page:''}</b><span>{i.message}</span></li>)}</ul>:<p className="muted">No findings in this filter.</p>}</details></div>
  {audit&&<details {...newFeature('0.1.3')}><summary>Page performance & responsive images</summary><p>{audit.metrics.responsiveVariants} exported smaller image variants</p>{audit.metrics.pages.map(p=><div className="quality-line" key={p.page}><b>{p.page}</b><span>{kb(p.htmlBytes)} HTML · {p.links} links · {p.images} images ({p.responsiveImages} responsive)</span></div>)}</details>}
  <button type="button" className="secondary full" onClick={onDownload} {...newFeature('0.1.3')}>Download quality report</button>
  <p className="muted">Static build checks and current preview width only. Sample detection is advisory. External links are not fetched. Performance sizes are not real-world load times. Keyboard and full accessibility audits require separate testing.</p>
 </section>;
}
