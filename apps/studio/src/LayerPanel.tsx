import {useEffect,useRef,useState} from 'react';
import {groupSelection,layerEntries,toggleLayer,ungroup,canGroup} from './layers.ts';
import {moveSibling} from './projects.ts';
import {defaultGroup,groupModes,type GroupLayout} from '../../../packages/design/index.ts';
import type {TrialData} from './trial.ts';
export function LayerPanel({data,canGroupHere,onApply,onClose}:{data:TrialData;canGroupHere:boolean;onApply:(next:TrialData,lockToggle?:boolean)=>void;onClose:()=>void}){
 const dialog=useRef<HTMLDivElement>(null);useEffect(()=>{const prior=document.activeElement as HTMLElement|null;dialog.current?.querySelector('button')?.focus();return ()=>prior?.focus();},[]);
 const [selected,setSelected]=useState<string[]>([]),[mode,setMode]=useState<GroupLayout['mode']>('grid'),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const rows=layerEntries(data);
 function perform(fn:()=>TrialData,message:string,lockToggle=false){setError('');try{onApply(fn(),lockToggle);setNotice(message);setSelected([]);}catch(e){setError(e instanceof Error?e.message:'Unable to update layers');}}
 return <div ref={dialog} role="dialog" aria-modal="true" aria-label="Layers and layout" className="pages-panel layer-panel" onKeyDown={e=>{if(e.key==='Escape')onClose();}}>
 <div className="section-title"><div><h2>Layers & layout</h2><p className="muted">Manage this page's elements. Hidden layers are omitted from generated websites. Lock protects edits, movement and deletion.</p></div><button className="secondary" onClick={onClose}>Close</button></div>
 {canGroupHere&&<div className="layer-group-tools"><label>Group layout<select aria-label="Group layout" value={mode} onChange={e=>setMode(e.target.value as GroupLayout['mode'])}>{groupModes.map(m=><option value={m} key={m}>{m==='sidebar'?'Sidebar / dashboard':m}</option>)}</select></label><button className="primary" disabled={selected.length<2} onClick={()=>perform(()=>groupSelection(data,selected,{...defaultGroup,mode}),'Selected layers grouped.')}>Group selected</button><small>Select adjacent body layers at the top level.</small></div>}
 {rows.length===0&&<p className="muted">No layers yet. Add components in the editor.</p>}
 <div className="layer-list">{rows.map((r,i)=>{
  const b=r.block,locked=r.ancestorLocked||!!b.props.locked,hidden=r.ancestorHidden||!!b.props.hidden;
  const label=b.type+' '+(i+1);
  return <div key={r.id} className={'layer-row '+(hidden?'layer-hidden':'')} style={{paddingInlineStart:12+Math.min(r.depth,5)*16}}><div className="layer-name">
  {canGroupHere&&r.depth===0&&canGroup(b)&&<input type="checkbox" aria-label={'Select '+label} checked={selected.includes(r.id)} disabled={locked} onChange={e=>setSelected(v=>e.target.checked?[...v,r.id]:v.filter(x=>x!==r.id))}/>}<div><b>{label}</b><small>{'title'in b.props?b.props.title:'name'in b.props?b.props.name:'label'in b.props?b.props.label:b.type==='Group'?b.props.layout.mode:r.parent==='root'?'Top level':'Nested'}{hidden?' · Hidden':''}{locked?' · Locked':''}</small></div></div>
  <div className="layer-actions"><button className="secondary" aria-label={'Move up '+label} disabled={locked||r.index===0} onClick={()=>perform(()=>moveSibling(data,r.id,-1),'Layer moved.')}>↑</button><button className="secondary" aria-label={'Move down '+label} disabled={locked||r.index===r.count-1} onClick={()=>perform(()=>moveSibling(data,r.id,1),'Layer moved.')}>↓</button><button className="secondary" aria-label={(b.props.hidden?'Show ':'Hide ')+label} disabled={locked||r.ancestorHidden} onClick={()=>perform(()=>toggleLayer(data,r.id,'hidden'),b.props.hidden?'Layer shown.':'Layer hidden.')}>{b.props.hidden?'Show':'Hide'}</button><button className="secondary" aria-label={(b.props.locked?'Unlock ':'Lock ')+label} disabled={r.ancestorLocked} onClick={()=>perform(()=>toggleLayer(data,r.id,'locked'),b.props.locked?'Layer unlocked.':'Layer locked.',true)}>{b.props.locked?'Unlock':'Lock'}</button>{b.type==='Group'&&<button className="secondary" aria-label={'Ungroup '+label} disabled={locked||hidden} onClick={()=>perform(()=>ungroup(data,r.id),'Container ungrouped; children kept.')}>Ungroup</button>}</div></div>;
 })}</div>{notice&&<p role="status" className="storage-notice">{notice}</p>}{error&&<p role="alert" className="warning">{error}</p>}
 </div>;
}
