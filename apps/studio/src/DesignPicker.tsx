import {useState} from 'react';
import {presetIds,presets,styleCatalogue,recommend,type DesignSelection,type ComponentStyle} from '../../../packages/design/index.ts';
import {contrast} from './branding.ts';
export function DesignPicker({value,onChange,starter}:{value?:DesignSelection;onChange:(v:DesignSelection|undefined)=>void;starter:string}){
 const [open,setOpen]=useState(false);
 return <section><div className="section-title"><h2>Design style</h2><span className="pill">6 ready</span></div><p className="muted">Choose the visual character before refining colours. Content and brand palette stay intact.</p>
 <div className="style-grid"><button type="button" className={'style-option '+(!value?'chosen':'')} aria-pressed={!value} onClick={()=>onChange(undefined)}><span className="style-sample" style={{borderRadius:14}}><i/><i/><i/></span><b>Original</b><small>Keep current styling</small></button>
 {presetIds.map(id=>{const p=presets[id];return <button key={id} type="button" aria-pressed={value?.aesthetic===id} className={'style-option '+(value?.aesthetic===id?'chosen':'')} onClick={()=>onChange({version:1,aesthetic:id,intensity:value?.intensity??100})}><span className="style-sample" style={{borderRadius:p.radius,borderWidth:p.border,boxShadow:p.shadow}}><i style={{fontWeight:p.weight}}/><i/><i/></span><b>{p.name}</b>{recommend(starter)===id&&<small>Recommended</small>}</button>})}</div>
 {value&&<label>Style intensity · {value.intensity}%<input type="range" min={0} max={100} step={5} value={value.intensity} onChange={e=>onChange({...value,intensity:Number(e.target.value)})}/></label>}
 <button type="button" className="secondary" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'Hide':'Browse'} all 62 design options</button>
 {open&&<div className="style-catalogue">{['Aesthetic','Layout','Colour & lighting','Interaction & motion'].map(group=><div key={group}><h3>{group}</h3>{styleCatalogue.filter(x=>x.group===group).map(x=><div key={x.name} className="style-catalogue-row"><span>{x.name}</span><small>{x.status==='ready'?'Ready':x.status==='existing'?'Colour system':'Planned'}</small></div>)}</div>)}</div>}
 </section>;
}
export function ComponentDesign({value,onChange,base}:{value?:ComponentStyle;onChange:(v:ComponentStyle)=>void;base:{background:string;foreground:string}}){
 const v=value??{};
 return <div className="component-design"><p>Overrides the selected preset for this component only.</p>
 {(['padding','radius','borderWidth'] as const).map(key=><label key={key}>{key==='borderWidth'?'Border (px)':key+' (px)'}<input aria-label={key} type="number" min={0} max={key==='padding'?96:key==='radius'?64:8} value={v[key]??''} placeholder="Inherit" onChange={e=>{const n={...v};if(e.target.value==='')delete n[key];else n[key]=Math.max(0,Math.min(key==='padding'?96:key==='radius'?64:8,Math.round(Number(e.target.value))));onChange(n);}}/></label>)}
 <label>Alignment<select value={v.align??''} onChange={e=>{const n={...v};if(!e.target.value)delete n.align;else n.align=e.target.value as ComponentStyle['align'];onChange(n);}}><option value="">Inherit</option><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>
 {(['background','foreground'] as const).map(key=><label key={key}>{key}<input aria-label={key+' override'} type="color" value={v[key]??base[key]} onChange={e=>onChange({...v,[key]:e.target.value})}/><button type="button" onClick={()=>{const n={...v};delete n[key];onChange(n);}}>Inherit</button></label>)}
 {contrast(v.foreground??base.foreground,v.background??base.background)<4.5&&<p role="alert">Text contrast below 4.5:1.</p>}
 <button type="button" onClick={()=>onChange({})}>Reset overrides</button></div>;
}
