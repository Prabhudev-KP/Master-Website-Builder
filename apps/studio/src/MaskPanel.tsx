import {useEffect,useState} from 'react';
import {defaultImageEdit,makeMask,maskKinds,maskNames,maskClip,parseMaskPoints,imageEditCss,type ImageMask,type ImageEdit,type ImageSettings,type MaskKind,type MediaAsset} from '../../../packages/media/index.ts';
import {newFeature} from './releasePreview.ts';
export function MaskPanel({image,media,disabled,onChange,onReplace,onFit,onRatio}:{image:ImageSettings;media:readonly MediaAsset[];disabled:boolean;onChange:(e:ImageEdit|undefined)=>void;onReplace:(id:string)=>void;onFit:(v:ImageSettings['fit'])=>void;onRatio:(v:ImageSettings['ratio'])=>void}){
 const edit=image.imageEdit??defaultImageEdit,mask=edit.mask,asset=media.find(a=>a.id===image.assetId),shown=mask??makeMask(),mark=newFeature('0.0.39');
 const source=shown.points.map(p=>p.x+','+p.y).join('\n');const [points,setPoints]=useState(source),[error,setError]=useState('');
 useEffect(()=>{setPoints(source);setError('');},[source]);
 const change=(patch:Partial<ImageMask>)=>onChange({...edit,mask:{...shown,...patch}});
 const coordinate=(axis:'focalX'|'focalY',n:number)=>onChange({...edit,[axis]:n});
 const reset=()=>onChange(asset?{...edit,mask:undefined}:undefined);
 return <details className="toolbox-section" open {...mark}><summary {...mark}>Image masks & frames</summary>
 <small>Visual clipping only. Text wrap and the original image remain unchanged.</small>
 <div className="mwb-mask-grid" {...mark}>{maskKinds.map(k=><button type="button" key={k} className="mwb-mask-choice" aria-label={maskNames[k]+' mask'} title={maskNames[k]+' mask'} aria-pressed={!!mask?.enabled&&mask.kind===k} disabled={disabled} onClick={()=>change({kind:k,enabled:true})}><span aria-hidden="true" style={{clipPath:maskClip(makeMask(k))}}/></button>)}</div>
 <label>Mask shape<select aria-label="Mask shape" disabled={disabled} value={mask?.kind??''} onChange={e=>e.target.value?change({kind:e.target.value as MaskKind,enabled:true}):reset()}><option value="">None</option>{maskKinds.map(k=><option key={k} value={k}>{maskNames[k]}</option>)}</select></label>
 {mask&&<><label><input type="checkbox" checked={mask.enabled} disabled={disabled} onChange={e=>change({enabled:e.target.checked})}/> Enable visual mask</label>
 {mask.kind==='rounded'&&<label>Corner rounding (%)<input type="range" aria-label="Mask corner rounding" min={0} max={50} value={mask.rounding} disabled={disabled} onChange={e=>change({rounding:Number(e.target.value)})}/><output>{mask.rounding}%</output></label>}
 {mask.kind==='custom'&&<div><label>Custom polygon coordinates (one X,Y pair per line, 0–100)<textarea aria-label="Custom mask points" rows={5} maxLength={600} value={points} disabled={disabled} onChange={e=>setPoints(e.target.value)}/></label><button type="button" disabled={disabled} onClick={()=>{try{change({points:parseMaskPoints(points)});setError('');}catch(e){setError(e instanceof Error?e.message:'Invalid polygon');}}}>Apply polygon</button>{error&&<p role="alert">{error}</p>}</div>}
 <label>Frame image<select aria-label="Frame image" disabled={disabled} value={image.assetId} onChange={e=>{if(e.target.value)onReplace(e.target.value);}}><option value="" disabled>Choose a library image</option>{media.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
 <label>Frame fit<select aria-label="Frame fit" disabled={disabled} value={image.fit} onChange={e=>onFit(e.target.value as ImageSettings['fit'])}><option value="cover">Cover / fill</option><option value="contain">Contain / fit</option></select></label>
 <label>Frame aspect ratio<select aria-label="Frame aspect ratio" disabled={disabled} value={image.ratio} onChange={e=>onRatio(e.target.value as ImageSettings['ratio'])}><option value="auto">Original</option><option value="1x1">Square</option><option value="4x3">4:3</option><option value="16x9">16:9</option></select></label>
 <div className="mwb-mask-stage" {...mark}>{asset?<div className="mwb-mask-sample"><style>{imageEditCss('mwb-mask-sample',edit,asset,image.fit,image.ratio)}</style><div className="mwb-crop-frame"><div className="mwb-crop-content"><img src={asset.data} alt="Masked image preview"/></div></div></div>:<div className="mwb-mask-placeholder" style={{clipPath:maskClip(mask)}}>Choose image</div>}</div>
 <label>Frame focal X (%)<input aria-label="Frame focal X" type="range" min={0} max={100} value={edit.focalX} disabled={disabled||!asset} onChange={e=>coordinate('focalX',Number(e.target.value))}/><output>{edit.focalX}</output></label>
 <label>Frame focal Y (%)<input aria-label="Frame focal Y" type="range" min={0} max={100} value={edit.focalY} disabled={disabled||!asset} onChange={e=>coordinate('focalY',Number(e.target.value))}/><output>{edit.focalY}</output></label>
 <small>Focal position is visible when the image overflows a fixed-ratio frame. Use Cover with a fixed frame aspect ratio.</small>
 <button type="button" disabled={disabled||!asset} onClick={()=>onChange({...edit,focalX:50,focalY:50})}>Center image in frame</button><button type="button" disabled={disabled} onClick={reset}>Remove mask</button></>}
 </details>;
}
