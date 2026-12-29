import {newFeature} from './releasePreview.ts';
import {createUsePuck,type Config} from '@puckeditor/core';
import {useState,useEffect,type ReactNode} from 'react';
import {TransformControls} from './TransformControls.tsx';
import {updateBox,layerEntries} from './layers.ts';
import {applyToolbox,commandIds,commandInfo,compatible,editable,selectionValue,type CommandId} from './toolbox.ts';
import type {TrialData,TrialProps} from './trial.ts';
import type {Breakpoint} from '../../../packages/design/index.ts';
const useEditor=createUsePuck<Config<TrialProps>>();
function useToolbox(){
 const data=useEditor(s=>s.appState.data) as TrialData;
 const selectedId=useEditor(s=>s.selectedItem?.props.id??'');
 const dispatch=useEditor(s=>s.dispatch);
 const rows=layerEntries(data),selected=rows.find(r=>r.id===selectedId);
 const [error,setError]=useState('');
 function apply(ids:string[],id:CommandId,value:string|number|boolean|undefined,breakpoint:Breakpoint='desktop'){
  try{const next=applyToolbox(data,ids,id,value,breakpoint);dispatch({type:'setData',data:()=>next});setError('');}catch(e){setError(e instanceof Error?e.message:'Command failed');}
 }
 return {rows,selected,selectedId,apply,error,dispatch,applyBox:(b:Breakpoint,v:import('../../../packages/design/index.ts').Box|undefined)=>{try{const next=updateBox(data,selectedId,b,v);dispatch({type:'setData',data:()=>next});setError('');}catch(e){setError(e instanceof Error?e.message:'Transform failed');}}};
}
export function ToolboxToolbar(){
 const {selected,selectedId,apply,error,dispatch}=useToolbox();
 const available=selected?editable(selected):false;
 const quick:CommandId|undefined=selected?.block.type==='Image'?'fit':selected?.block.type==='Group'?'layout':selected&&compatible('align',selected)?'align':undefined;
 return <div className="toolbox-toolbar" role="group" aria-label="Contextual editing toolbar"><span className="toolbox-type">{selected?selected.block.type:'No element selected'}</span>
 {quick&&selected&&commandInfo(quick).options?.slice(0,3).map(value=><button type="button" key={value} disabled={!available} aria-label={'Quick '+commandInfo(quick).label+': '+value} aria-pressed={selectionValue(quick,[selected],'desktop').value===value} onClick={()=>apply([selectedId],quick,value)}>{value}</button>)}
 <button type="button" disabled={!selected} onClick={()=>dispatch({type:'setUi',ui:{rightSideBarVisible:true,mobilePanelExpanded:true}})}>Properties</button>{error&&<span role="alert">{error}</span>}</div>;
}
function EditValue({id,value,mixed,disabled,apply}:{id:CommandId;value:string|number|boolean|undefined;mixed:boolean;disabled:boolean;apply:(v:string|number|undefined)=>void}){
 const spec=commandInfo(id),label='Toolbox '+spec.label;
 const initial=mixed||value===undefined?'':String(value);
 const [draft,setDraft]=useState(initial);
 useEffect(()=>setDraft(initial),[initial,id]);
 if(spec.kind==='select')return <select aria-label={label} disabled={disabled} value={mixed||value===undefined?'':id==='decorative'?value?'decorative':'informative':String(value)} onChange={e=>apply(e.target.value||undefined)}><option value="">{mixed?'Mixed values':'Inherit / default'}</option>{spec.options?.map(v=><option key={v} value={v}>{v}</option>)}</select>;
 if(spec.kind==='color')return <input aria-label={label} type="color" disabled={disabled} value={typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value)?value:'#808080'} onChange={e=>apply(e.target.value)}/>;
 function commit(){if(draft===initial)return;if(spec.kind==='number'){if(draft==='')apply(undefined);else apply(Number(draft));}else apply(draft);}
 return <input aria-label={label} type={spec.kind==='number'?'number':'text'} disabled={disabled} value={draft} min={spec.min} max={spec.max} step={spec.kind==='number'?1:undefined} maxLength={spec.kind==='text'?240:undefined} placeholder={mixed?'Mixed':value===undefined?'Inherit':undefined} onChange={e=>setDraft(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}else if(e.key==='Escape'){setDraft(initial);}}}/>;
}
export function ToolboxInspector({children}:{children:ReactNode}){
 const {rows,selected,selectedId,apply,error,applyBox}=useToolbox();
 const [additional,setAdditional]=useState<string[]>([]),[breakpoint,setBreakpoint]=useState<Breakpoint>('desktop');
 useEffect(()=>setAdditional([]),[selectedId]);
 if(!selected)return <>{children}</>;
 const selectedRows=[selected,...rows.filter(r=>r.id!==selectedId&&additional.includes(r.id))],ids=selectedRows.map(r=>r.id),locked=selectedRows.some(r=>!editable(r));
 const visible=commandIds.filter(id=>selectedRows.every(row=>compatible(id,row)));
 return <div className="toolbox-inspector" role="region" aria-label="Advanced properties inspector">
 <div className="toolbox-heading"><strong>{selected.block.type} properties</strong><small>{selectedRows.length===1?'Selected element':selectedRows.length+' selected elements'}</small></div>
 <details className="toolbox-section"><summary>Selection & batch edit</summary><p>Choose additional unlocked elements. Only shared properties appear.</p><div className="toolbox-selection">{rows.filter(r=>r.id!==selectedId).map(row=><label key={row.id}><input type="checkbox" aria-label={'Batch select '+row.id} disabled={!editable(row)||!editable(selected)} checked={additional.includes(row.id)} onChange={e=>setAdditional(v=>e.target.checked?[...v,row.id]:v.filter(x=>x!==row.id))}/>{row.block.type} · {row.id}</label>)}</div>{additional.length>0&&<button type="button" onClick={()=>setAdditional([])}>Clear extra selections</button>}</details>
 {locked&&<p className="toolbox-note" role="status">Protected layer or descendant. Unlock it in Layers & layout to edit.</p>}
 <label className="toolbox-breakpoint">Style breakpoint<select aria-label="Toolbox breakpoint" value={breakpoint} onChange={e=>setBreakpoint(e.target.value as Breakpoint)}><option value="desktop">Desktop / base</option><option value="tablet">Tablet</option><option value="mobile">Mobile</option></select></label>
 {(['Typography','Appearance','Layout','Image','Accessibility'] as const).map(group=>{const items=visible.filter(id=>commandInfo(id).group===group);return items.length>0&&<details className="toolbox-section" key={group} open={group==='Appearance'||group==='Typography'||group==='Image'}><summary>{group}</summary>{items.map(id=>{const spec=commandInfo(id),v=selectionValue(id,selectedRows,breakpoint);return <div className="toolbox-field" key={id}><label>{spec.label}{spec.target!=='design'&&breakpoint!=='desktop'?<small>All breakpoints</small>:null}<EditValue id={id} disabled={locked} value={v.value} mixed={v.mixed} apply={value=>apply(ids,id,value,breakpoint)}/></label><button type="button" disabled={locked} aria-label={'Reset '+spec.label} title="Reset this property" onClick={()=>apply(ids,id,undefined,breakpoint)}>↺</button>{v.mixed&&<small className="toolbox-mixed">Mixed values</small>}</div>;})}</details>;})}
 <details className="toolbox-section" {...newFeature("0.0.23")}><summary {...newFeature("0.0.23")}>Size & transform</summary><TransformControls design={selected.block.props.design} breakpoint={breakpoint} disabled={locked||additional.length>0} text={['Paragraph','NavItem','Logo','Footer'].includes(selected.block.type)} onChange={v=>applyBox(breakpoint,v)}/></details>
 {error&&<p className="toolbox-note" role="alert">{error}</p>}
 <details className="toolbox-section" open><summary>Component fields</summary>{children}</details></div>;
}
