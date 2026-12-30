import {geometryAt,PlacementSchema,type Breakpoint,type Geometry,type Placement} from '../../../packages/design/index.ts';
import {assertLocked,layerEntries,supportsFloat,type LayerEntry} from './layers.ts';
import {editable} from './toolbox.ts';
import {validateTrial,type TrialData} from './trial.ts';
export const arrangements=['align-left','align-center','align-right','align-top','align-middle','align-bottom','distribute-x','distribute-y','equal-gap-x','equal-gap-y','equal-width','equal-height'] as const;
export type Arrangement=typeof arrangements[number];
export const arrangementLabels:Record<Arrangement,string>={'align-left':'Align left edges','align-center':'Align horizontal centers','align-right':'Align right edges','align-top':'Align top edges','align-middle':'Align vertical centers','align-bottom':'Align bottom edges','distribute-x':'Distribute horizontally','distribute-y':'Distribute vertically','equal-gap-x':'Equal horizontal gaps','equal-gap-y':'Equal vertical gaps','equal-width':'Make equal width','equal-height':'Make equal height'};
export const selectable=(r:LayerEntry)=>editable(r)&&!r.ancestorHidden&&!r.block.props.hidden;
export function selectionRows(data:TrialData,ids:string[]){
 const rows=layerEntries(data),set=new Set(ids),selected=rows.filter(r=>set.has(r.id));
 if(!ids.length||set.size!==ids.length||selected.length!==ids.length||selected.some(r=>!selectable(r)||r.parent!==selected[0]!.parent))throw Error('Choose visible unlocked siblings on one surface.');
 return selected;
}
export function freeSelection(data:TrialData,ids:string[],bp:Breakpoint){
 const selected=selectionRows(data,ids),rows=layerEntries(data);
 return selected.map(r=>{
  const p=r.block.props.design?.placement;
  if(!p||p.wrap||!supportsFloat(rows,r)||geometryAt(p,bp).mode!=='free'||(r.block.type==='Shape'&&r.block.props.shape.kind==='connector'&&(r.block.props.shape.startAttachment||r.block.props.shape.endAttachment)))throw Error('Use custom free positioning for each selected sibling. Attached connectors follow their targets.');
  const g=geometryAt(p,bp);return {id:r.id,placement:p,geometry:{...g,x:Math.min(g.x,100-g.width)}};
 });
}
type Located=ReturnType<typeof freeSelection>[number];
export function translation(items:Located[],dx:number,dy:number){
 if(!items.length||!Number.isFinite(dx)||!Number.isFinite(dy))throw Error('Invalid movement');
 const x=Math.max(-Math.min(...items.map(i=>i.geometry.x)),Math.min(Math.round(dx),Math.min(...items.map(i=>100-i.geometry.width-i.geometry.x))));
 const y=Math.max(-Math.min(...items.map(i=>i.geometry.y)),Math.min(Math.round(dy),Math.min(...items.map(i=>6000-i.geometry.y))));
 return {x,y};
}
function commit(input:TrialData,items:Located[],bp:Breakpoint,geometries:Geometry[]){
 const d=validateTrial(input),rows=layerEntries(d);
 items.forEach((item,i)=>{const row=rows.find(r=>r.id===item.id)!,g=geometries[i]!,p=item.placement;
  const next:Placement=bp==='desktop'?{...p,...g}:{...p,[bp]:g};
  row.block.props.design={...row.block.props.design,placement:PlacementSchema.parse(next)};
 });
 const next=validateTrial(d);assertLocked(input,next);return next;
}
export function moveSelection(input:TrialData,ids:string[],bp:Breakpoint,dx:number,dy:number){
 const items=freeSelection(input,ids,bp),delta=translation(items,dx,dy);return commit(input,items,bp,items.map(i=>({...i.geometry,x:i.geometry.x+delta.x,y:i.geometry.y+delta.y})));
}
export function arrangeSelection(input:TrialData,ids:string[],bp:Breakpoint,command:Arrangement){
 if(!arrangements.includes(command))throw Error('Unknown arrangement');
 const items=freeSelection(input,ids,bp);if(items.length<2)throw Error('Select two or more freely positioned elements.');
 const g=items.map(i=>({...i.geometry})),first=g[items.findIndex(i=>i.id===ids[0])]!,minX=Math.min(...g.map(v=>v.x)),maxX=Math.max(...g.map(v=>v.x+v.width)),minY=Math.min(...g.map(v=>v.y)),maxY=Math.max(...g.map(v=>v.y+v.height));
 if(command.startsWith('distribute')||command.startsWith('equal-gap')){
  if(g.length<3)throw Error('Select at least three elements to distribute.');
  const axis=command.endsWith('-x')?'x':'y',size=axis==='x'?'width':'height',sorted=[...g].sort((a,b)=>a[axis]-b[axis]),start=sorted[0]![axis],last=sorted.at(-1)!;
  if(command.startsWith('equal-gap')){const gap=(last[axis]+last[size]-start-sorted.reduce((sum,v)=>sum+v[size],0))/(sorted.length-1);if(gap<0)throw Error('Not enough space for equal non-overlapping gaps.');let cursor=start;for(const v of sorted){v[axis]=Math.round(cursor);cursor+=v[size]+gap;}}
  else {const a=start+sorted[0]![size]/2,b=last[axis]+last[size]/2;sorted.forEach((v,i)=>v[axis]=Math.round(a+(b-a)*i/(sorted.length-1)-v[size]/2));}
 }else for(const v of g){
  switch(command){case 'align-left':v.x=minX;break;case 'align-center':v.x=Math.round((minX+maxX-v.width)/2);break;case 'align-right':v.x=maxX-v.width;break;case 'align-top':v.y=minY;break;case 'align-middle':v.y=Math.round((minY+maxY-v.height)/2);break;case 'align-bottom':v.y=maxY-v.height;break;case 'equal-width':v.width=first.width;break;case 'equal-height':v.height=first.height;break;}
 }
 if(g.some(v=>v.x<0||v.x+v.width>100||v.y<0||v.y>6000))throw Error('Arrangement would cross the surface bounds.');
 return commit(input,items,bp,g);
}
export type Rect={left:number;top:number;width:number;height:number};
export function intersects(a:Rect,b:Rect){return a.left<=b.left+b.width&&a.left+a.width>=b.left&&a.top<=b.top+b.height&&a.top+a.height>=b.top;}
