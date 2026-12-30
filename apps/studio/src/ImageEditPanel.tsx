import {useRef,useState,type PointerEvent} from 'react';
import {cropChange,defaultImageEdit,fullCrop,type Crop,type ImageEdit,type ImageSettings,type MediaAsset} from '../../../packages/media/index.ts';
import {newFeature} from './releasePreview.ts';
export function ImageEditPanel({props,media,disabled,onChange,onReplace,onOriginal}:{props:ImageSettings;media:readonly MediaAsset[];disabled:boolean;onChange:(e:ImageEdit|undefined)=>void;onReplace:(id:string)=>void;onOriginal:()=>void}){
 const mark=newFeature('0.0.28'),asset=media.find(a=>a.id===props.assetId),edit=props.imageEdit??defaultImageEdit,crop=edit.crop??fullCrop;
 const stage=useRef<HTMLDivElement>(null),drag=useRef<{x:number;y:number;crop:Crop;resize:boolean;rect:DOMRect}|null>(null),[draft,setDraft]=useState<Crop|null>(null);
 const shown=draft??crop,blocked=disabled||!asset;
 const update=(patch:Partial<ImageEdit>)=>onChange({...edit,...patch});
 const setCrop=(next:Crop)=>update({crop:next});
 const start=(e:PointerEvent<HTMLDivElement>,resize:boolean)=>{if(blocked||e.button!==0||!stage.current)return;e.preventDefault();e.stopPropagation();drag.current={x:e.clientX,y:e.clientY,crop,resize,rect:stage.current.getBoundingClientRect()};e.currentTarget.setPointerCapture(e.pointerId);setDraft(crop);};
 const calculate=(e:PointerEvent<HTMLDivElement>)=>{const d=drag.current;if(!d)return;const x=Math.round((e.clientX-d.x)*100/d.rect.width),y=Math.round((e.clientY-d.y)*100/d.rect.height);return d.resize?edit.aspectLock?cropChange(d.crop,'width',d.crop.width+x,true):cropChange(cropChange(d.crop,'width',d.crop.width+x),'height',d.crop.height+y):cropChange(cropChange(d.crop,'x',d.crop.x+x),'y',d.crop.y+y);};
 const move=(e:PointerEvent<HTMLDivElement>)=>{const c=calculate(e);if(c)setDraft(c);};
 const end=(e:PointerEvent<HTMLDivElement>)=>{const c=calculate(e);drag.current=null;setDraft(null);if(c)setCrop(c);};
 const cancel=()=>{drag.current=null;setDraft(null);};
 const number=(label:string,value:number,min:number,max:number,change:(n:number)=>void)=><label {...mark}>{label}<input key={value} aria-label={label} type="number" min={min} max={max} defaultValue={value} disabled={blocked} onBlur={e=>{const v=Number(e.target.value);if(e.target.value!==''&&Number.isInteger(v)&&v>=min&&v<=max&&v!==value)change(v);else e.target.value=String(value);}}/></label>;
 return <details className="toolbox-section" {...mark}><summary {...mark}>Image crop & transform</summary><small>Non-destructive, changes this image element only.</small>
 <label {...mark}>Replace image<select aria-label="Replace image" value={props.assetId} disabled={disabled} onChange={e=>{if(e.target.value)onReplace(e.target.value);}}><option value="" disabled>Choose a library image</option>{media.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
 {asset&&<><small>{asset.width} × {asset.height} px · Review alternative text in Accessibility after replacement.</small><div {...mark} ref={stage} style={{position:'relative',width:'100%',aspectRatio:asset.width+'/'+asset.height,overflow:'hidden',background:'#0f172a',touchAction:'none'}}><img src={asset.data} alt="Original source crop preview" draggable={false} style={{width:'100%',height:'100%',display:'block',objectFit:'fill'}}/><div aria-label="Crop rectangle" onPointerDown={e=>start(e,false)} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} style={{position:'absolute',left:shown.x+'%',top:shown.y+'%',width:shown.width+'%',height:shown.height+'%',border:'2px solid white',boxShadow:'0 0 0 999px #0009',cursor:blocked?'default':'move',boxSizing:'border-box'}}><div aria-label="Resize crop rectangle" onPointerDown={e=>start(e,true)} onPointerMove={e=>{e.stopPropagation();move(e);}} onPointerUp={e=>{e.stopPropagation();end(e);}} onPointerCancel={cancel} style={{position:'absolute',right:0,bottom:0,width:16,height:16,background:'white',border:'2px solid #2563eb',cursor:'nwse-resize'}}/></div></div>
 <button {...mark} disabled={blocked} onClick={()=>setCrop({x:10,y:10,width:80,height:80})}>Start crop</button>
 {(['x','y','width','height'] as const).map(key=><div key={key}>{number('Crop '+key+' (%)',crop[key],key==='width'||key==='height'?5:0,100,n=>setCrop(cropChange(crop,key,n,edit.aspectLock)))}</div>)}
 <label {...mark}><input type="checkbox" checked={edit.aspectLock} disabled={blocked} onChange={e=>update({aspectLock:e.target.checked})}/> Lock crop aspect ratio</label>
 <button {...mark} disabled={blocked||!edit.crop} onClick={()=>update({crop:undefined})}>Reset crop</button>
 <label {...mark}>Image rotation<select aria-label="Image rotation" disabled={blocked} value={edit.rotation} onChange={e=>update({rotation:Number(e.target.value) as ImageEdit['rotation']})}>{[0,90,180,270].map(n=><option key={n} value={n}>{n}°</option>)}</select></label>
 <button {...mark} disabled={blocked} aria-pressed={edit.flipX} onClick={()=>update({flipX:!edit.flipX})}>Flip horizontally</button><button {...mark} disabled={blocked} aria-pressed={edit.flipY} onClick={()=>update({flipY:!edit.flipY})}>Flip vertically</button>
 {number('Focal point X (%)',edit.focalX,0,100,n=>update({focalX:n}))}{number('Focal point Y (%)',edit.focalY,0,100,n=>update({focalY:n}))}
 <small>Focal point controls alignment inside fixed-ratio frames.</small>
 <button {...mark} disabled={blocked} onClick={onOriginal}>Use original pixel width</button>
 <button {...mark} disabled={blocked||!props.imageEdit} onClick={()=>update({rotation:0,flipX:false,flipY:false,focalX:50,focalY:50})}>Reset image transform</button><button {...mark} disabled={blocked||!props.imageEdit} onClick={()=>onChange(undefined)}>Reset all image edits</button></>}
 </details>;
}
