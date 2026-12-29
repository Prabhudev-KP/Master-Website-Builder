import {useRef,useState,useMemo,type PointerEvent} from 'react';
import {Render} from '@puckeditor/core';
import {defaultPlacement,defaultWrap,nodeClass,wrapModes,wrapLabels,withWrap,isFloatWrap,effectivePlacement,type WrapMode,type Placement} from '../../../packages/design/index.ts';
import {editorPlacementCss,layerEntries,placementStack,updatePlacement} from './layers.ts';
import {mediaContour} from './media.ts';
import {pageList} from './pages.ts';
import {makeConfig} from './config.tsx';
import {walkTrial,type TrialData} from './trial.ts';
import type {WorkspaceProject} from './projects.ts';

const bounded=(x:number,low:number,high:number)=>Math.max(low,Math.min(high,Math.round(x)));
export function PlacementPanel({project,data,scope,onApply,onClose}:{project:WorkspaceProject;data:TrialData;scope:string;onApply:(data:TrialData)=>void;onClose:()=>void}){
 const rows=layerEntries(data),[id,setId]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const entry=rows.find(r=>r.id===id),p=entry?.block.props.design?.placement??{...defaultPlacement,mode:'flow' as const,z:0};
 const protectedLayer=!entry||entry.ancestorLocked||walkTrial([entry.block]).some(b=>b.props.locked);
 const floatAllowed=!!entry&&entry.depth===0&&scope!=='layout'&&entry.block.type!=='Header'&&entry.block.type!=='Footer';
 const assetId=entry?.block.type==='Image'&&entry.block.props.ratio==='auto'&&!entry.block.props.caption?entry.block.props.assetId:undefined;
 const asset=project.media?.find(a=>a.id===assetId);
 const wrap=p.wrap??defaultWrap, isFloat=isFloatWrap(wrap.mode), sized=p.mode==='free'||isFloat||wrap.mode==='top-bottom';
 const active=effectivePlacement(p,floatAllowed,asset?.id);
 const canvas=useRef<HTMLDivElement>(null);
 const drag=useRef<{element:HTMLElement;pointer:number;x:number;y:number;left:number;top:number;width:number;initial:Placement;next:Placement}|null>(null);
 const config=useMemo(()=>makeConfig(project.brand,pageList(project),project.media??[],editorPlacementCss(data)),[data,project]);
 const apply=(fn:()=>TrialData)=>{setError('');try{onApply(fn());}catch(e){setError(e instanceof Error?e.message:'Unable to position layer');}};
 const patch=(change:Partial<Placement>)=>apply(()=>updatePlacement(data,id,{...p,...change}));
 async function chooseWrap(mode:WrapMode){
  if(protectedLayer||busy)return;setError('');setBusy(true);
  try{
   const next={mode,side:wrap.side,gap:wrap.gap,...(mode==='tight'||mode==='through'?{contour:asset?await mediaContour(asset,mode):undefined}:{})};
   if((mode==='tight'||mode==='through')&&!next.contour)throw new Error('Choose an image with original aspect ratio and no caption first.');
   onApply(updatePlacement(data,id,withWrap(p,next)));
  }catch(e){setError(e instanceof Error?e.message:'Unable to set wrapping');}finally{setBusy(false);}
 }
 function down(e:PointerEvent<HTMLDivElement>){
  if(protectedLayer||p.mode!=='free'||e.button!==0||!(e.target instanceof Element))return;
  const element=e.target.closest<HTMLElement>('.'+nodeClass(id));if(!element||!canvas.current?.contains(element))return;
  const parent=element.offsetParent as HTMLElement|null;
  if(!parent||parent.clientWidth<=0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  drag.current={element,pointer:e.pointerId,left:Math.min(p.x,100-p.width),top:p.y,x:e.clientX,y:e.clientY,width:parent.clientWidth,initial:p,next:p};
 }
 function move(e:PointerEvent<HTMLDivElement>){
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
  d.next={...d.initial,x:bounded(d.left+(e.clientX-d.x)*100/d.width,0,100-d.initial.width),y:bounded(d.top+e.clientY-d.y,0,6000)};
  d.element.style.setProperty('left',d.next.x+'%','important');d.element.style.setProperty('top',d.next.y+'px','important');
 }
 function end(e:PointerEvent<HTMLDivElement>,cancel=false){
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
  drag.current=null;d.element.style.removeProperty('left');d.element.style.removeProperty('top');
  if(!cancel)apply(()=>updatePlacement(data,id,d.next));
 }
 const fields=[['x','X (% of surface)',0,100],['y','Y (px)',0,6000],['width','Width (%)',5,100],['height','Height (px)',32,1600],['z','Layer level',-1000,1000]] as const;
 return <div className="placement-panel pages-panel" role="dialog" aria-modal="true" aria-label="Free positioning" onKeyDown={e=>{if(e.key==='Escape'&&!busy)onClose();}}>
  <div className="pages-panel-head"><div><h2>Free positioning</h2><p className="muted">Select a layer and enable Free to move. Drag that layer on the canvas, or enter precise coordinates. The desktop export uses these positions; mobile returns to document flow.</p></div><button className="secondary" disabled={busy} onClick={onClose}>Close</button></div>
  <div className="placement-workspace"><aside className="placement-controls">
  <label>Layer<select aria-label="Position layer" disabled={busy} value={id} onChange={e=>setId(e.target.value)}><option value="">Select a layer</option>{rows.map((r,i)=><option key={r.id} value={r.id}>{'· '.repeat(r.depth)+r.block.type+' '+(i+1)+('title'in r.block.props?' — '+String(r.block.props.title).slice(0,28):'')}</option>)}</select></label>
  {entry&&<><label><input type="checkbox" checked={p.mode==='free'} disabled={protectedLayer||busy||scope==='layout'&&entry.depth===0} onChange={e=>patch({mode:e.target.checked?'free':'flow',z:e.target.checked?p.z||1:p.z,wrap:undefined})}/> Free to move</label>
  {scope==='layout'&&entry.depth===0&&<small>Shared header/footer stay in document flow; position their nested elements instead.</small>}
   <label>Text wrapping<select aria-label="Text wrapping" value={p.wrap?.mode??''} disabled={protectedLayer||busy} onChange={e=>{if(e.target.value)void chooseWrap(e.target.value as WrapMode);else patch({wrap:undefined});}}><option value="">Custom / normal layout</option>{wrapModes.map(mode=><option key={mode} value={mode} disabled={((isFloatWrap(mode)||mode==='top-bottom')&&!floatAllowed)||((mode==='tight'||mode==='through')&&!asset)||((mode==='behind'||mode==='front')&&scope==='layout'&&entry.depth===0)}>{wrapLabels[mode]}</option>)}</select></label>
  {busy&&<small role="status">Calculating image contour…</small>}
  {p.wrap&&active?.wrap?.mode!==p.wrap.mode&&<small className="warning">This context or changed image cannot use the stored wrap. Showing {wrapLabels[active?.wrap?.mode??'inline']} instead.</small>}
  {isFloat&&<label>Wrap side<select aria-label="Wrap side" value={wrap.side} disabled={protectedLayer||busy} onChange={e=>patch({wrap:{...wrap,side:e.target.value as 'left'|'right'}})}><option value="left">Left</option><option value="right">Right</option></select></label>}
  {(isFloat||wrap.mode==='top-bottom')&&<label>Text gap (px)<input aria-label="Text gap (px)" type="number" min="0" max="48" value={wrap.gap} disabled={protectedLayer||busy} onChange={e=>patch({wrap:{...wrap,gap:bounded(Number(e.target.value)||0,0,48)}})}/></label>}
  {isFloat&&<small>Place this layer before the text it should wrap. Floating wrap is supported at the page root. Tight follows a convex image outline; Through follows open edge recesses, not enclosed holes.</small>}
  {fields.map(([key,label,min,max])=><label key={key}>{label}<input type="number" aria-label={label} min={min} max={max} value={p[key]} disabled={protectedLayer||busy||(key==='width'?!sized:key==='z'?!!p.wrap&&p.mode!=='free':p.mode!=='free')} onChange={e=>patch({[key]:bounded(Number(e.target.value)||0,min,max)})}/></label>)}
  <div className="placement-nudge">{(['up','down','left','right'] as const).map(d=><button className="secondary" key={d} disabled={protectedLayer||busy||p.mode!=='free'} onClick={()=>patch(d==='up'||d==='down'?{y:bounded(p.y+(d==='up'?-8:8),0,6000)}:{x:bounded(p.x+(d==='left'?-1:1),0,100-p.width)})}>Nudge {d}</button>)}</div>
  <h3>Stacking</h3><div className="placement-nudge">{([['front','Bring to front'],['forward','Bring forward'],['backward','Send backward'],['back','Send to back']] as const).map(([command,label])=><button className="secondary" key={command} disabled={protectedLayer||busy||!!p.wrap&&p.mode!=='free'} onClick={()=>apply(()=>placementStack(data,id,command))}>{label}</button>)}</div>
  <button className="secondary" disabled={protectedLayer||busy||!entry.block.props.design?.placement} onClick={()=>apply(()=>updatePlacement(data,id))}>Reset to normal layout</button>
  {protectedLayer&&<p className="warning">Unlock the layer, its parent or its descendants before moving it.</p>}</>}
  {error&&<p className="warning" role="alert">{error}</p>}
  </aside><div className="placement-canvas-scroll"><div ref={canvas} className="placement-canvas" aria-label="Composition canvas" onPointerDown={down} onPointerMove={move} onPointerUp={e=>end(e)} onPointerCancel={e=>end(e,true)}>
   {entry&&<style>{'.placement-canvas .'+nodeClass(id)+'{outline:2px solid #24775a!important;outline-offset:-2px;'+(p.mode==='free'&&!protectedLayer?'cursor:grab;touch-action:none;':'')+'}'}</style>}
   <Render config={config} data={data}/>
  </div></div></div>
 </div>;
}
