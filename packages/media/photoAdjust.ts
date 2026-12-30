import {z} from 'zod';
export const photoPresets=['original','vivid','warm','cool','cinema','fade','mono','sepia','dramatic'] as const;
export type PhotoPreset=typeof photoPresets[number];
const signed=z.number().int().min(-100).max(100),percent=z.number().int().min(0).max(100);
export const PhotoAdjustSchema=z.strictObject({preset:z.enum(photoPresets),intensity:percent,brightness:signed,contrast:signed,saturation:signed,temperature:signed,tint:signed,highlights:signed,shadows:signed,blur:z.number().int().min(0).max(20),sharpen:percent,shadow:z.strictObject({enabled:z.boolean(),color:z.string().regex(/^#[0-9a-f]{6}$/i),opacity:percent,x:z.number().int().min(-40).max(40),y:z.number().int().min(-40).max(40),blur:z.number().int().min(0).max(40)})});
export type PhotoAdjust=z.infer<typeof PhotoAdjustSchema>;
export const defaultPhoto:PhotoAdjust={preset:'original',intensity:100,brightness:0,contrast:0,saturation:0,temperature:0,tint:0,highlights:0,shadows:0,blur:0,sharpen:0,shadow:{enabled:false,color:'#17253b',opacity:40,x:0,y:8,blur:16}};
export const photoControls={brightness:['Brightness',-100,100],contrast:['Contrast',-100,100],saturation:['Saturation',-100,100],temperature:['Temperature',-100,100],tint:['Tint',-100,100],highlights:['Highlights',-100,100],shadows:['Shadows',-100,100],blur:['Blur (px)',0,20],sharpen:['Sharpen',0,100]} as const;
type Control=keyof typeof photoControls;
const presets:Record<PhotoPreset,Partial<Record<Control,number>>&{gray?:number;sepia?:number}>={
 original:{},vivid:{brightness:8,contrast:15,saturation:34},warm:{temperature:42,saturation:15,brightness:4},cool:{temperature:-45,tint:8,contrast:8},cinema:{contrast:26,saturation:-25,temperature:18,tint:-12,shadows:-20},fade:{contrast:-24,saturation:-25,shadows:24,brightness:8},mono:{gray:100,contrast:12},sepia:{sepia:85,saturation:-30},dramatic:{contrast:38,shadows:-30,sharpen:25}
};
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
const fmt=(v:number)=>Number(v.toFixed(5));
export function photoSpec(raw:PhotoAdjust){
 const a=PhotoAdjustSchema.parse(raw),p=presets[a.preset],weight=a.intensity/100;
 const value=(k:Control)=>clamp(a[k]+(p[k]??0)*weight,photoControls[k][1],photoControls[k][2]);
 const br=1+value('brightness')/100,contrast=1+value('contrast')/100,saturation=1+value('saturation')/100;
 const temp=value('temperature')/100,tint=value('tint')/100,high=value('highlights')/100,shadow=value('shadows')/100,sharp=value('sharpen')/100;
 const matrix=temp||tint?[1+temp*.20+tint*.10,0,0,0,0,0,1-tint*.17,0,0,0,0,0,1-temp*.20+tint*.10,0,0,0,0,0,1,0].map(fmt).join(' '):undefined;
 // A monotonic, five-point tone curve lifts or darkens the corresponding ranges.
 const tones=high||shadow?[0,.25,.5,.75,1].map((v,i)=>fmt(clamp(v+(i===1?shadow*.20:i===2?(shadow+high)*.05:i===3?high*.20:0),0,1))).map((v,i,arr)=>i===0?v:Math.max(...arr.slice(0,i+1))).join(' '):undefined;
 const kernel=sharp?[0,-sharp/4,0,-sharp/4,1+sharp,-sharp/4,0,-sharp/4,0].map(fmt).join(' '):undefined;
 const css=[br!==1?'brightness('+fmt(br)+')':'',contrast!==1?'contrast('+fmt(contrast)+')':'',saturation!==1?'saturate('+fmt(saturation)+')':'',p.gray?'grayscale('+fmt(p.gray*weight/100)+')':'',p.sepia?'sepia('+fmt(p.sepia*weight/100)+')':'',value('blur')?'blur('+fmt(value('blur'))+'px)':''].filter(Boolean).join(' ');
 return {matrix,tones,kernel,css,needsSvg:!!(matrix||tones||kernel),shadow:a.shadow.enabled?a.shadow.x+'px '+a.shadow.y+'px '+a.shadow.blur+'px '+a.shadow.color+Math.round(a.shadow.opacity*255/100).toString(16).padStart(2,'0'):undefined};
}
export function photoFilterValue(spec:ReturnType<typeof photoSpec>,id:string){return [spec.needsSvg?'url(#'+id+')':'',spec.css].filter(Boolean).join(' ')||'none';}
export function photoCss(cls:string,a:PhotoAdjust,id:string){
 const s=photoSpec(a),root='.'+cls,filter=photoFilterValue(s,id);
 return root+' > img,'+root+' .mwb-crop-content > img{filter:'+filter+'!important}'+(s.shadow?root+'{overflow:visible!important}'+root+' > img,'+root+' > .mwb-crop-frame{box-shadow:'+s.shadow+'!important}':'')+root+' > .mwb-photo-defs{position:absolute;width:0;height:0;overflow:hidden;pointer-events:none}';
}
export function photoFilterMarkup(id:string,s:ReturnType<typeof photoSpec>){
 if(!s.needsSvg)return '';
 if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Invalid filter ID');
 return '<svg class="mwb-photo-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><filter id="'+id+'" color-interpolation-filters="sRGB" x="-20%" y="-20%" width="140%" height="140%">'+(s.matrix?'<feColorMatrix type="matrix" values="'+s.matrix+'"/>':'')+(s.tones?'<feComponentTransfer>'+['R','G','B'].map(c=>'<feFunc'+c+' type="table" tableValues="'+s.tones+'"/>').join('')+'</feComponentTransfer>':'')+(s.kernel?'<feConvolveMatrix order="3" kernelMatrix="'+s.kernel+'" divisor="1" edgeMode="duplicate" preserveAlpha="true"/>':'')+'</filter></defs></svg>';
}
