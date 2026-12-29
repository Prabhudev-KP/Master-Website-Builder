import {newFeature} from './releasePreview.ts';
import {useEffect,useState} from 'react';
import {boxAt,geometryAt,isFloatWrap,sizeKeys,type Box,type Breakpoint,type ComponentStyle} from '../../../packages/design/index.ts';
const names={width:'Width',height:'Height',minWidth:'Min width',maxWidth:'Max width',minHeight:'Min height',maxHeight:'Max height'} as const;
function SizeInput({label,value,disabled,onCommit}:{label:string;value:string|undefined;disabled:boolean;onCommit:(v:string|undefined)=>void}){
 const [draft,setDraft]=useState(value??'');useEffect(()=>setDraft(value??''),[value]);
 return <label>{label}<input aria-label={'Transform '+label} disabled={disabled} value={draft} placeholder="auto / inherit" onChange={e=>setDraft(e.target.value)} onBlur={()=>{if(draft!==(value??''))onCommit(draft.trim()||undefined);}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}}}/></label>;
}
export function TransformControls({design,breakpoint,disabled,text,onChange}:{design?:ComponentStyle;breakpoint:Breakpoint;disabled:boolean;text:boolean;onChange:(v:Box|undefined)=>void}){
 const value=boxAt(design,breakpoint),own=(breakpoint==='desktop'?design?.box:design?.[breakpoint]?.box)??{};
 const p=design?.placement,placed=p&&(geometryAt(p,breakpoint).mode==='free'||breakpoint!=='mobile'&&p.wrap&&(isFloatWrap(p.wrap.mode)||p.wrap.mode==='top-bottom'));
 function patch<K extends keyof Box>(key:K,v:Box[K]){const next={...own};if(v===undefined)delete next[key];else next[key]=v;onChange(next);}
 return <div className="transform-controls" {...newFeature("0.0.23")}>
 {placed?<small>Free or wrapped sizing uses the composition canvas width and height controls.</small>:<><small>Use px, %, rem, auto or intrinsic keywords (min-content, max-content, fit-content).</small>{sizeKeys.map(k=><SizeInput key={k} label={names[k]} value={value[k]} disabled={disabled} onCommit={v=>patch(k,v)}/>)}<label>Margin (px)<input aria-label="Transform margin" type="number" min={0} max={96} disabled={disabled} value={value.margin??''} onChange={e=>patch('margin',e.target.value===''?undefined:Number(e.target.value))}/></label></>}
 <label><input type="checkbox" checked={!!value.aspectLock} disabled={disabled} onChange={e=>patch('aspectLock',e.target.checked)}/> Lock aspect ratio for handles</label>
 <label>Rotation (°)<input type="number" aria-label="Transform rotation" min={-360} max={360} disabled={disabled} value={value.rotation??0} onChange={e=>patch('rotation',Number(e.target.value))}/></label>
 <label>Scale<input type="number" aria-label="Transform scale" min={.1} max={3} step={.1} disabled={disabled} value={value.scale??1} onChange={e=>patch('scale',Number(e.target.value))}/></label>
 <label><input type="checkbox" checked={!!value.flipX} disabled={disabled} onChange={e=>patch('flipX',e.target.checked)}/> Flip horizontal</label>
 <label><input type="checkbox" checked={!!value.flipY} disabled={disabled} onChange={e=>patch('flipY',e.target.checked)}/> Flip vertical</label>
 {text&&<label>Font size (px), independent of box<input type="number" aria-label="Transform font size" min={8} max={160} disabled={disabled} value={value.fontSize??''} onChange={e=>patch('fontSize',e.target.value===''?undefined:Number(e.target.value))}/></label>}
 <button type="button" disabled={disabled||!Object.keys(own).length} onClick={()=>onChange(undefined)}>Reset transform at this breakpoint</button>
 </div>;
}
