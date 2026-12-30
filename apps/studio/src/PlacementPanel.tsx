import {hasImageEdit} from '../../../packages/media/index.ts';
import {newFeature} from './releasePreview.ts';
import {useRef,useState,useMemo,useLayoutEffect,useEffect,type PointerEvent} from 'react';
import {Render} from '@puckeditor/core';
import {defaultPlacement,defaultWrap,defaultGroup,nodeClass,wrapModes,wrapLabels,withWrap,isFloatWrap,effectivePlacement,geometryAt,snapGeometry,blendModes,boxAt,resizeRect,handles,type ResizeHandle,type Box,type WrapMode,type Placement,type Geometry,type Breakpoint} from '../../../packages/design/index.ts';
import {editorPlacementCss,layerEntries,placementStack,updatePlacement,supportsFloat,layerDestinations,reparentLayer,updateBox} from './layers.ts';
import {arrangements,arrangementLabels,arrangeSelection,freeSelection,moveSelection,selectable,translation,intersects,type Rect,type Arrangement} from './multiSelection.ts';
import {copyElements,deleteElements,duplicateElements,groupCandidates,paintFormatting,type ElementClipboard} from './editorCommands.ts';
import {applyToolbox,commandIds,commandInfo,compatible,selectionValue,type CommandId} from './toolbox.ts';
import {groupSelection,ungroup,toggleLayer} from './layers.ts';
import {GuideControls,GuideOverlay} from './CanvasGuides.tsx';
import {defaultGuides,snapToCanvasGuides,unzoom,type GuideSettings} from './canvasGuides.ts';
import {TransformControls} from './TransformControls.tsx';
import {mediaContour} from './media.ts';
import {pageList} from './pages.ts';
import {makeConfig} from './config.tsx';
import {walkTrial,type TrialData} from './trial.ts';
import type {WorkspaceProject} from './projects.ts';

