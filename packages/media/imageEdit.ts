import {z} from 'zod';
import {ImageMaskSchema,maskClip} from './imageMask.ts';
import {PhotoAdjustSchema} from './photoAdjust.ts';
const percent=z.number().int().min(0).max(100);
export const CropSchema=z.strictObject({x:percent,y:percent,width:z.number().int().min(5).max(100),height:z.number().int().min(5).max(100)}).refine(c=>c.x+c.width<=100&&c.y+c.height<=100,'Crop must stay within the source image');
export const ImageEditSchema=z.strictObject({crop:CropSchema.optional(),focalX:percent,focalY:percent,rotation:z.union([z.literal(0),z.literal(90),z.literal(180),z.literal(270)]),flipX:z.boolean(),flipY:z.boolean(),aspectLock:z.boolean(),photo:PhotoAdjustSchema.optional(),mask:ImageMaskSchema.optional()});
export type ImageEdit=z.infer<typeof ImageEditSchema>;
export type Crop=z.infer<typeof CropSchema>;
export const fullCrop:Crop={x:0,y:0,width:100,height:100};
export const defaultImageEdit:ImageEdit={focalX:50,focalY:50,rotation:0,flipX:false,flipY:false,aspectLock:false};
export const hasImageEdit=(e?:ImageEdit)=>!!(e&&(e.mask?.enabled||e.crop||e.focalX!==50||e.focalY!==50||e.rotation||e.flipX||e.flipY));
export function cropChange(c:Crop,key:keyof Crop,value:number,lock=false):Crop{
 const n=Math.round(value);if(!Number.isFinite(n))return c;
 const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
 if(key==='x'||key==='y')return {...c,[key]:clamp(n,0,100-(key==='x'?c.width:c.height))};
 const other=key==='width'?'height':'width',max=100-(key==='width'?c.x:c.y),otherMax=100-(other==='width'?c.x:c.y);
 if(!lock)return {...c,[key]:clamp(n,5,max)};
 const scale=clamp(n/c[key],Math.max(5/c[key],5/c[other]),Math.min(max/c[key],otherMax/c[other]));
 return CropSchema.parse({...c,[key]:Math.round(c[key]*scale),[other]:Math.round(c[other]*scale)});
}
const fmt=(n:number)=>Number(n.toFixed(6));
export function imageEditCss(cls:string,edit:ImageEdit,asset:{width:number;height:number},fit:'contain'|'cover',ratio:'auto'|'16x9'|'4x3'|'1x1'){
 const e=ImageEditSchema.parse(edit),c=e.crop??fullCrop,rotated=e.rotation===90||e.rotation===270,sourceRatio=asset.width*c.width/(asset.height*c.height),r=rotated?1/sourceRatio:sourceRatio,frameRatio=ratio==='auto'?r:ratio==='16x9'?16/9:ratio==='4x3'?4/3:1;
 const selector='.'+cls,outer=selector+' .mwb-crop-frame',inner=selector+' .mwb-crop-content',img=inner+' > img';
 const w=(fit==='cover'?'max':'min')+'(100cqw, '+fmt(r*100)+'cqh)',h='calc('+w+' / '+fmt(r)+')';
 return outer+'{position:relative;width:100%;aspect-ratio:'+fmt(frameRatio)+';overflow:hidden;container-type:size;border-radius:inherit'+(e.mask?.enabled?';clip-path:'+maskClip(e.mask):'')+'}'+inner+'{position:absolute;overflow:hidden;max-width:none;width:'+(rotated?h:w)+';height:'+(rotated?w:h)+';left:calc((100cqw - '+w+') * '+fmt(e.focalX/100)+' + '+w+' / 2);top:calc((100cqh - '+h+') * '+fmt(e.focalY/100)+' + '+h+' / 2);transform:translate(-50%,-50%) rotate('+e.rotation+'deg) scale('+(e.flipX?-1:1)+','+(e.flipY?-1:1)+');transform-origin:center}'+img+'{position:absolute!important;display:block!important;width:'+fmt(10000/c.width)+'%!important;height:'+fmt(10000/c.height)+'%!important;max-width:none!important;max-height:none!important;left:'+fmt(-100*c.x/c.width)+'%;top:'+fmt(-100*c.y/c.height)+'%;object-fit:fill!important;aspect-ratio:auto!important;border-radius:0!important}';
}
