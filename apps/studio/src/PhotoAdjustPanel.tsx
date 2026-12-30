import {useId,useRef,useState,type CSSProperties} from 'react';
import {defaultPhoto,photoControls,photoPresets,photoSpec,photoFilterValue,type ImageSettings,type MediaAsset,type PhotoAdjust} from '../../../packages/media/index.ts';
import {PhotoFilterDefs} from './PhotoFilterDefs.tsx';
import {newFeature} from './releasePreview.ts';
const mark=newFeature('0.0.29');
function FilterImage({asset,adjust,id,alt,style}:{asset:MediaAsset;adjust:PhotoAdjust;id:string;alt:string;style?:CSSProperties}){
 const spec=photoSpec(adjust);
 return <><PhotoFilterDefs id={id} spec={spec}/><img src={asset.data} alt={alt} draggable={false} style={{display:'block',width:'100%',height:'100%',objectFit:'cover',filter:photoFilterValue(spec,id),boxShadow:spec.shadow,...style}}/></>;
}
export function PhotoAdjustPanel({image,media,disabled,onChange}:{image:ImageSettings;media:readonly MediaAsset[];disabled:boolean;onChange:(photo:PhotoAdjust|undefined)=>void}){
 const asset=media.find(a=>a.id===image.assetId),committed=image.imageEdit?.photo??defaultPhoto;
 const id=useId().replace(/[^a-zA-Z0-9_-]/g,'')+'-photo',live=useRef<PhotoAdjust|null>(null);
 const [draft,setDraft]=useState<PhotoAdjust|null>(null),[before,setBefore]=useState(false),[split,setSplit]=useState(false);
 const a=draft??committed,blocked=disabled||!asset;
 const temp=(next:PhotoAdjust)=>{live.current=next;setDraft(next);};
 const commit=(next:PhotoAdjust|undefined)=>{live.current=null;setDraft(null);onChange(next);};
 const finish=()=>{if(live.current)commit(live.current);};
 const update=(patch:Partial<PhotoAdjust>)=>commit({...a,...patch});
 const slider=(label:string,value:number,min:number,max:number,patch:(value:number)=>PhotoAdjust,reset:number)=><div className="mwb-photo-slider" {...mark}><div className="mwb-photo-slider-label"><label htmlFor={id+'-'+label.replace(/[^a-z0-9]/gi,'-')}>{label}</label><output>{value}</output><button type="button" aria-label={'Reset '+label} disabled={blocked||value===reset} onClick={()=>commit(patch(reset))}>↺</button></div><input id={id+'-'+label.replace(/[^a-z0-9]/gi,'-')} aria-label={label} type="range" min={min} max={max} value={value} disabled={blocked} onChange={e=>temp(patch(Number(e.target.value)))} onPointerUp={finish} onPointerCancel={finish} onKeyUp={finish} onBlur={finish}/></div>;
 return <details className="toolbox-section mwb-photo-panel" {...mark}><summary {...mark}>Photo adjustments & filters</summary>
 {!asset?<small>Choose an image from the media library first.</small>:<>
 <div className="mwb-photo-preview" {...mark}>
 <div className="mwb-photo-compare" style={{aspectRatio:asset.width+'/'+asset.height}}>
 <FilterImage asset={asset} adjust={before?defaultPhoto:a} id={id+'-main'} alt={before?'Original image':'Adjusted image'} style={{objectFit:'contain'}}/>
 {split&&!before&&<div className="mwb-photo-before-half"><img src={asset.data} alt="Original half" style={{width:'100%',height:'100%',objectFit:'contain'}}/><span>Before</span></div>}
 </div><div className="mwb-photo-compare-actions"><button {...mark} type="button" aria-pressed={before} onClick={()=>setBefore(v=>!v)}>{before?'Show after':'Show before'}</button><button {...mark} type="button" aria-pressed={split} onClick={()=>{setSplit(v=>!v);setBefore(false);}}>Split compare</button></div>
 <small>Source preview · release a slider to apply to the canvas.</small>
 </div>
 <details className="toolbox-section" open {...mark}><summary {...mark}>Filter presets</summary><div className="mwb-photo-presets">{photoPresets.map(p=><button type="button" {...mark} key={p} aria-label={'Filter '+p} aria-pressed={a.preset===p} disabled={blocked} onClick={()=>update({preset:p})}><div className="mwb-photo-thumb"><FilterImage asset={asset} adjust={{...defaultPhoto,preset:p}} id={id+'-'+p} alt=""/></div><span>{p[0]!.toUpperCase()+p.slice(1)}</span></button>)}</div>
 {slider('Filter intensity',a.intensity,0,100,v=>({...a,intensity:v}),100)}
 <button {...mark} type="button" disabled={blocked||a.preset==='original'} onClick={()=>update({preset:'original',intensity:100})}>Remove filter preset</button></details>
 <details className="toolbox-section" {...mark}><summary {...mark}>Light, colour & detail</summary>
 {(Object.keys(photoControls) as (keyof typeof photoControls)[]).map(k=>{const [label,min,max]=photoControls[k];return <div key={k}>{slider(label,a[k],min,max,v=>({...a,[k]:v}),defaultPhoto[k])}</div>;})}
 <button type="button" {...mark} disabled={blocked} onClick={()=>commit({...defaultPhoto,preset:a.preset,intensity:a.intensity,shadow:a.shadow})}>Reset adjustments</button></details>
 <details className="toolbox-section" {...mark}><summary {...mark}>Image shadow</summary><label {...mark}><input type="checkbox" aria-label="Enable image shadow" checked={a.shadow.enabled} disabled={blocked} onChange={e=>update({shadow:{...a.shadow,enabled:e.target.checked}})}/> Enable shadow</label>
 {a.shadow.enabled&&<><label {...mark}>Shadow colour<input type="color" aria-label="Shadow colour" disabled={blocked} value={a.shadow.color} onChange={e=>update({shadow:{...a.shadow,color:e.target.value}})}/></label>
 {slider('Shadow opacity',a.shadow.opacity,0,100,v=>({...a,shadow:{...a.shadow,opacity:v}}),defaultPhoto.shadow.opacity)}
 {slider('Shadow horizontal',a.shadow.x,-40,40,v=>({...a,shadow:{...a.shadow,x:v}}),defaultPhoto.shadow.x)}
 {slider('Shadow vertical',a.shadow.y,-40,40,v=>({...a,shadow:{...a.shadow,y:v}}),defaultPhoto.shadow.y)}
 {slider('Shadow softness',a.shadow.blur,0,40,v=>({...a,shadow:{...a.shadow,blur:v}}),defaultPhoto.shadow.blur)}
 <button {...mark} type="button" disabled={blocked} onClick={()=>update({shadow:defaultPhoto.shadow})}>Reset shadow</button></>}</details>
 <button {...mark} type="button" disabled={blocked||!image.imageEdit?.photo} onClick={()=>commit(undefined)}>Reset all photo adjustments</button>
 </>}
 </details>;
}
