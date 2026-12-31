import {newFeature} from './releasePreview.ts';
import type {BuildAudit} from '../../../packages/quality/index.ts';
export type PreviewMeasurement={key:string;width:number;scroll:number};
export function QualityPanel({audit,measurement,onDownload}:{audit:BuildAudit;measurement?:PreviewMeasurement;onDownload:()=>void}){
 const kb=(n:number)=>(n/1024).toFixed(1)+' KiB';
 return <section className="export-card quality-panel" {...newFeature('0.1.2')} aria-label="Build quality checks">
  <div className="section-title"><h2>Build quality checks</h2><span className={audit.errors?'quality-error':'quality-pass'}>{audit.errors?audit.errors+' blocking': 'No blocking issues'}</span></div>
  <div className="quality-metrics">{[['JavaScript · gzip',kb(audit.metrics.jsGzipBytes)],['CSS · gzip',kb(audit.metrics.cssGzipBytes)],['Media',kb(audit.metrics.mediaBytes)],['Total files',kb(audit.metrics.totalBytes)]].map(([label,value])=><div key={label}><small>{label}</small><b>{value}</b></div>)}</div>
  <div className="quality-line"><b>Links & assets</b><span>{audit.issues.filter(i=>i.area==='Links & assets').length===0?'Pass':'Review'}</span></div>
  <div className="quality-line"><b>Generated security headers</b><span>{audit.issues.filter(i=>i.area==='Security').length===0?'Pass':'Review'}</span></div>
  <div className="quality-line" {...newFeature('0.1.2')}><b>SEO & language</b><span>{audit.issues.some(i=>i.area==='SEO')?'Review':'Pass'}</span></div>
  <div className="quality-line"><b>Responsive preview</b><span aria-live="polite">{measurement?(measurement.scroll<=measurement.width?'No overflow':'Horizontal overflow')+' · '+measurement.width+' px':'Measuring…'}</span></div>
  <div className="quality-line"><b>Accessibility & performance</b><span>{audit.warnings} warnings</span></div>
  {!!audit.issues.length&&<details open><summary>Review {audit.issues.length} findings</summary><ul className="quality-findings">{audit.issues.map((i,index)=><li key={index} className={i.level==='error'?'quality-error':'quality-warn'}><b>{i.level==='error'?'Blocking':'Review'} · {i.area}{i.page?' · '+i.page:''}</b><span>{i.message}</span></li>)}</ul></details>}
  <button type="button" className="secondary full" onClick={onDownload}>Download quality report</button>
  <p className="muted">Static build checks and current preview width only. Warnings are advisory; blocking file/security issues prevent ZIP export. Actual hosting headers, keyboard journeys and full accessibility/performance audits require separate testing.</p>
 </section>;
}
