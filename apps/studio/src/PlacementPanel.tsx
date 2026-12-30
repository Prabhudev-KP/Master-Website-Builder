import {hasImageEdit} from '../../../packages/media/index.ts';
import {newFeature} from './releasePreview.ts';
import {useRef,useState,useMemo,useLayoutEffect,type PointerEvent} from 'react';
import {Render} from '@puckeditor/core';
import {defaultPlacement,defaultWrap,nodeClass,wrapModes,wrapLabels,withWrap,isFloatWrap,effectivePlacement,geometryAt,snapGeometry,blendModes,boxAt,resizeRect,handles,type ResizeHandle,type Box,type WrapMode,type Placement,type Geometry,type Breakpoint} from '../../../packages/design/index.ts';
import {editorPlacementCss,layerEntries,placementStack,updatePlacement,supportsFloat,layerDestinations,reparentLayer,updateBox} from './layers.ts';
import {TransformControls} from './TransformControls.tsx';
import {mediaContour} from './media.ts';
import {pageList} from './pages.ts';
import {makeConfig} from './config.tsx';
import {walkTrial,type TrialData} from './trial.ts';
import type {WorkspaceProject} from './projects.ts';

const bounded=(x:number,low:number,high:number)=>Math.max(low,Math.min(high,Math.round(x)));
export function PlacementPanel({project,data,scope,onApply,onClose,initialId=''}:{initialId?:string;project:WorkspaceProject;data:TrialData;scope:string;onApply:(data:TrialData)=>void;onClose:()=>void}){
 const rows=layerEntries(data),[id,setId]=useState(initialId),[error,setError]=useState(''),[busy,setBusy]=useState(false),[viewport,setViewport]=useState<Breakpoint>('desktop'),[snap,setSnap]=useState(false),[destination,setDestination]=useState(''),[guide,setGuide]=useState<{x:number;y:number;left:number;top:number;width:number;height:number}>();
 const entry=rows.find(r=>r.id===id),p=entry?.block.props.design?.placement??{...defaultPlacement,mode:'flow' as const,z:0};
 const protectedLayer=!entry||entry.ancestorLocked||walkTrial([entry.block]).some(b=>b.props.locked);
 const floatAllowed=!!entry&&scope!=='layout'&&supportsFloat(rows,entry);
 const geometry=geometryAt(p,viewport),desktop=viewport==='desktop',freeAllowed=!(scope==='layout'&&entry?.depth===0),destinations=scope==='layout'?[]:layerDestinations(data,id);
 const assetId=entry?.block.type==='Image'&&entry.block.props.ratio==='auto'&&!entry.block.props.caption&&!hasImageEdit(entry.block.props.imageEdit)?entry.block.props.assetId:undefined;
 const asset=project.media?.find(a=>a.id===assetId);
 const wrap=p.wrap??defaultWrap, isFloat=isFloatWrap(wrap.mode), sized=geometry.mode==='free'||desktop&&(isFloat||wrap.mode==='top-bottom');
 const active=effectivePlacement(p,floatAllowed,asset?.id);
 const canvas=useRef<HTMLDivElement>(null);
 const [bounds,setBounds]=useState<{left:number;top:number;width:number;height:number}>();
 const [ghost,setGhost]=useState<{left:number;top:number;width:number;height:number;rotation?:number}>();
 const box=boxAt(entry?.block.props.design,viewport);
 const resize=useRef<{handle:ResizeHandle|'rotate';x:number;y:number;width:number;height:number;parentWidth:number;angle:number;cx:number;cy:number;target:HTMLElement}|null>(null);
 useLayoutEffect(()=>{
  const root=canvas.current,target=root?.querySelector<HTMLElement>('.'+nodeClass(id));if(!root||!target||!target.getClientRects().length){setBounds(undefined);return;}
  const measure=()=>{const current=root.querySelector<HTMLElement>('.'+nodeClass(id));if(!current||!current.getClientRects().length)return;const c=root.getBoundingClientRect(),r=current.getBoundingClientRect();const next={left:r.left-c.left,top:r.top-c.top,width:r.width,height:r.height};setBounds(old=>old&&Object.entries(next).every(([k,v])=>Math.abs(old[k as keyof typeof old]-v)<.1)?old:next);};
  measure();const observer=new ResizeObserver(measure);observer.observe(root);observer.observe(target);return ()=>observer.disconnect();
 },[id,data,viewport]);
 const drag=useRef<{element:HTMLElement;pointer:number;x:number;y:number;left:number;top:number;width:number;initial:Geometry;next:Geometry;parent:HTMLElement}|null>(null);
 const config=useMemo(()=>makeConfig(project.brand,pageList(project),project.media??[],editorPlacementCss(data,viewport),viewport),[data,project,viewport]);
 const apply=(fn:()=>TrialData)=>{setError('');try{onApply(fn());}catch(e){setError(e instanceof Error?e.message:'Unable to position layer');}};
 const patch=(change:Partial<Placement>)=>apply(()=>updatePlacement(data,id,{...p,...change}));
 const setGeometry=(change:Partial<Geometry>)=>{const next={...geometry,...change};if(desktop)patch({...next,...(change.mode&&change.mode!==geometry.mode?{wrap:undefined,z:next.mode==='free'?p.z||1:p.z}:{})});else patch({[viewport]:next,z:next.mode==='free'?p.z||1:p.z});};
 const boxChange=(v:Box|undefined)=>apply(()=>updateBox(data,id,viewport,v));
 const ownBox=(desktop?entry?.block.props.design?.box:entry?.block.props.design?.[viewport]?.box)??{};
 function changeSize(handle:ResizeHandle,dx:number,dy:number,base:{width:number;height:number;parentWidth:number},lock=!!box.aspectLock){
  if(protectedLayer||busy||geometry.mode==='free'&&!base.parentWidth)return;
  const next=resizeRect(base.width,base.height,dx,dy,handle,lock);
  if(geometry.mode==='free'&&!(!desktop&&p.wrap)){
   const width=bounded(next.width*100/base.parentWidth,5,100),height=bounded(next.height,32,1600);
   setGeometry({width,height,x:bounded(Math.min(geometry.x,100-geometry.width)+next.dx*100/base.parentWidth,0,100-width),y:bounded(geometry.y+next.dy,0,6000)});
  }else if(!sized){
   const w=bounded(next.width,1,9999),h=bounded(next.height,1,9999);
   boxChange({...ownBox,...(handle.includes('e')||handle.includes('w')||lock?{width:w+'px'}:{}),...(handle.includes('n')||handle.includes('s')||lock?{height:h+'px'}:{})});
  }
 }
 function startResize(e:PointerEvent<HTMLButtonElement>,handle:ResizeHandle|'rotate'){
  e.stopPropagation();e.preventDefault();const target=canvas.current?.querySelector<HTMLElement>('.'+nodeClass(id));if(!target||protectedLayer||busy)return;
  const r=target.getBoundingClientRect(),parent=geometry.mode==='free'?target.offsetParent:target.parentElement;
  const cx=r.left+r.width/2,cy=r.top+r.height/2;
  resize.current={handle,x:e.clientX,y:e.clientY,width:target.offsetWidth,height:target.offsetHeight,parentWidth:(parent as HTMLElement|null)?.clientWidth??0,cx,cy,angle:Math.atan2(e.clientY-cy,e.clientX-cx)*180/Math.PI,target};canvas.current?.setPointerCapture(e.pointerId);
 }
 function previewResize(e:PointerEvent<HTMLDivElement>){
  const d=resize.current;if(!d||!bounds)return;e.stopPropagation();
  if(d.handle==='rotate'){const angle=Math.atan2(e.clientY-d.cy,e.clientX-d.cx)*180/Math.PI;setGhost({...bounds,rotation:angle-d.angle});}
  else {const next=resizeRect(d.width,d.height,e.clientX-d.x,e.clientY-d.y,d.handle,!!box.aspectLock||e.shiftKey);setGhost({left:bounds.left+next.dx,top:bounds.top+next.dy,width:next.width,height:next.height});}
 }
 function finishResize(e:PointerEvent<HTMLDivElement>,cancel=false){
  e.stopPropagation();const d=resize.current;resize.current=null;setGhost(undefined);if(!d||cancel)return;
  if(d.handle==='rotate'){const angle=Math.atan2(e.clientY-d.cy,e.clientX-d.cx)*180/Math.PI;boxChange({...ownBox,rotation:Math.round(((box.rotation??0)+angle-d.angle+540)%360-180)});}
  else changeSize(d.handle,e.clientX-d.x,e.clientY-d.y,d,!!box.aspectLock||e.shiftKey);
 }
 const layerChange=(value:string)=>{setId(value);setDestination('');};
 async function chooseWrap(mode:WrapMode){
  if(protectedLayer||busy||!desktop)return;setError('');setBusy(true);
  try{
   const next={mode,side:wrap.side,gap:wrap.gap,...(mode==='tight'||mode==='through'?{contour:asset?await mediaContour(asset,mode):undefined}:{})};
   if((mode==='tight'||mode==='through')&&!next.contour)throw new Error('Choose an image with original aspect ratio and no caption first.');
   onApply(updatePlacement(data,id,withWrap(p,next)));
  }catch(e){setError(e instanceof Error?e.message:'Unable to set wrapping');}finally{setBusy(false);}
 }
 function down(e:PointerEvent<HTMLDivElement>){
  if(protectedLayer||geometry.mode!=='free'||!desktop&&!!p.wrap||e.button!==0||!(e.target instanceof Element))return;
  const element=e.target.closest<HTMLElement>('.'+nodeClass(id));if(!element||!canvas.current?.contains(element))return;
  const parent=element.offsetParent as HTMLElement|null;
  if(!parent||parent.clientWidth<=0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  drag.current={element,pointer:e.pointerId,left:Math.min(geometry.x,100-geometry.width),top:geometry.y,x:e.clientX,y:e.clientY,width:parent.clientWidth,initial:geometry,next:geometry,parent};
 }
 function move(e:PointerEvent<HTMLDivElement>){
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
  const peers=rows.filter(r=>r.id!==id&&r.parent===entry?.parent&&!r.ancestorHidden&&!r.block.props.hidden).flatMap(r=>r.block.props.design?.placement?[geometryAt(r.block.props.design.placement,viewport)]:[]);
  const next=snapGeometry(d.left+(e.clientX-d.x)*100/d.width,d.top+e.clientY-d.y,d.initial,peers,snap);d.next={...d.initial,...next};
  if(snap&&canvas.current){const surface=d.parent.getBoundingClientRect(),c=canvas.current.getBoundingClientRect();const left=surface.left-c.left,top=surface.top-c.top;setGuide({left,top,width:surface.width,height:surface.height,x:left+next.x*surface.width/100,y:top+next.y});}
  d.element.style.setProperty('left',d.next.x+'%','important');d.element.style.setProperty('top',d.next.y+'px','important');
 }
 function end(e:PointerEvent<HTMLDivElement>,cancel=false){
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
  drag.current=null;setGuide(undefined);d.element.style.removeProperty('left');d.element.style.removeProperty('top');
  if(!cancel)setGeometry(d.next);
 }
 const fields=[['x','X (% of surface)',0,100],['y','Y (px)',0,6000],['width','Width (%)',5,100],['height','Height (px)',32,1600],['z','Layer level',-1000,1000]] as const;
 return <div className="placement-panel pages-panel" role="dialog" aria-modal="true" aria-label="Free positioning" onKeyDown={e=>{if(e.key==='Escape'&&!busy)onClose();}}>
  <div className="pages-panel-head"><div><h2>Free positioning</h2><p className="muted">Select a layer and enable Free to move. Drag that layer on the canvas, or enter precise coordinates. Desktop positions are inherited by tablet. Mobile returns to flow unless you enable a mobile position.</p></div><button className="secondary" disabled={busy} onClick={onClose}>Close</button></div>
  <div className="placement-workspace"><aside className="placement-controls">
  <label>Positioning viewport<select aria-label="Positioning viewport" value={viewport} disabled={busy} onChange={e=>setViewport(e.target.value as Breakpoint)}><option value="desktop">Desktop</option><option value="tablet">Tablet (768–1023px)</option><option value="mobile">Mobile (≤767px)</option></select></label>
  <label><input type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/> Snap to grid and nearby layers</label>
  <label>Layer<select aria-label="Position layer" disabled={busy} value={id} onChange={e=>layerChange(e.target.value)}><option value="">Select a layer</option>{rows.map((r,i)=><option key={r.id} value={r.id}>{'· '.repeat(r.depth)+r.block.type+' '+(i+1)+('title'in r.block.props?' — '+String(r.block.props.title).slice(0,28):'')}</option>)}</select></label>
  {entry&&<><label><input type="checkbox" checked={geometry.mode==='free'} disabled={protectedLayer||busy||!freeAllowed||!desktop&&!!p.wrap} onChange={e=>setGeometry({mode:e.target.checked?'free':'flow'})}/> Free to move</label>
  {!desktop&&<small>{p.wrap?'Choose Custom / normal layout on desktop to enable breakpoint overrides.':p[viewport]?'Custom position for this viewport.':'Using default responsive behavior. Change a coordinate or toggle Free to move to customize.'}</small>}
  {!desktop&&p[viewport]&&<button className="secondary" disabled={protectedLayer||busy} onClick={()=>patch({[viewport]:undefined})}>Reset viewport override</button>}
  {scope==='layout'&&entry.depth===0&&<small>Shared header/footer stay in document flow; position their nested elements instead.</small>}
   <label>Text wrapping<select aria-label="Text wrapping" value={p.wrap?.mode??''} disabled={protectedLayer||busy||!desktop} onChange={e=>{if(e.target.value)void chooseWrap(e.target.value as WrapMode);else patch({wrap:undefined});}}><option value="">Custom / normal layout</option>{wrapModes.map(mode=><option key={mode} value={mode} disabled={((isFloatWrap(mode)||mode==='top-bottom')&&!floatAllowed)||((mode==='tight'||mode==='through')&&!asset)||((mode==='behind'||mode==='front')&&scope==='layout'&&entry.depth===0)}>{wrapLabels[mode]}</option>)}</select></label>
  {busy&&<small role="status">Calculating image contour…</small>}
  {p.wrap&&active?.wrap?.mode!==p.wrap.mode&&<small className="warning">This context or changed image cannot use the stored wrap. Showing {wrapLabels[active?.wrap?.mode??'inline']} instead.</small>}
  {desktop&&(p.tablet||p.mobile)&&<small>Choosing a wrapping preset resets separate viewport positions.</small>}
  {desktop&&isFloat&&<label>Wrap side<select aria-label="Wrap side" value={wrap.side} disabled={protectedLayer||busy} onChange={e=>patch({wrap:{...wrap,side:e.target.value as 'left'|'right'}})}><option value="left">Left</option><option value="right">Right</option></select></label>}
  {desktop&&(isFloat||wrap.mode==='top-bottom')&&<label>Text gap (px)<input aria-label="Text gap (px)" type="number" min="0" max="48" value={wrap.gap} disabled={protectedLayer||busy} onChange={e=>patch({wrap:{...wrap,gap:bounded(Number(e.target.value)||0,0,48)}})}/></label>}
  {desktop&&isFloat&&<small>Place this layer before the text it should wrap. Floating wrap is supported at the page root and within composition canvas groups. Tight follows a convex image outline; Through follows open edge recesses, not enclosed holes.</small>}
  {fields.map(([key,label,min,max])=><label key={key}>{label}<input type="number" aria-label={label} min={min} max={max} value={key==='z'?p.z:geometry[key]} disabled={protectedLayer||busy||(!desktop&&!!p.wrap)||(key==='width'?!sized:key==='z'?!!p.wrap&&p.mode!=='free':geometry.mode!=='free')} onChange={e=>{const value=bounded(Number(e.target.value)||0,min,max);if(key==='z')patch({z:value});else setGeometry({[key]:value});}}/></label>)}
  <div className="placement-nudge">{(['up','down','left','right'] as const).map(d=><button className="secondary" key={d} disabled={protectedLayer||busy||geometry.mode!=='free'||!desktop&&!!p.wrap} onClick={()=>setGeometry(d==='up'||d==='down'?{y:bounded(geometry.y+(d==='up'?-8:8),0,6000)}:{x:bounded(geometry.x+(d==='left'?-1:1),0,100-geometry.width)})}>Nudge {d}</button>)}</div>
  {geometry.mode==='free'&&<div className="placement-nudge">{(['left','center','right'] as const).map(a=><button key={a} className="secondary" disabled={protectedLayer||busy||!desktop&&!!p.wrap} onClick={()=>setGeometry({x:Math.round(a==='left'?0:a==='right'?100-geometry.width:(100-geometry.width)/2)})}>Align {a}</button>)}</div>}
  <h3 {...newFeature("0.0.23")}>Size & transform</h3>
  <TransformControls design={entry.block.props.design} breakpoint={viewport} disabled={protectedLayer||busy} text={['Paragraph','NavItem','Logo','Footer'].includes(entry.block.type)} onChange={boxChange}/>
  <h3>Compositing</h3>
  <label>Opacity (%)<input type="number" aria-label="Layer opacity (%)" min={0} max={100} value={p.opacity??100} disabled={protectedLayer||busy} onChange={e=>patch({opacity:bounded(Number(e.target.value)||0,0,100)})}/></label>
  <label>Blend mode<select aria-label="Blend mode" value={p.blend??'normal'} disabled={protectedLayer||busy} onChange={e=>patch({blend:e.target.value as typeof blendModes[number]})}>{blendModes.map(b=><option key={b} value={b}>{b}</option>)}</select></label>
  <label><input type="checkbox" checked={!!p.isolate} disabled={protectedLayer||busy} onChange={e=>patch({isolate:e.target.checked})}/> Isolate layer / group blending</label>
  {destinations.length>0&&<><label>Move to surface<select aria-label="Composition destination" disabled={protectedLayer||busy} value={destination} onChange={e=>setDestination(e.target.value)}><option value="">Choose a compatible container</option>{destinations.map(d=><option key={d.key} value={d.key}>{d.label}</option>)}</select></label><button className="secondary" disabled={protectedLayer||busy||!destinations.some(d=>d.key===destination)} onClick={()=>{apply(()=>reparentLayer(data,id,destination));setDestination('');}}>Move selected layer</button><small>Coordinates stay relative to the new surface. Use alignment or drag to reposition.</small></>}
  <h3>Stacking</h3><div className="placement-nudge">{([['front','Bring to front'],['forward','Bring forward'],['backward','Send backward'],['back','Send to back']] as const).map(([command,label])=><button className="secondary" key={command} disabled={protectedLayer||busy||!!p.wrap&&p.mode!=='free'} onClick={()=>apply(()=>placementStack(data,id,command))}>{label}</button>)}</div>
  <button className="secondary" disabled={protectedLayer||busy||!entry.block.props.design?.placement} onClick={()=>apply(()=>updatePlacement(data,id))}>Reset to normal layout</button>
  {protectedLayer&&<p className="warning">Unlock the layer, its parent or its descendants before moving it.</p>}</>}
  {error&&<p className="warning" role="alert">{error}</p>}
  </aside><div className="placement-canvas-scroll"><div ref={canvas} className="placement-canvas" style={{width:viewport==='desktop'?'100%':viewport==='tablet'?900:390,minWidth:viewport==='desktop'?800:0,position:'relative'}} aria-label="Composition canvas" onPointerDown={down} onPointerMove={e=>resize.current?previewResize(e):move(e)} onPointerUp={e=>resize.current?finishResize(e):end(e)} onPointerCancel={e=>resize.current?finishResize(e,true):end(e,true)}>
   {entry&&<style>{'.placement-canvas .'+nodeClass(id)+'{outline:2px solid #24775a!important;outline-offset:-2px;'+(geometry.mode==='free'&&!protectedLayer?'cursor:grab;touch-action:none;':'')+'}'}</style>}
   <Render config={config} data={data}/>{bounds&&entry&&!protectedLayer&&!busy&&<div className="resize-overlay" style={bounds} aria-label="Transform handles" {...newFeature("0.0.23")}>{(!sized||geometry.mode==='free'&&(desktop||!p.wrap))&&handles.map(h=><button key={h} className={'resize-handle resize-'+h} aria-label={'Resize '+h} onPointerDown={e=>startResize(e,h)} onKeyDown={e=>{const delta=e.shiftKey?10:1;const dx=e.key==='ArrowLeft'?-delta:e.key==='ArrowRight'?delta:0,dy=e.key==='ArrowUp'?-delta:e.key==='ArrowDown'?delta:0;if(dx||dy){e.preventDefault();e.stopPropagation();const t=canvas.current?.querySelector<HTMLElement>('.'+nodeClass(id));if(t)changeSize(h,dx,dy,{width:t.offsetWidth,height:t.offsetHeight,parentWidth:(geometry.mode==='free'?(t.offsetParent as HTMLElement|null):t.parentElement)?.clientWidth??0});}}}/>)}
   <button className="resize-handle rotate-handle" aria-label="Rotate selected layer" onPointerDown={e=>startResize(e,'rotate')} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();boxChange({...ownBox,rotation:bounded((box.rotation??0)+(e.key==='ArrowLeft'?-5:5),-360,360)});}}}/></div>}{ghost&&<div className="resize-ghost" aria-hidden="true" style={{left:ghost.left,top:ghost.top,width:ghost.width,height:ghost.height,transform:ghost.rotation?'rotate('+ghost.rotation+'deg)':undefined}}/>}{guide&&<div aria-hidden="true" className="placement-guides"><i style={{left:guide.x,top:guide.top,height:guide.height}}/><b style={{top:guide.y,left:guide.left,width:guide.width}}/></div>}
  </div></div></div>
 </div>;
}