const bounded=(x:number,low:number,high:number)=>Math.max(low,Math.min(high,Math.round(x)));
export function PlacementPanel({project,data,scope,onApply,onClose,initialId='',initialMulti=false,onUndo,onRedo,canUndo,canRedo}:{initialId?:string;initialMulti?:boolean;onUndo:()=>void;onRedo:()=>void;canUndo:boolean;canRedo:boolean;project:WorkspaceProject;data:TrialData;scope:string;onApply:(data:TrialData)=>void;onClose:()=>void}){
 const rows=layerEntries(data),[id,setId]=useState(initialId),[error,setError]=useState(''),[busy,setBusy]=useState(false),[viewport,setViewport]=useState<Breakpoint>('desktop'),[snap,setSnap]=useState(false),[destination,setDestination]=useState(''),[guide,setGuide]=useState<{x:number;y:number;left:number;top:number;width:number;height:number}>();
 const mark=newFeature('0.0.32'),viewMark=newFeature('0.0.33');
 const [guideViews,setGuideViews]=useState<Partial<Record<Breakpoint,GuideSettings>>>({}),[zoom,setZoom]=useState(100),[focus,setFocus]=useState(false),[outline,setOutline]=useState(false),[availableWidth,setAvailableWidth]=useState(1000),[canvasHeight,setCanvasHeight]=useState(600);
 const view=guideViews[viewport]??defaultGuides,changeGuides=(v:GuideSettings)=>setGuideViews(old=>({...old,[viewport]:v})),scale=zoom/100,baseWidth=viewport==='desktop'?Math.max(800,availableWidth):viewport==='tablet'?900:390;
 const scroll=useRef<HTMLDivElement>(null);
 const [multi,setMulti]=useState(initialMulti),[surface,setSurface]=useState(()=>rows.find(r=>r.id===initialId)?.parent??'root'),[picked,setPicked]=useState<string[]>(initialId?[initialId]:[]),[marquee,setMarquee]=useState<Rect>(),[painter,setPainter]=useState<ElementClipboard|null>(null),[persistent,setPersistent]=useState(false),[batchCommand,setBatchCommand]=useState<Arrangement>('align-left'),[batchColor,setBatchColor]=useState('#28967c'),[batchProperty,setBatchProperty]=useState<CommandId>('fontWeight');
 const candidates=rows.filter(r=>r.parent===surface&&selectable(r)&&!(scope==='layout'&&r.depth===0)),selectedIds=picked.filter(k=>candidates.some(r=>r.id===k));
 const selectedRows=candidates.filter(r=>selectedIds.includes(r.id));
 const sharedProperties=commandIds.filter(k=>commandInfo(k).target==='design'&&k!=='textRole'&&selectedRows.length>0&&selectedRows.every(r=>compatible(k,r)));const property=sharedProperties.includes(batchProperty)?batchProperty:sharedProperties[0];const propertySpec=property?commandInfo(property):undefined,propertyValue=property?selectionValue(property,selectedRows,viewport):undefined;
 const freeItems=(()=>{try{return freeSelection(data,selectedIds,viewport);}catch{return [];}})();
 const batchDrag=useRef<{kind:'marquee'|'move';pointer:number;startX:number;startY:number;left:number;top:number;base:string[];additive:boolean;items:ReturnType<typeof freeSelection>;elements:HTMLElement[];width:number;dx:number;dy:number}|null>(null);
 const entry=rows.find(r=>r.id===id),p=entry?.block.props.design?.placement??{...defaultPlacement,mode:'flow' as const,z:0};
 const protectedLayer=!entry||entry.ancestorLocked||walkTrial([entry.block]).some(b=>b.props.locked);
 const floatAllowed=!!entry&&scope!=='layout'&&supportsFloat(rows,entry);
 const geometry=geometryAt(p,viewport),desktop=viewport==='desktop',freeAllowed=!(scope==='layout'&&entry?.depth===0),destinations=scope==='layout'?[]:layerDestinations(data,id);
 const assetId=entry?.block.type==='Image'&&entry.block.props.ratio==='auto'&&!entry.block.props.caption&&!hasImageEdit(entry.block.props.imageEdit)?entry.block.props.assetId:undefined;
 const asset=project.media?.find(a=>a.id===assetId);
 const wrap=p.wrap??defaultWrap, isFloat=isFloatWrap(wrap.mode), sized=geometry.mode==='free'||desktop&&(isFloat||wrap.mode==='top-bottom');
 const active=effectivePlacement(p,floatAllowed,asset?.id);
 const canvas=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{const e=scroll.current,c=canvas.current;if(!e||!c)return;const measure=()=>{setAvailableWidth(e.clientWidth);setCanvasHeight(c.clientHeight);};measure();const ro=new ResizeObserver(measure);ro.observe(e);ro.observe(c);return ()=>ro.disconnect();},[]);
 const [bounds,setBounds]=useState<{left:number;top:number;width:number;height:number}>();
 const [ghost,setGhost]=useState<{left:number;top:number;width:number;height:number;rotation?:number}>();
 const box=boxAt(entry?.block.props.design,viewport);
 const resize=useRef<{handle:ResizeHandle|'rotate';x:number;y:number;width:number;height:number;parentWidth:number;angle:number;cx:number;cy:number;target:HTMLElement}|null>(null);
 useLayoutEffect(()=>{
  const root=canvas.current,target=root?.querySelector<HTMLElement>('.'+nodeClass(id));if(!root||!target||!target.getClientRects().length){setBounds(undefined);return;}
  const measure=()=>{const current=root.querySelector<HTMLElement>('.'+nodeClass(id));if(!current||!current.getClientRects().length)return;const c=root.getBoundingClientRect(),r=current.getBoundingClientRect();const next={left:unzoom(r.left-c.left,scale),top:unzoom(r.top-c.top,scale),width:unzoom(r.width,scale),height:unzoom(r.height,scale)};setBounds(old=>old&&Object.entries(next).every(([k,v])=>Math.abs(old[k as keyof typeof old]-v)<.1)?old:next);};
  measure();const observer=new ResizeObserver(measure);observer.observe(root);observer.observe(target);return ()=>observer.disconnect();
 },[id,data,viewport,scale,baseWidth]);
 const drag=useRef<{element:HTMLElement;pointer:number;x:number;y:number;left:number;top:number;width:number;initial:Geometry;next:Geometry;parent:HTMLElement}|null>(null);
 const config=useMemo(()=>makeConfig(project.brand,pageList(project),project.media??[],editorPlacementCss(data,viewport),viewport,pageList(project).find(p=>p.id===scope)?.surface,project.fonts??[]),[data,project,viewport,scope]);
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
  else {const next=resizeRect(d.width,d.height,unzoom(e.clientX-d.x,scale),unzoom(e.clientY-d.y,scale),d.handle,!!box.aspectLock||e.shiftKey);setGhost({left:bounds.left+next.dx,top:bounds.top+next.dy,width:next.width,height:next.height});}
 }
 function finishResize(e:PointerEvent<HTMLDivElement>,cancel=false){
  e.stopPropagation();const d=resize.current;resize.current=null;setGhost(undefined);if(!d||cancel)return;
  if(d.handle==='rotate'){const angle=Math.atan2(e.clientY-d.cy,e.clientX-d.cx)*180/Math.PI;boxChange({...ownBox,rotation:Math.round(((box.rotation??0)+angle-d.angle+540)%360-180)});}
  else changeSize(d.handle,unzoom(e.clientX-d.x,scale),unzoom(e.clientY-d.y,scale),d,!!box.aspectLock||e.shiftKey);
 }
 const layerChange=(value:string)=>{setId(value);setDestination('');if(multi){setSurface(rows.find(r=>r.id===value)?.parent??'root');setPicked(value?[value]:[]);}};
 async function chooseWrap(mode:WrapMode){
  if(protectedLayer||busy||!desktop)return;setError('');setBusy(true);
  try{
   const next={mode,side:wrap.side,gap:wrap.gap,...(mode==='tight'||mode==='through'?{contour:asset?await mediaContour(asset,mode):undefined}:{})};
   if((mode==='tight'||mode==='through')&&!next.contour)throw new Error('Choose an image with original aspect ratio and no caption first.');
   onApply(updatePlacement(data,id,withWrap(p,next)));
  }catch(e){setError(e instanceof Error?e.message:'Unable to set wrapping');}finally{setBusy(false);}
 }
 function chooseBatch(ids:string[]){setPicked(ids);setId(ids[0]??'');}
 function paint(ids:string[]){if(!painter||!ids.length)return;apply(()=>paintFormatting(data,ids,painter));if(!persistent)setPainter(null);}
 function batchDown(e:PointerEvent<HTMLDivElement>){
  if(busy||e.button!==0||!(e.target instanceof Element)||!canvas.current)return;
  const target=e.target,root=canvas.current,hit=candidates.find(r=>target.closest('.'+nodeClass(r.id)));
  const additive=e.shiftKey||e.ctrlKey||e.metaKey;
  if(painter&&hit){e.preventDefault();paint([hit.id]);chooseBatch([hit.id]);return;}
  if(hit&&additive){e.preventDefault();chooseBatch(selectedIds.includes(hit.id)?selectedIds.filter(k=>k!==hit.id):[...selectedIds,hit.id]);return;}
  const rect=root.getBoundingClientRect(),base=additive?selectedIds:[];
  if(hit){const ids=selectedIds.includes(hit.id)?selectedIds:[hit.id];chooseBatch(ids);let items:ReturnType<typeof freeSelection>;try{items=freeSelection(data,ids,viewport);}catch{return;}
   const elements=items.map(i=>root.querySelector<HTMLElement>('.'+nodeClass(i.id))).filter((el):el is HTMLElement=>!!el),parent=elements[0]?.offsetParent as HTMLElement|null;if(elements.length!==items.length||!parent||elements.some(el=>el.offsetParent!==parent)||!parent.clientWidth)return;
   e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);batchDrag.current={kind:'move',pointer:e.pointerId,startX:e.clientX,startY:e.clientY,left:0,top:0,base:ids,additive:false,items,elements,width:parent.clientWidth,dx:0,dy:0};
  }else{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);if(!additive)chooseBatch([]);batchDrag.current={kind:'marquee',pointer:e.pointerId,startX:e.clientX,startY:e.clientY,left:rect.left,top:rect.top,base,additive,items:[],elements:[],width:0,dx:0,dy:0};setMarquee({left:unzoom(e.clientX-rect.left,scale),top:unzoom(e.clientY-rect.top,scale),width:0,height:0});}
 }
 function snapPageGuides(x:number,y:number,g:Geometry,width:number,parent:HTMLElement|null){const root=canvas.current?.getBoundingClientRect(),r=parent?.getBoundingClientRect();return snapToCanvasGuides(x,y,g,view,width,canvasHeight,scale,root&&r?{x:unzoom(r.left-root.left,scale),y:unzoom(r.top-root.top,scale),width:baseWidth}:undefined);}
 function batchMove(e:PointerEvent<HTMLDivElement>){
  const d=batchDrag.current;if(!d||d.pointer!==e.pointerId)return;
  if(d.kind==='marquee'){const left=Math.min(d.startX,e.clientX)-d.left,top=Math.min(d.startY,e.clientY)-d.top;setMarquee({left:unzoom(left,scale),top:unzoom(top,scale),width:unzoom(Math.abs(e.clientX-d.startX),scale),height:unzoom(Math.abs(e.clientY-d.startY),scale)});return;}
  let dx=unzoom(e.clientX-d.startX,scale)*100/d.width,dy=unzoom(e.clientY-d.startY,scale);if(surface==='root'&&view.snap){const parent=d.elements[0]?.offsetParent as HTMLElement|null;const g=d.items[0]!.geometry,point=snapPageGuides(g.x+dx,g.y+dy,g,d.width,parent);dx=point.x-g.x;dy=point.y-g.y;}const delta=translation(d.items,dx,dy);d.dx=delta.x;d.dy=delta.y;
  d.elements.forEach((el,i)=>{const g=d.items[i]!.geometry;el.style.setProperty('left',g.x+delta.x+'%','important');el.style.setProperty('top',g.y+delta.y+'px','important');});
 }
 function batchEnd(e:PointerEvent<HTMLDivElement>,cancel=false){
  const d=batchDrag.current;if(!d||d.pointer!==e.pointerId)return;batchDrag.current=null;setMarquee(undefined);
  if(d.kind==='move'){d.elements.forEach(el=>{el.style.removeProperty('left');el.style.removeProperty('top');});if(!cancel&&(d.dx||d.dy))apply(()=>moveSelection(data,d.base,viewport,d.dx,d.dy));return;}
  if(cancel||!canvas.current)return;
  const box={left:Math.min(d.startX,e.clientX),top:Math.min(d.startY,e.clientY),width:Math.abs(e.clientX-d.startX),height:Math.abs(e.clientY-d.startY)};
  if(box.width<3&&box.height<3)return;
  const hits=candidates.filter(r=>{const el=canvas.current?.querySelector<HTMLElement>('.'+nodeClass(r.id));return !!el?.getClientRects().length&&intersects(box,el.getBoundingClientRect());}).map(r=>r.id);
  chooseBatch([...new Set([...d.base,...hits])]);
 }
 useEffect(()=>()=>{batchDrag.current?.elements.forEach(el=>{el.style.removeProperty('left');el.style.removeProperty('top');});batchDrag.current=null;},[]);
 function batchKey(e:import('react').KeyboardEvent<HTMLDivElement>){
  if(!multi||e.target!==e.currentTarget)return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'){e.preventDefault();chooseBatch(candidates.map(r=>r.id));}
  else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&freeItems.length){e.preventDefault();const n=e.shiftKey?5:1;apply(()=>moveSelection(data,selectedIds,viewport,e.key==='ArrowLeft'?-n:e.key==='ArrowRight'?n:0,e.key==='ArrowUp'?-8*n:e.key==='ArrowDown'?8*n:0));}
 }
 function down(e:PointerEvent<HTMLDivElement>){if(multi){batchDown(e);return;}
  if(protectedLayer||geometry.mode!=='free'||!desktop&&!!p.wrap||e.button!==0||!(e.target instanceof Element))return;
  const element=e.target.closest<HTMLElement>('.'+nodeClass(id));if(!element||!canvas.current?.contains(element))return;
  const parent=element.offsetParent as HTMLElement|null;
  if(!parent||parent.clientWidth<=0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  drag.current={element,pointer:e.pointerId,left:Math.min(geometry.x,100-geometry.width),top:geometry.y,x:e.clientX,y:e.clientY,width:parent.clientWidth,initial:geometry,next:geometry,parent};
 }
 function move(e:PointerEvent<HTMLDivElement>){if(multi){batchMove(e);return;}
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
  const peers=rows.filter(r=>r.id!==id&&r.parent===entry?.parent&&!r.ancestorHidden&&!r.block.props.hidden).flatMap(r=>r.block.props.design?.placement?[geometryAt(r.block.props.design.placement,viewport)]:[]);
  let next=snapGeometry(d.left+unzoom(e.clientX-d.x,scale)*100/d.width,d.top+unzoom(e.clientY-d.y,scale),d.initial,peers,snap);if(entry?.parent==='root')next=snapPageGuides(next.x,next.y,d.initial,d.width,d.parent);d.next={...d.initial,...next};
  if(snap&&canvas.current){const surface=d.parent.getBoundingClientRect(),c=canvas.current.getBoundingClientRect();const left=unzoom(surface.left-c.left,scale),top=unzoom(surface.top-c.top,scale),width=unzoom(surface.width,scale),height=unzoom(surface.height,scale);setGuide({left,top,width,height,x:left+next.x*width/100,y:top+next.y});}
  d.element.style.setProperty('left',d.next.x+'%','important');d.element.style.setProperty('top',d.next.y+'px','important');
 }
 function end(e:PointerEvent<HTMLDivElement>,cancel=false){if(multi){batchEnd(e,cancel);return;}
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
  drag.current=null;setGuide(undefined);d.element.style.removeProperty('left');d.element.style.removeProperty('top');
  if(!cancel)setGeometry(d.next);
 }
 const fields=[['x','X (% of surface)',0,100],['y','Y (px)',0,6000],['width','Width (%)',5,100],['height','Height (px)',32,1600],['z','Layer level',-1000,1000]] as const;
 return <div className="placement-panel pages-panel" role="dialog" aria-modal="true" aria-label="Free positioning" onKeyDown={e=>{if(e.key==='Escape'&&!busy){if(multi&&(selectedIds.length||painter)){e.stopPropagation();chooseBatch([]);setPainter(null);}else onClose();}}}>
  <div className="pages-panel-head"><div><h2>Free positioning</h2><p className="muted">Select a layer and enable Free to move. Drag that layer on the canvas, or enter precise coordinates. Desktop positions are inherited by tablet. Mobile returns to flow unless you enable a mobile position.</p></div><div className="mwb-view-actions" {...viewMark}><label>Canvas zoom<select aria-label="Canvas zoom" value={zoom} onChange={e=>setZoom(Number(e.target.value))}>{[...new Set([25,50,75,100,125,150,175,200,zoom])].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n}%</option>)}</select></label><button {...viewMark} onClick={()=>setZoom(Math.max(25,Math.min(200,Math.floor(availableWidth/baseWidth*100))))}>Fit width</button><button {...viewMark} onClick={()=>setOutline(!outline)}>{outline?'Hide outline':'Outline view'}</button><button {...viewMark} onClick={()=>setFocus(!focus)}>{focus?'Show controls':'Focus canvas'}</button><button className="secondary" disabled={busy} onClick={onClose}>Close</button></div></div>
  <div className={'placement-workspace'+(focus?' mwb-canvas-focus':'')}><aside className="placement-controls" hidden={focus}>
  <GuideControls value={view} onChange={changeGuides} width={baseWidth} height={canvasHeight}/><details {...viewMark}><summary>Canvas navigation</summary>{rows.filter(r=>!r.ancestorHidden&&!r.block.props.hidden).map(r=><button key={r.id} onClick={()=>{layerChange(r.id);canvas.current?.querySelector('.'+nodeClass(r.id))?.scrollIntoView({block:'nearest',inline:'nearest'});}}>{'· '.repeat(r.depth)+r.block.type+' · '+r.id}</button>)}</details>
  <section className="mwb-batch-controls" {...mark}><label {...mark}><input type="checkbox" aria-label="Multi-element selection" checked={multi} onChange={e=>{setMulti(e.target.checked);setPainter(null);if(e.target.checked){setSurface(entry?.parent??'root');setPicked(entry&&selectable(entry)?[entry.id]:[]);}}}/> Multi-element selection</label>
  {multi&&<><label {...mark}>Selection surface<select aria-label="Selection surface" value={surface} onChange={e=>{setSurface(e.target.value);chooseBatch([]);}}><option value="root">Page surface</option>{rows.filter(r=>r.block.type==='Group'&&selectable(r)).map(r=><option key={r.id} value={r.id+':children'}>Group · {r.id}</option>)}</select></label>
  <p className="muted">Drag from empty canvas space to select. Shift/Ctrl/Command-click toggles elements. Drag a selected free element to move the selection together.</p><strong role="status">{selectedIds.length} elements selected</strong>
  <div className="placement-nudge"><button {...mark} onClick={()=>chooseBatch(candidates.map(r=>r.id))}>Select surface elements</button><button {...mark} onClick={()=>chooseBatch([])}>Clear selection</button></div>
  <details {...mark}><summary>Choose elements individually</summary>{candidates.map(r=><label key={r.id}><input type="checkbox" aria-label={'Select element '+r.id} checked={selectedIds.includes(r.id)} onChange={e=>chooseBatch(e.target.checked?[...selectedIds,r.id]:selectedIds.filter(k=>k!==r.id))}/>{r.block.type} · {r.id}</label>)}</details>
  <label {...mark}>Arrange selection<select aria-label="Arrange selection" value={batchCommand} onChange={e=>setBatchCommand(e.target.value as Arrangement)}>{arrangements.map(a=><option key={a} value={a}>{arrangementLabels[a]}</option>)}</select></label><button {...mark} disabled={freeItems.length<2||(batchCommand.startsWith('distribute')||batchCommand.startsWith('equal-gap'))&&freeItems.length<3} onClick={()=>apply(()=>arrangeSelection(data,selectedIds,viewport,batchCommand))}>Apply arrangement</button>
  <div className="placement-nudge">{(['left','right','up','down'] as const).map(dir=><button key={dir} {...mark} disabled={!freeItems.length} onClick={()=>apply(()=>moveSelection(data,selectedIds,viewport,dir==='left'?-1:dir==='right'?1:0,dir==='up'?-8:dir==='down'?8:0))}>Move selection {dir}</button>)}</div>
  <label {...mark}>Selection background<input aria-label="Selection background" type="color" value={batchColor} onChange={e=>setBatchColor(e.target.value)}/></label><button {...mark} disabled={!selectedIds.length} onClick={()=>apply(()=>applyToolbox(data,selectedIds,'background',batchColor,viewport))}>Apply background to selection</button>
  {property&&propertySpec&&propertyValue&&<details {...mark}><summary>More shared properties</summary><label>Property<select aria-label="Shared batch property" value={property} onChange={e=>setBatchProperty(e.target.value as CommandId)}>{sharedProperties.map(k=><option key={k} value={k}>{commandInfo(k).label}</option>)}</select></label>
  <small>{propertyValue.mixed?'Mixed values':propertyValue.value===undefined?'Default value':String(propertyValue.value)}</small>
  {propertySpec.kind==='select'?<select aria-label="Shared batch value" value={propertyValue.mixed?'':String(propertyValue.value??'')} onChange={e=>apply(()=>applyToolbox(data,selectedIds,property,e.target.value||undefined,viewport))}><option value="">Default / mixed</option>{propertySpec.options?.map(v=><option key={v}>{v}</option>)}</select>:propertySpec.kind==='color'?<input aria-label="Shared batch value" type="color" value={typeof propertyValue.value==='string'&&!propertyValue.mixed?propertyValue.value:'#808080'} onChange={e=>apply(()=>applyToolbox(data,selectedIds,property,e.target.value,viewport))}/>:<input aria-label="Shared batch value" key={property+String(propertyValue.value)+String(propertyValue.mixed)} type="number" min={propertySpec.min} max={propertySpec.max} defaultValue={propertyValue.mixed?'':String(propertyValue.value??'')} onBlur={e=>{if(e.target.value!=='')apply(()=>applyToolbox(data,selectedIds,property,Number(e.target.value),viewport));}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/>}
  <button {...mark} onClick={()=>apply(()=>applyToolbox(data,selectedIds,property,undefined,viewport))}>Reset shared property</button></details>}
  <div className="placement-nudge"><button {...mark} disabled={!groupCandidates(data,selectedIds)||scope==='layout'} onClick={()=>{apply(()=>groupSelection(data,selectedIds,freeItems.length===selectedIds.length?{...defaultGroup,mode:'canvas'}:defaultGroup));chooseBatch([]);}}>Group selection</button><button {...mark} disabled={selectedRows.length!==1||selectedRows[0]?.block.type!=='Group'} onClick={()=>{apply(()=>ungroup(data,selectedIds[0]!));chooseBatch([]);}}>Ungroup selection</button><button {...mark} disabled={!selectedIds.length||scope==='layout'&&surface==='root'} onClick={()=>apply(()=>duplicateElements(data,selectedIds,scope==='layout').data)}>Duplicate selection</button><button {...mark} disabled={!selectedIds.length||scope==='layout'&&surface==='root'} onClick={()=>{apply(()=>deleteElements(data,selectedIds));chooseBatch([]);}}>Delete selection</button><button {...mark} disabled={!selectedIds.length} onClick={()=>{apply(()=>selectedIds.reduce((d,k)=>toggleLayer(d,k,'locked'),data));chooseBatch([]);}}>Lock selection</button></div>
  <details open {...mark}><summary>Format Painter</summary><button {...mark} disabled={selectedIds.length!==1} onClick={()=>{try{setPainter(copyElements(data,selectedIds));}catch(e){setError(String(e));}}}>Copy source formatting</button><label><input type="checkbox" checked={persistent} onChange={e=>setPersistent(e.target.checked)}/> Keep painter active</label><button {...mark} disabled={!painter||!selectedIds.length} onClick={()=>paint(selectedIds)}>Apply copied formatting</button><button disabled={!painter} onClick={()=>setPainter(null)}>Stop painter</button><small>{painter?'Painter ready: click a target or choose targets using the checklist.':'Select one source first.'}</small></details>
  <div className="placement-nudge"><button {...mark} disabled={!canUndo} onClick={onUndo}>Undo selection edit</button><button {...mark} disabled={!canRedo} onClick={onRedo}>Redo selection edit</button></div>
  {!freeItems.length&&selectedIds.length>0&&<small>Move and arrange require custom free positioning on a compatible surface. Flow elements can still be selected, styled or grouped.</small>}</>}
  </section>
  <label>Positioning viewport<select aria-label="Positioning viewport" value={viewport} disabled={busy} onChange={e=>setViewport(e.target.value as Breakpoint)}><option value="desktop">Desktop</option><option value="tablet">Tablet (768–1023px)</option><option value="mobile">Mobile (≤767px)</option></select></label>
  <label><input type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/> Snap to grid and nearby layers</label>
  <label>Layer<select aria-label="Position layer" disabled={busy} value={id} onChange={e=>layerChange(e.target.value)}><option value="">Select a layer</option>{rows.map((r,i)=><option key={r.id} value={r.id}>{'· '.repeat(r.depth)+r.block.type+' '+(i+1)+('title'in r.block.props?' — '+String(r.block.props.title).slice(0,28):'')}</option>)}</select></label>
  {entry&&(!multi||selectedIds.length===1)&&<><label><input type="checkbox" checked={geometry.mode==='free'} disabled={protectedLayer||busy||!freeAllowed||!desktop&&!!p.wrap} onChange={e=>setGeometry({mode:e.target.checked?'free':'flow'})}/> Free to move</label>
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
  </aside><div ref={scroll} className="placement-canvas-scroll"><div ref={canvas} className="placement-canvas" style={{width:baseWidth,minWidth:0,zoom:scale,position:'relative',touchAction:multi?'none':undefined}} aria-label="Composition canvas" tabIndex={multi?0:undefined} onKeyDown={batchKey} onPointerDown={down} onPointerMove={e=>resize.current?previewResize(e):move(e)} onPointerUp={e=>resize.current?finishResize(e):end(e)} onPointerCancel={e=>resize.current?finishResize(e,true):end(e,true)}>
   {multi&&<style>{selectedIds.map(k=>'.placement-canvas .'+nodeClass(k)+'{outline:2px solid #2769dd!important;outline-offset:-2px;cursor:grab;touch-action:none;}').join('')}</style>}
   {multi&&marquee&&<div className="mwb-marquee" aria-label="Selection marquee" style={marquee}/>}
   {!multi&&entry&&<style>{'.placement-canvas .'+nodeClass(id)+'{outline:2px solid #24775a!important;outline-offset:-2px;'+(geometry.mode==='free'&&!protectedLayer?'cursor:grab;touch-action:none;':'')+'}'}</style>}
   {outline&&<style>{rows.map(r=>'.placement-canvas .'+nodeClass(r.id)+'{outline:1px dashed #2769dd!important;outline-offset:-1px;}').join('')}</style>}<GuideOverlay value={view} onChange={changeGuides} canvas={canvas} width={baseWidth} height={canvasHeight} scale={scale}/><Render config={config} data={data}/>{!multi&&bounds&&entry&&!protectedLayer&&!busy&&<div className="resize-overlay" style={bounds} aria-label="Transform handles" {...newFeature("0.0.23")}>{(!sized||geometry.mode==='free'&&(desktop||!p.wrap))&&handles.map(h=><button key={h} className={'resize-handle resize-'+h} aria-label={'Resize '+h} onPointerDown={e=>startResize(e,h)} onKeyDown={e=>{const delta=e.shiftKey?10:1;const dx=e.key==='ArrowLeft'?-delta:e.key==='ArrowRight'?delta:0,dy=e.key==='ArrowUp'?-delta:e.key==='ArrowDown'?delta:0;if(dx||dy){e.preventDefault();e.stopPropagation();const t=canvas.current?.querySelector<HTMLElement>('.'+nodeClass(id));if(t)changeSize(h,dx,dy,{width:t.offsetWidth,height:t.offsetHeight,parentWidth:(geometry.mode==='free'?(t.offsetParent as HTMLElement|null):t.parentElement)?.clientWidth??0});}}}/>)}
   <button className="resize-handle rotate-handle" aria-label="Rotate selected layer" onPointerDown={e=>startResize(e,'rotate')} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();boxChange({...ownBox,rotation:bounded((box.rotation??0)+(e.key==='ArrowLeft'?-5:5),-360,360)});}}}/></div>}{ghost&&<div className="resize-ghost" aria-hidden="true" style={{left:ghost.left,top:ghost.top,width:ghost.width,height:ghost.height,transform:ghost.rotation?'rotate('+ghost.rotation+'deg)':undefined}}/>}{guide&&<div aria-hidden="true" className="placement-guides"><i style={{left:guide.x,top:guide.top,height:guide.height}}/><b style={{top:guide.y,left:guide.left,width:guide.width}}/></div>}
  </div></div></div>
 </div>;
}
