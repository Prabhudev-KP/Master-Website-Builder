import {useMemo,useState} from 'react';
import {newFeature} from './releasePreview.ts';
import {defaultExportOptions,mixLabels,mixSections,type ExportOptions,type MixSection,type WorkspaceProject} from './projects.ts';
import {featurePlan,hasVisibleMenu,selectOption,starterProject,effectiveStarterOptions,readLocalPresets,writeLocalPresets,type LocalPreset} from './featureStore.ts';

export function FeatureOptions({options,hasMenu,onChange}:{options:ExportOptions;hasMenu:boolean;onChange:(o:ExportOptions)=>void}){
 return <div {...newFeature('0.1.1')}>
  <label className="feature-option"><input type="checkbox" checked={options.basket} disabled={!hasMenu&&!options.basket} onChange={e=>onChange(selectOption(options,'basket',e.target.checked))}/><span><b>Shopping basket</b><small>Free · local quantities and totals. Requires a menu.</small></span></label>
  <label className="feature-option"><input type="checkbox" checked={options.message} disabled={!hasMenu&&!options.message} onChange={e=>onChange(selectOption(options,'message',e.target.checked))}/><span><b>WhatsApp enquiry</b><small>Free handoff · requires basket. No payment or confirmed order.</small></span></label>
  {!hasMenu&&<p className="muted">Add a visible menu to enable ordering features.</p>}
 </div>;
}
export function FeaturePlan({project,options}:{project:WorkspaceProject;options:ExportOptions}){
 const [expanded,setExpanded]=useState(false);
 const result=useMemo(()=>{try{return {rows:featurePlan(project,options),error:''};}catch(e){return {rows:[],error:e instanceof Error?e.message:'Could not resolve capabilities'};}},[project,options]);
 return <div className="feature-plan" {...newFeature('0.1.1')}><button type="button" className="secondary full" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>Capability details <span>{expanded?'−':'+'}</span></button>
 {result.error&&<p role="alert" className="warning">{result.error}</p>}
 {expanded&&<div className="feature-rows">{result.rows.map(({feature:f,selected,required,reasons})=><article key={f.id} className="feature-row" {...newFeature('0.1.1')}><div className="section-title"><strong>{f.label}</strong><span className="pill">{!f.available?'Unavailable':selected?required?'Required':'Selected':'Not selected'}</span></div><small>{f.cost==='provider'?'External provider · cost not configured':'Free · no paid integration'}{f.id==='order.message'?' · external message handoff only':''}</small>{f.requires.length>0&&<small>Requires: {f.requires.join(', ')}</small>}{f.conflicts.length>0&&<small>Conflicts: {f.conflicts.join(', ')}</small>}{!f.available&&<small>Incompatible with current static target; no provider connected.</small>}{selected&&<small>{reasons.join(' · ')}</small>}</article>)}</div>}
 </div>;
}
export function LocalPresetStore({onUse}:{onUse:(p:LocalPreset)=>void}){
 const [initial]=useState(()=>{try{return {presets:readLocalPresets(localStorage),error:''};}catch(e){return {presets:[] as LocalPreset[],error:e instanceof Error?e.message:'Preset storage unavailable'};}});
 const [presets,setPresets]=useState(initial.presets),readError=initial.error;
 const [editing,setEditing]=useState<string|null>(null),[name,setName]=useState(''),[sections,setSections]=useState<MixSection[]>(['header','hero','intro','footer']),[options,setOptions]=useState<ExportOptions>({...defaultExportOptions}),[message,setMessage]=useState(''),[error,setError]=useState(''),[deleting,setDeleting]=useState<string|null>(null);
 const project=useMemo(()=>starterProject('mix',sections,options),[sections,options]);
 function reset(){setEditing(null);setName('');setSections(['header','hero','intro','footer']);setOptions({...defaultExportOptions});setDeleting(null);}
 function edit(p:LocalPreset){setEditing(p.id);setName(p.name);setSections([...p.sections]);setOptions({...p.options,destination:''});setMessage('');setError('');}
 function commit(next:LocalPreset[],notice:string){try{setPresets(writeLocalPresets(localStorage,presets,next));setMessage(notice);setError('');reset();}catch(e){setError(e instanceof Error?e.message:'Unable to save preset');}}
 function save(){const value={id:editing??crypto.randomUUID(),name,sections,options:{basket:options.basket,message:options.message}};commit(editing?presets.map(p=>p.id===editing?value:p):[...presets,value],editing?'Preset updated. Existing projects are unchanged.':'Preset saved on this device.');}
 return <section id="feature-store" className="home-section preset-store" {...newFeature('0.1.1')} aria-label="Feature Store and local presets"><div className="section-title"><div><h2>Feature Store & local presets</h2><p className="muted">Compose a reusable starting point without storing brand or contact details.</p></div><span className="pill">Local only</span></div>
 {readError?<p role="alert" className="warning">Preset storage unavailable: {readError}. Existing stored data is not overwritten.</p>:<>
 <div className="preset-store-grid"><div className="preset-form"><h3>{editing?'Edit preset':'Create preset'}</h3><label>Preset name<input aria-label="Preset name" value={name} maxLength={80} onChange={e=>setName(e.target.value)} placeholder="e.g. Café with enquiry"/></label>
 <div className="pilot-choices">{mixSections.map(id=><label key={id} {...newFeature('0.1.1')}><input type="checkbox" checked={sections.includes(id)} onChange={e=>{const next=e.target.checked?[...sections,id]:sections.filter(x=>x!==id);setSections(next);setOptions(o=>effectiveStarterOptions(o,next.includes('menu')));}}/>{mixLabels[id]}</label>)}</div>
 <FeatureOptions options={options} hasMenu={hasVisibleMenu(project)} onChange={setOptions}/><FeaturePlan project={project} options={options}/>
 <div className="home-actions"><button type="button" className="primary" disabled={!name.trim()} onClick={save}>Save preset</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel edit</button>}</div></div>
 <div className="preset-list"><h3>Your saved presets</h3>{!presets.length&&<p className="muted">No local presets yet.</p>}{presets.map(p=><article className="feature-row" key={p.id}><strong>{p.name}</strong><small>{p.sections.map(s=>mixLabels[s]).join(' · ')||'Empty canvas'}</small><small>{p.options.message?'Basket + message enquiry':p.options.basket?'Shopping basket':'No optional ordering'}</small><div className="home-actions"><button type="button" className="primary" onClick={()=>onUse(p)}>Use {p.name}</button><button type="button" className="secondary" onClick={()=>edit(p)}>Edit {p.name}</button><button type="button" className="secondary" onClick={()=>setDeleting(p.id)}>Delete {p.name}</button></div>{deleting===p.id&&<div className="home-actions"><button type="button" className="danger" onClick={()=>commit(presets.filter(x=>x.id!==p.id),'Preset deleted. Existing projects are unchanged.')}>Confirm preset deletion</button><button type="button" className="secondary" onClick={()=>setDeleting(null)}>Cancel deletion</button></div>}</article>)}</div></div>
 {message&&<p role="status">{message}</p>}{error&&<p role="alert" className="warning">{error}</p>}</>}
 </section>;
}
