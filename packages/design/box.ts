import {z} from 'zod';
import {geometryAt,isFloatWrap,type Breakpoint,type Placement} from './placement.ts';
export const sizeKeys=['width','height','minWidth','maxWidth','minHeight','maxHeight'] as const;
export const SizeSchema=z.union([z.enum(['auto','min-content','max-content','fit-content']),z.string().regex(/^(?:0|[1-9]\d{0,3})(?:\.\d{1,2})?(?:px|%|rem)$/)]).refine(v=>!v.endsWith('%')||parseFloat(v)<=100,'Percentage must be at most 100');
export const BoxSchema=z.strictObject({...Object.fromEntries(sizeKeys.map(k=>[k,SizeSchema.optional()])) as Record<typeof sizeKeys[number],z.ZodOptional<typeof SizeSchema>>,rotation:z.number().min(-360).max(360).optional(),scale:z.number().min(.1).max(3).optional(),flipX:z.boolean().optional(),flipY:z.boolean().optional(),aspectLock:z.boolean().optional(),margin:z.number().int().min(0).max(96).optional(),fontSize:z.number().int().min(8).max(160).optional()});
export type Box=z.infer<typeof BoxSchema>;
type BoxStyle={box?:Box;tablet?:{box?:Box};mobile?:{box?:Box};placement?:Placement};
export function boxAt(style:BoxStyle|undefined,b:Breakpoint):Box{
 return {...style?.box,...(b==='desktop'?{}:b==='tablet'?style?.tablet?.box:{...style?.tablet?.box,...style?.mobile?.box})};
}
export function boxCss(cls:string,style:BoxStyle|undefined,preview?:Breakpoint,wrapped=false,image=false,shape=false){
 if(!style||!style.box&&!style.tablet?.box&&!style.mobile?.box&&!((image||shape)&&style.placement))return '';
 const s='.'+cls+'.'+cls;
 const rule=(b:Breakpoint)=>{
  const v=boxAt(style,b),p=style.placement,placed=p&&(geometryAt(p,b).mode==='free'||b!=='mobile'&&p.wrap&&(isFloatWrap(p.wrap.mode)||p.wrap.mode==='top-bottom'));
  const declarations:string[]=[];
  if(!placed){
   for(const k of sizeKeys)if(v[k]!==undefined)declarations.push(k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+':'+v[k]+'!important');
   if(v.width!==undefined&&v.maxWidth===undefined)declarations.push('max-width:100%!important');
   if(v.margin!==undefined)declarations.push('margin:'+v.margin+'px!important');
   if(v.width!==undefined||v.height!==undefined)declarations.push('box-sizing:border-box!important','overflow-wrap:anywhere','overflow:auto',...(v.margin===undefined?['margin:0!important']:[]));
  }
  if(v.rotation!==undefined||v.scale!==undefined||v.flipX!==undefined||v.flipY!==undefined){
   const a=v.scale??1;declarations.push('transform:rotate('+(v.rotation??0)+'deg) scale('+(v.flipX?-a:a)+','+(v.flipY?-a:a)+')!important','transform-origin:center');
  }
  if(v.fontSize!==undefined)declarations.push('font-size:'+v.fontSize+'px!important');
  const sizedImage=image&&(p&&geometryAt(p,b).mode==='free'||v.height!==undefined&&!['auto','min-content','max-content','fit-content'].includes(v.height)&&!placed);
  const figure=wrapped?s+'>figure':s;
  const sizedShape=shape&&(p&&geometryAt(p,b).mode==='free'||v.height!==undefined&&!['auto','min-content','max-content','fit-content'].includes(v.height)&&!placed);
  const shapeRoot=wrapped?s+'>.mwb-shape':s;const shapeRule=sizedShape?shapeRoot+'{height:100%;min-height:0}'+shapeRoot+' .mwb-shape-art,'+shapeRoot+' .mwb-vector-shape{height:100%!important;aspect-ratio:auto!important}':'';
  const imageRule=sizedImage?figure+'{display:flex!important;flex-direction:column;height:100%;min-height:0;'+(wrapped?'margin:0!important;':'')+'}'+figure+'>img{flex:1 1 0;min-height:0;height:0!important;aspect-ratio:auto!important}'+figure+'>.mwb-crop-frame{flex:1 1 0;min-height:0;height:0!important;aspect-ratio:auto!important}'+figure+'>figcaption{flex:0 0 auto}':'';
  return (!placed&&(v.width!==undefined||v.height!==undefined)?'a'+s+',span'+s+'{display:inline-block!important}':'')+(declarations.length?s+'{'+declarations.join(';')+'}':'')+(wrapped&&!placed&&(v.width!==undefined||v.height!==undefined||v.margin!==undefined||v.fontSize!==undefined)?s+'>:first-child{'+(v.width!==undefined?'width:100%!important;max-width:100%!important;':'')+(v.height!==undefined?'min-height:100%;':'')+(v.margin!==undefined||v.width!==undefined||v.height!==undefined?'margin:0!important;':'')+(v.fontSize!==undefined?'font-size:inherit!important;':'')+'box-sizing:border-box}':'')+imageRule+shapeRule;
 };
 return preview?rule(preview):'@media(min-width:1024px){'+rule('desktop')+'}'+'@media(min-width:768px) and (max-width:1023px){'+rule('tablet')+'}@media(max-width:767px){'+rule('mobile')+'}';
}
export const handles=['nw','n','ne','e','se','s','sw','w'] as const;
export type ResizeHandle=typeof handles[number];
export function resizeRect(width:number,height:number,dx:number,dy:number,handle:ResizeHandle,lock:boolean){
 const x=handle.includes('w')?-1:handle.includes('e')?1:0,y=handle.includes('n')?-1:handle.includes('s')?1:0;
 let w=Math.max(1,width+x*dx),h=Math.max(1,height+y*dy);
 if(lock){const factor=x&&y?(Math.abs(w/width-1)>Math.abs(h/height-1)?w/width:h/height):x?w/width:h/height;w=width*factor;h=height*factor;}
 return {width:Math.round(w),height:Math.round(h),dx:x<0?width-w:0,dy:y<0?height-h:0};
}
