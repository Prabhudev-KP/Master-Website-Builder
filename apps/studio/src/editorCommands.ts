import {childSlots,validateTrial,walkTrial,type TrialBlock,type TrialData} from './trial.ts';
import {assertLocked,layerEntries,canGroup} from './layers.ts';
import {editable} from './toolbox.ts';
import type {ComponentStyle} from '../../../packages/design/index.ts';

export type ElementClipboard={blocks:TrialBlock[]};
const allowedRoot=new Set(['Header','Footer','Group','Hero','Menu','Paragraph','Feature','Testimonial','FAQ','CTA','Image','Shape','Table','Chart','Drawing']);
function chosen(data:TrialData,ids:string[]){
 const rows=layerEntries(data),set=new Set(ids),selected=rows.filter(r=>set.has(r.id));
 if(!ids.length||set.size!==ids.length||selected.length!==ids.length||selected.some(r=>!editable(r)||r.parent!==selected[0]!.parent))throw new Error('Select unlocked sibling elements.');
 return selected;
}
function itemsFor(data:TrialData,parent:string){
 if(parent==='root')return data.content;
 for(const b of walkTrial(data.content))for(const slot of childSlots(b))if(b.props.id+':'+slot.name===parent)return slot.items;
 throw new Error('Container not found.');
}
function fresh(b:TrialBlock,plain:boolean):TrialBlock{
 const copy=structuredClone(b);
 for(const node of walkTrial([copy])){node.props.id='node-'+crypto.randomUUID();delete node.props.locked;if(plain){delete node.props.design;if(node.type==='Paragraph'||node.type==='Footer')delete node.props.rich;}}
 return copy;
}
export function copyElements(input:TrialData,ids:string[]):ElementClipboard{
 return {blocks:chosen(input,ids).map(r=>structuredClone(r.block))};
}
export function deleteElements(input:TrialData,ids:string[]){
 const data=validateTrial(input),rows=chosen(data,ids),items=itemsFor(data,rows[0]!.parent);
 for(const row of [...rows].reverse())items.splice(row.index,1);
 const next=validateTrial(data);assertLocked(input,next);return next;
}
export function pasteElements(input:TrialData,clip:ElementClipboard,target:string|undefined,plain=false,shared=false){
 const data=validateTrial(input),rows=layerEntries(data),row=target?rows.find(r=>r.id===target):undefined;
 if(target&&(!row||!editable(row)))throw new Error('Choose an unlocked insertion point.');
 const parent=row?.parent??'root',items=itemsFor(data,parent);
 if(shared&&parent==='root')throw new Error('Shared header and footer cannot be duplicated or pasted at the root.');
 if(parent==='root'&&clip.blocks.some(b=>!allowedRoot.has(b.type)))throw new Error('Choose a compatible nested container.');
 const copies=clip.blocks.map(b=>fresh(b,plain));const mapping=new Map(clip.blocks.flatMap(b=>walkTrial([b])).map((b,i)=>[b.props.id,copies.flatMap(b=>walkTrial([b]))[i]!.props.id]));for(const b of copies.flatMap(b=>walkTrial([b])))if(b.type==='Shape')for(const k of ['startAttachment','endAttachment'] as const){const a=b.props.shape[k],target=a&&mapping.get(a.target);if(a&&target)b.props.shape[k]={...a,target};else delete b.props.shape[k];}if(!copies.length)throw new Error('Clipboard is empty.');
 items.splice(row?row.index+1:items.length,0,...copies);
 const next=validateTrial(data);assertLocked(input,next);return {data:next,ids:copies.map(b=>b.props.id)};
}
export function duplicateElements(input:TrialData,ids:string[],shared=false){
 const selected=chosen(input,ids);return pasteElements(input,copyElements(input,ids),selected.at(-1)!.id,false,shared);
}
function appearance(style:ComponentStyle|undefined):ComponentStyle{
 if(!style)return {};
 const next:ComponentStyle=structuredClone(style);delete next.placement;delete next.box;
 if(next.tablet)delete next.tablet.box;if(next.mobile)delete next.mobile.box;return next;
}
export function pasteAppearance(input:TrialData,ids:string[],clip:ElementClipboard){
 if(clip.blocks.length!==1)throw new Error('Copy one source element to paste formatting.');
 const data=validateTrial(input),rows=chosen(data,ids);
 for(const row of rows){
  const old=row.block.props.design??{},src=appearance(clip.blocks[0]!.props.design);
  const merged={...src,...(old.placement?{placement:old.placement}:{}),...(old.box?{box:old.box}:{}),...((src.tablet||old.tablet?.box)?{tablet:{...src.tablet,...(old.tablet?.box?{box:old.tablet.box}:{})}}:{}),...((src.mobile||old.mobile?.box)?{mobile:{...src.mobile,...(old.mobile?.box?{box:old.mobile.box}:{})}}:{})};
  if(Object.keys(merged).length)row.block.props.design=merged;else delete row.block.props.design;
 }
 const next=validateTrial(data);assertLocked(input,next);return next;
}
export function groupCandidates(input:TrialData,ids:string[]){
 try{const rows=chosen(input,ids);return rows.length>=2&&rows.every(r=>canGroup(r.block))&&rows.at(-1)!.index-rows[0]!.index+1===rows.length&&(rows[0]!.parent==='root'||layerEntries(input).some(r=>r.block.type==='Group'&&rows[0]!.parent===r.id+':children'));}catch{return false;}
}
export function textClipboard(text:string):ElementClipboard{
 if(!text.trim()||text.length>4000)throw new Error('Clipboard text must contain 1–4000 characters.');
 return {blocks:[{type:'Paragraph',props:{id:'clipboard-text',text}}]};
}

export function paintFormatting(input:TrialData,ids:string[],clip:ElementClipboard){
 if(clip.blocks.length!==1)throw Error('Copy one source element for Format Painter.');
 const source=clip.blocks[0]!,data=validateTrial(input),rows=chosen(data,ids);
 if(rows.some(r=>r.ancestorHidden||r.block.props.hidden))throw Error('Choose visible targets.');
 const src=appearance(source.props.design);
 for(const {block:b} of rows){
  const old=b.props.design??{},same=source.type===b.type;
  const pick=(style:ComponentStyle|undefined,previous:ComponentStyle|undefined)=>{const result={...previous};for(const key of ['background','radius','borderWidth','padding'] as const){if(style?.[key]===undefined)delete result[key];else Object.assign(result,{[key]:style[key]});}return same?{...style,...(previous?.box?{box:previous.box}:{}),...(previous?.placement?{placement:previous.placement}:{})}:result;};
  const merged=pick(src,old);
  for(const bp of ['tablet','mobile'] as const){const sub=pick(src[bp],old[bp]);if(Object.keys(sub).length)merged[bp]=sub;else delete merged[bp];}
  if(Object.keys(merged).length)b.props.design=merged;else delete b.props.design;
  if(source.type==='Shape'&&b.type==='Shape'){const a=source.props.shape;const {fill,color,gradientColor,gradientAngle,strokeColor,strokeWidth,strokeStyle,radius,shadow,startArrow,endArrow}=a;b.props.shape={...b.props.shape,fill,color,gradientColor,gradientAngle,strokeColor,strokeWidth,strokeStyle,radius,shadow:structuredClone(shadow),startArrow,endArrow};}
 }
 const next=validateTrial(data);assertLocked(input,next);return next;
}
