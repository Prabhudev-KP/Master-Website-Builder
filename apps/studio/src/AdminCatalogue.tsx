import {AdminAuditPanel} from './AdminAuditPanel.tsx';
import {recordAudit} from './adminAudit.ts';
import {useState} from 'react';
import {CatalogueImpactPanel,type CatalogueImpactActions} from './CatalogueImpactPanel.tsx';
import {CatalogueLifecycle} from './CatalogueLifecycle.tsx';
import {PluginRegistry} from './PluginRegistry.tsx';
import {presets} from '../../../packages/design/index.ts';
import {catalogueCategories,cataloguePreset,currentCatalogue,publishedCatalogue,readCatalogue,saveCatalogueRevision,type CatalogueDraft,type CatalogueRevision} from './adminCatalogue.ts';
import {mixLabels,mixSections,type MixSection} from './projects.ts';
import {selectOption} from './featureStore.ts';
import type {LocalPreset} from './featureStore.ts';
import {newFeature} from './releasePreview.ts';
const mark=()=>newFeature('0.3.0');
const initial=():CatalogueDraft=>({category:'Food & Hospitality',subtype:'',preset:'',sections:['header','hero','intro','footer'],options:{basket:false,message:false}});
export function AdminCatalogue({rows,error:onReadError,onSave,impactActions}:{rows:CatalogueRevision[];error:string;onSave:(rows:CatalogueRevision[])=>void;impactActions:CatalogueImpactActions}){
 const [draft,setDraft]=useState(initial),[editing,setEditing]=useState<string|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState('');
 function reset(){setDraft(initial());setEditing(null);}
 function edit(row:CatalogueRevision){setDraft({category:row.category,subtype:row.subtype,preset:row.preset,sections:[...row.sections],options:{...row.options},...(row.theme?{theme:structuredClone(row.theme)}:{})});setEditing(row.id);setError('');setNotice('');}
 function save(){try{const id=editing??crypto.randomUUID();const next=saveCatalogueRevision(localStorage,rows,draft,id);const saved=currentCatalogue(next).find(r=>r.id===id)!;const warning=recordAudit({action:'save-draft',target:id,version:saved.version});onSave(next);setNotice('Catalogue revision saved on this device.'+warning);setError('');reset();}catch(e){setError(e instanceof Error?e.message:'Unable to save catalogue');}}
 function option(key:'basket'|'message',checked:boolean){setDraft(d=>{const {basket,message}=selectOption({...d.options,destination:''},key,checked);return {...d,options:{basket,message}};});}
 function section(id:MixSection,checked:boolean){setDraft(d=>{const sections=checked?[...d.sections,id]:d.sections.filter(s=>s!==id);return {...d,sections,options:sections.includes('menu')?d.options:{basket:false,message:false}};});}
 return <section className="home-section admin-catalogue" aria-label="Catalogue administration" {...newFeature('0.3.0','0.3.1','0.3.2','0.3.3','0.3.4')}>
 <div className="section-title"><div><h1>Catalogue administration</h1><p className="muted">Save drafts, review synthetic previews, test and approve before publishing. Local workspace only.</p></div><span className="pill">{rows.length} revisions</span></div>
 {onReadError?<p role="alert" className="warning">Catalogue unavailable: {onReadError}. Stored data has not been overwritten.</p>:<div className="preset-store-grid">
 <div className="preset-form" {...mark()}><h2>{editing?'Create next revision':'Add subtype & preset'}</h2>
 <label>Category name<input list="admin-categories" value={draft.category} maxLength={80} onChange={e=>setDraft(d=>({...d,category:e.target.value}))}/></label><datalist id="admin-categories">{catalogueCategories(rows).map(c=><option key={c} value={c}/>)}</datalist>
 <label>Subtype name<input value={draft.subtype} maxLength={80} onChange={e=>setDraft(d=>({...d,subtype:e.target.value}))}/></label>
 <label>Starter preset name<input value={draft.preset} maxLength={80} onChange={e=>setDraft(d=>({...d,preset:e.target.value}))}/></label>
 <div className="pilot-choices">{mixSections.map(id=><label key={id}><input type="checkbox" checked={draft.sections.includes(id)} onChange={e=>section(id,e.target.checked)}/>{mixLabels[id]}</label>)}</div>
 <label className="feature-option"><input type="checkbox" checked={draft.options.basket} disabled={!draft.sections.includes('menu')} onChange={e=>option('basket',e.target.checked)}/>Shopping basket</label>
 <label className="feature-option"><input type="checkbox" checked={draft.options.message} disabled={!draft.sections.includes('menu')} onChange={e=>option('message',e.target.checked)}/>WhatsApp enquiry</label>
 {draft.theme&&<div className="feature-row" {...newFeature('0.3.1')}><strong>Registered theme: {presets[draft.theme.aesthetic].name}</strong><button className="secondary" onClick={()=>setDraft(d=>({...d,theme:undefined}))}>Remove theme</button></div>}
 <div className="home-actions"><button className="primary" type="button" disabled={!draft.category.trim()||!draft.subtype.trim()||!draft.preset.trim()} onClick={save}>{editing?'Save next revision':'Add catalogue subtype'}</button>{editing&&<button className="secondary" onClick={reset}>Cancel revision</button>}</div>
 {notice&&<p role="status">{notice}</p>}{error&&<p role="alert" className="warning">{error}</p>}
 </div><div className="preset-list"><h2>Catalogue revisions</h2>{!rows.length&&<p className="muted">No custom subtypes yet.</p>}{currentCatalogue(rows).map(row=><article className="feature-row" key={row.id} {...mark()}><strong>{row.category} / {row.subtype}</strong><small>{row.preset} · v{row.version}{row.theme?' · '+presets[row.theme.aesthetic].name:''}</small><small>{row.sections.map(s=>mixLabels[s]).join(' · ')||'Empty canvas'}</small><button className="secondary" onClick={()=>edit(row)}>Revise {row.subtype}</button><CatalogueLifecycle key={row.version} row={row} rows={rows} onSave={onSave}/><details {...newFeature('0.3.0','0.3.2','0.3.3')}><summary>Revision history</summary>{rows.filter(r=>r.id===row.id).map(r=><div key={r.version}><b>v{r.version} · {r.subtype}</b><small>{r.category} / {r.preset} · {r.sections.map(s=>mixLabels[s]).join(', ')||'Empty canvas'} · {r.options.message?'Basket + enquiry':r.options.basket?'Basket':'No ordering'}</small>{r.version!==row.version&&<CatalogueLifecycle row={r} rows={rows} onSave={onSave}/>}</div>)}</details></article>)}</div></div>}
 {!onReadError&&<CatalogueImpactPanel rows={rows} actions={impactActions}/>}
 <PluginRegistry onUse={configuration=>{setDraft(d=>({...d,...configuration,theme:configuration.theme}));setNotice('Registered configuration copied. Save the subtype to use it.');setError('');}}/>
 <AdminAuditPanel/>
 </section>;
}
export function CatalogueStarters({rows,query,onUse}:{rows:CatalogueRevision[];query:string;onUse:(p:LocalPreset)=>void}){
 const visible=publishedCatalogue(rows).filter(r=>[r.category,r.subtype,r.preset].join(' ').toLowerCase().includes(query.toLowerCase()));
 if(!visible.length)return null;
 return <section className="home-section" {...newFeature('0.3.0','0.3.2')}><h2>Local catalogue starters</h2><div className="catalogue-grid">{visible.map(r=><article className="feature-row" key={r.id} {...mark()}><strong>{r.subtype}</strong><small>{r.category} · {r.preset} · v{r.version}</small><button className="primary" onClick={()=>onUse(cataloguePreset(r))}>Use {r.subtype} starter</button></article>)}</div></section>;
}
export function loadCatalogue(){try{return {rows:readCatalogue(localStorage),error:''};}catch(e){return {rows:[] as CatalogueRevision[],error:e instanceof Error?e.message:'Storage unavailable'};}}
