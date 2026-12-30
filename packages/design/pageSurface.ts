import {z} from 'zod';
const color=z.string().regex(/^#[0-9a-f]{6}$/i);
const bounded=(min:number,max:number)=>z.number().int().min(min).max(max);
export const PageAppearanceSchema=z.strictObject({
 mode:z.enum(['inherit','solid','gradient','image','pattern']),color,color2:color,angle:bounded(0,360),
 assetId:z.string().regex(/^(?:[a-z][a-z0-9_-]{0,63})?$/),size:z.enum(['cover','contain','auto']),x:bounded(0,100),y:bounded(0,100),repeat:z.enum(['no-repeat','repeat','repeat-x','repeat-y']),
 overlay:color,opacity:bounded(0,100),pattern:z.enum(['grid','dots','stripes']),scale:bounded(8,96),
 margin:bounded(0,96),padding:bounded(0,96),width:bounded(25,100),maxWidth:bounded(0,2400),columns:bounded(1,4),gap:bounded(0,64)
}).refine(a=>a.mode!=='image'||!!a.assetId,'Select a background image');
export const PageSurfaceSchema=z.strictObject({base:PageAppearanceSchema,tablet:PageAppearanceSchema.optional(),mobile:PageAppearanceSchema.optional()});
export type PageAppearance=z.infer<typeof PageAppearanceSchema>;
export type PageSurface=z.infer<typeof PageSurfaceSchema>;
export const defaultPageAppearance:PageAppearance={mode:'inherit',color:'#ffffff',color2:'#e0e7ff',angle:135,assetId:'',size:'cover',x:50,y:50,repeat:'no-repeat',overlay:'#000000',opacity:0,pattern:'grid',scale:24,margin:0,padding:0,width:100,maxWidth:0,columns:1,gap:16};
export function pageSurfaceAssetIds(s?:PageSurface){return [...new Set([s?.base,s?.tablet,s?.mobile].flatMap(a=>a?.mode==='image'&&a.assetId?[a.assetId]:[]))];}
export function pageAppearance(s:PageSurface,viewport:'desktop'|'tablet'|'mobile'){const a=viewport==='desktop'?s.base:viewport==='tablet'?s.tablet??s.base:s.mobile??{...(s.tablet??s.base),columns:1};return a;}
type AssetURL=(id:string)=>string|undefined;
export function pageAppearanceCss(a:PageAppearance,assetURL:AssetURL,brand:string){
 const url=a.mode==='image'?assetURL(a.assetId):undefined;
 const safe=url&&/^(?:data:image\/(?:png|webp);base64,[A-Za-z0-9+/=]+|media\/[a-z0-9_-]+\.(?:png|webp))$/.test(url)?url:undefined;
 let image='none',size='auto',pos='0 0',repeat='no-repeat';
 if(a.mode==='gradient')image='linear-gradient('+a.angle+'deg,'+a.color+','+a.color2+')';
 if(a.mode==='image'&&safe){const overlay=a.overlay+Math.round(a.opacity*2.55).toString(16).padStart(2,'0');image=(a.opacity?'linear-gradient('+overlay+','+overlay+'),':'')+'url("'+safe+'")';size=(a.opacity?'100% 100%,':'')+a.size;pos=(a.opacity?'0 0,':'')+a.x+'% '+a.y+'%';repeat=(a.opacity?'no-repeat,':'')+a.repeat;}
 if(a.mode==='pattern'){image=a.pattern==='grid'?'linear-gradient('+a.color2+' 1px,transparent 1px),linear-gradient(90deg,'+a.color2+' 1px,transparent 1px)':a.pattern==='dots'?'radial-gradient('+a.color2+' 1.5px,transparent 1.5px)':'repeating-linear-gradient(135deg,'+a.color2+' 0 2px,transparent 2px '+a.scale+'px)';size=a.scale+'px '+a.scale+'px';repeat='repeat';}
 return 'background-color:'+(a.mode==='inherit'?brand:a.color)+'!important;background-image:'+image+'!important;background-size:'+size+'!important;background-position:'+pos+'!important;background-repeat:'+repeat+'!important;box-sizing:border-box;width:'+a.width+'%;max-width:'+(a.maxWidth? a.maxWidth+'px':'none')+'!important;margin:'+a.margin+'px auto!important;padding:'+a.padding+'px!important;min-width:0;min-height:180px;'+(a.columns>1?'display:grid;grid-template-columns:repeat('+a.columns+',minmax(0,1fr));gap:'+a.gap+'px;align-content:start;':'display:block;grid-template-columns:none;gap:0;');
}
export function pageSurfaceCss(selector:string,s:PageSurface|undefined,assetURL:AssetURL,brand:string,viewport?:'desktop'|'tablet'|'mobile'){
 if(!s)return '';
 const rule=(v:'desktop'|'tablet'|'mobile')=>selector+'{'+pageAppearanceCss(pageAppearance(s,v),assetURL,brand)+'}';
 return viewport?rule(viewport):rule('desktop')+'@media(max-width:1023px){'+rule('tablet')+'}@media(max-width:767px){'+rule('mobile')+'}';
}
