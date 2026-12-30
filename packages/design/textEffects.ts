import {z} from 'zod';
import type {RichText,TextFormat} from './typography.ts';
export const effectModes=['shadow','outline','glow','background','echo','splice','curve'] as const;
export const TextEffectSchema=z.strictObject({mode:z.enum(effectModes),color:z.string().regex(/^#[a-f0-9]{6}$/i),intensity:z.number().int().min(0).max(100),angle:z.number().int().min(0).max(360),offset:z.number().int().min(0).max(32),blur:z.number().int().min(0).max(40),stroke:z.number().int().min(0).max(8),curve:z.number().int().min(-100).max(100)});
export type TextEffect=z.infer<typeof TextEffectSchema>;
export const effectPreset=(mode:TextEffect['mode']):TextEffect=>({mode,color:mode==='background'?'#fce68d':mode==='glow'?'#38bdf8':'#475569',intensity:80,angle:45,offset:4,blur:mode==='glow'?12:6,stroke:1,curve:65});
export function curveGeometry(text:string,effect:TextEffect|undefined,rich?:RichText,role?:TextFormat['textRole']){
 if(effect?.mode!=='curve'||rich?.runs.length||rich?.paragraphs?.length||role==='bullet'||role==='number'||!text.trim()||/[\r\n\t]/.test(text))return;
 const count=[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].length;if(count>80)return;
 return {path:'M 30 100 Q 300 '+(100-effect.curve*.9)+' 570 100',fontSize:Math.max(10,Math.min(48,Math.floor(440/Math.max(1,count))))};
}
export function textEffectCss(root:string,effect:TextEffect,compound:boolean){
 const e=TextEffectSchema.parse(effect),c=e.color+Math.round(e.intensity*2.55).toString(16).padStart(2,'0'),angle=e.angle*Math.PI/180,shadow=(scale=1,blur=e.blur)=>Math.round(Math.cos(angle)*e.offset*scale)+'px '+Math.round(Math.sin(angle)*e.offset*scale)+'px '+blur+'px '+c;
 const selector=compound?root+' > :is(h1,h2,h3,p,blockquote,figcaption,summary,a,strong,.mwb-eyebrow,.eyebrow)':root;
 let css='';
 switch(e.mode){
 case 'shadow':css='text-shadow:'+shadow()+'!important';break;
 case 'outline':css='-webkit-text-stroke:'+e.stroke+'px '+c+'!important';break;
 case 'glow':css='text-shadow:0 0 '+e.blur+'px '+c+',0 0 '+e.blur*2+'px '+c+'!important';break;
 case 'echo':css='text-shadow:'+shadow(1,0)+','+shadow(2,0)+'!important';break;
 case 'splice':css='-webkit-text-stroke:'+e.stroke+'px '+c+'!important;text-shadow:'+shadow(1,0)+'!important';break;
 case 'background':return root+' .mwb-text-content,'+root+'>.mwb-text-content{background-color:'+c+'!important;box-decoration-break:clone;-webkit-box-decoration-break:clone}';
 case 'curve':return root+' .mwb-curve-readable{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'+root+' .mwb-curve-svg{display:block;width:100%;max-width:600px;height:auto;margin-inline:auto;overflow:visible}';
 }
 return selector+'{'+css+'}';
}
