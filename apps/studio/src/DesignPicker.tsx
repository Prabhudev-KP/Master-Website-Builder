import {useState} from 'react';
import {presetIds,presets,styleCatalogue,recommend,visualStyle,headingStyle,changeDesign,restoreDesign,emptyStudio,designTokens,type DesignSelection,type DesignStudio,type PresetId,type CustomTokens,type ComponentStyle} from '../../../packages/design/index.ts';
import {contrast,type Palette} from './branding.ts';
const featured:PresetId[]=['minimal','flat','brutal','organic','corporate','luxury'];
const make=(aesthetic:PresetId):DesignSelection=>({version:1,aesthetic,intensity:100});
function sampleStyle(kind:'hero'|'dish',selection?:DesignSelection){const style=visualStyle(kind,selection);return {...style,...(style.padding?{padding:Math.max(7,Math.round(Number.parseFloat(String(style.padding))*.4))+'px'}:{})};}
function Sample({selection,palette}:{selection?:DesignSelection;palette:Palette}){
 return <div className="compare-sample" style={{background:palette.background,color:palette.foreground}}>
  <div className="compare-hero" style={{background:palette.background,...sampleStyle('hero',selection)}}><small style={{color:palette.accent}}>YOUR BRAND</small><strong style={headingStyle(selection)}>Designed for you.</strong><span style={{background:palette.accent,color:contrast(palette.accent,'#ffffff')>=4.5?'#fff':'#000'}}>Explore</span></div>
  <div className="compare-cards">{['Feature','Highlight'].map(n=><div key={n} style={sampleStyle('dish',selection)}><b>{n}</b><small>Sample content</small></div>)}</div>
 </div>;
}
export function DesignPicker({value,studio=emptyStudio(),onChange,starter,palette}:{value?:DesignSelection;studio?:DesignStudio;onChange:(v:DesignSelection|undefined,s:DesignStudio)=>void;starter:string;palette:Palette}){
 const [open,setOpen]=useState(false),[all,setAll]=useState(false),[search,setSearch]=useState(''),[name,setName]=useState(''),[candidate,setCandidate]=useState<PresetId>('editorial'),[compare,setCompare]=useState(false);
 const locked=studio.locked;
 const apply=(next:DesignSelection|undefined,record=true)=>{const result=changeDesign(value,next,studio,record);onChange(result.design,result.studio);};
 const update=(patch:Partial<DesignSelection>,record=true)=>{if(value)apply({...value,...patch},record);};
 const custom=(patch:CustomTokens)=>{if(value)update({custom:{...value.custom,...patch}});};
 const save=()=>{const label=name.trim();if(!value||!label||label.length>40||studio.saved.length>=12||studio.saved.some(s=>s.name.toLowerCase()===label.toLowerCase()))return;onChange(value,{...studio,saved:[...studio.saved,{name:label,selection:structuredClone(value)}]});setName('');};
 const matches=(all||search?presetIds:featured).filter(id=>presets[id].name.toLowerCase().includes(search.toLowerCase()));
 const tokens=value?designTokens(value):undefined;
 return <section className="design-studio"><div className="section-title"><h2>Design style</h2><span className="pill">29 ready</span></div>
 <p className="muted">Choose an aesthetic, blend two styles, or customise the details. Your content and brand palette stay intact.</p>
 <div className="design-toolbar"><label className="design-lock"><input type="checkbox" checked={locked} onChange={e=>onChange(value,{...studio,locked:e.target.checked})}/> Lock aesthetic</label><button type="button" className="secondary" disabled={locked||!studio.history.length} onClick={()=>{const r=restoreDesign(value,studio);onChange(r.design,r.studio);}}>Restore previous style</button></div>
 {locked&&<p className="warning">Style locked. Unlock to switch, blend, customise or restore the aesthetic.</p>}
 <label>Find an aesthetic<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search 29 aesthetics"/></label>
 <div className="style-grid"><button type="button" disabled={locked} className={'style-option '+(!value?'chosen':'')} aria-pressed={!value} onClick={()=>apply(undefined)}><span className="style-sample" style={{borderRadius:14}}><i/><i/><i/></span><b>Original</b><small>Keep current styling</small></button>
 {matches.map(id=>{const p=presets[id];return <button key={id} type="button" disabled={locked} aria-pressed={value?.aesthetic===id} className={'style-option '+(value?.aesthetic===id?'chosen':'')} onClick={()=>apply({...make(id),intensity:value?.intensity??100})}><span className="style-sample" style={visualStyle('dish',make(id))}><i style={{fontWeight:p.weight}}/><i/><i/></span><b>{p.name}</b>{recommend(starter)===id&&<small>Recommended</small>}</button>})}</div>
 {matches.length===0&&<p className="muted">No matching aesthetics.</p>}
 <button type="button" className="secondary" onClick={()=>setAll(!all)}>{all?'Show featured aesthetics':'Show all 29 aesthetics'}</button>
 {value&&tokens&&<div className="design-controls">
 <label>Style intensity · {value.intensity}%<input disabled={locked} aria-label="Style intensity" type="range" min={0} max={100} step={5} value={value.intensity} onChange={e=>update({intensity:Number(e.target.value)})}/></label>
 <label className="design-lock"><input disabled={locked} type="checkbox" checked={!!value.hybrid} onChange={e=>update({hybrid:e.target.checked?{secondary:value.aesthetic==='organic'?'minimal':'organic',mix:50}:undefined})}/> Hybrid style</label>
 {value.hybrid&&<div className="hybrid-controls"><label>Secondary aesthetic<select aria-label="Secondary aesthetic" disabled={locked} value={value.hybrid.secondary} onChange={e=>update({hybrid:{...value.hybrid!,secondary:e.target.value as PresetId}})}>{presetIds.map(id=><option key={id} value={id}>{presets[id].name}</option>)}</select></label><label>Blend · {value.hybrid.mix}% secondary<input aria-label="Hybrid blend" disabled={locked} type="range" min={0} max={100} step={5} value={value.hybrid.mix} onChange={e=>update({hybrid:{...value.hybrid!,mix:Number(e.target.value)}})}/></label></div>}
 <details className="custom-style"><summary>Custom style controls</summary><div className="custom-grid">
 {([['radius',64,0],['padding',96,0],['border',8,0],['weight',900,300]] as const).map(([key,max,min])=><label key={key}>{key}<input type="number" min={min} max={max} disabled={locked} aria-label={'Custom '+key} value={tokens[key]} onChange={e=>custom({[key]:Math.max(min,Math.min(max,Math.round(Number(e.target.value))))})}/></label>)}
 <label>Shadow<select disabled={locked} value={tokens.shadow} onChange={e=>custom({shadow:e.target.value as CustomTokens['shadow']})}>{['none','soft','raised','hard','offset','inset','glow'].map(n=><option key={n}>{n}</option>)}</select></label><label>Pattern<select disabled={locked} value={tokens.pattern} onChange={e=>custom({pattern:e.target.value as CustomTokens['pattern']})}>{['none','grid','dots','stripes','diagonal'].map(n=><option key={n}>{n}</option>)}</select></label>
 </div><button type="button" disabled={locked||!value.custom} onClick={()=>update({custom:undefined})}>Reset custom style</button></details></div>}
 <div className="design-panel"><div className="section-title"><h3>Saved styles</h3><small>{studio.saved.length}/12</small></div><div className="saved-input"><input aria-label="Style preset name" value={name} maxLength={40} placeholder="Name this style" onChange={e=>setName(e.target.value)}/><button type="button" className="secondary" disabled={!value||!name.trim()||studio.saved.length>=12||studio.saved.some(s=>s.name.toLowerCase()===name.trim().toLowerCase())} onClick={save}>Save preset</button></div>
 {studio.saved.map((s,i)=><div className="saved-style" key={s.name}><span>{s.name}</span><button type="button" disabled={locked} onClick={()=>apply(s.selection)}>Apply {s.name}</button><button type="button" aria-label={'Delete preset '+s.name} onClick={()=>onChange(value,{...studio,saved:studio.saved.filter((_,j)=>i!==j)})}>Remove</button></div>)}
 {studio.saved.length===0&&<small className="muted">Save a style for reuse in this project.</small>}</div>
 <button type="button" className="secondary" aria-expanded={compare} onClick={()=>setCompare(!compare)}>{compare?'Hide comparison':'Compare styles'}</button>
 {compare&&<div className="design-panel"><label>Compare against<select aria-label="Compare against" value={candidate} onChange={e=>setCandidate(e.target.value as PresetId)}>{presetIds.map(id=><option value={id} key={id}>{presets[id].name}</option>)}</select></label><div className="compare-grid"><div><b>Current style</b><Sample selection={value} palette={palette}/></div><div><b>{presets[candidate].name}</b><Sample selection={make(candidate)} palette={palette}/></div></div><button className="secondary" type="button" disabled={locked} onClick={()=>apply(make(candidate))}>Apply comparison style</button></div>}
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
