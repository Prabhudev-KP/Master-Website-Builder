import {z} from 'zod';
export const wrapModes=['inline','square','behind','front','tight','through','top-bottom'] as const;
export type WrapMode=typeof wrapModes[number];
export const wrapLabels:Record<WrapMode,string>={inline:'Inline',square:'Square',behind:'Behind text',front:'In front of text',tight:'Tight',through:'Through','top-bottom':'Top and bottom'};
const point=z.array(z.number().int().min(0).max(100)).length(2);
const contour=z.strictObject({assetId:z.string().regex(/^img-[a-z0-9-]{1,60}$/),points:z.array(point).min(3).max(132)});
export const WrapSchema=z.strictObject({mode:z.enum(wrapModes),side:z.enum(['left','right']),gap:z.number().int().min(0).max(48),contour:contour.optional()});
export type Wrap=z.infer<typeof WrapSchema>;
export const defaultWrap:Wrap={mode:'inline',side:'left',gap:12};
export const isFloatWrap=(mode:WrapMode|undefined)=>mode==='square'||mode==='tight'||mode==='through';
// Percentage of containing surface width, pixel Y and bounded box height.
// Mobile uses document order by default; no arbitrary CSS or executable content.
export const PlacementSchema=z.strictObject({mode:z.enum(['flow','free']),x:z.number().int().min(0).max(100),y:z.number().int().min(0).max(6000),width:z.number().int().min(5).max(100),height:z.number().int().min(32).max(1600),z:z.number().int().min(-1000).max(1000),wrap:WrapSchema.optional()}).superRefine((p,ctx)=>{
 if(p.wrap&&((p.wrap.mode==='behind'||p.wrap.mode==='front')!==(p.mode==='free')))ctx.addIssue({code:'custom',message:'Wrap and positioning modes disagree',path:['wrap']});
 if(p.wrap?.contour&&!['tight','through'].includes(p.wrap.mode))ctx.addIssue({code:'custom',message:'Contour requires tight or through wrapping',path:['wrap','contour']});
});
export type Placement=z.infer<typeof PlacementSchema>;
export const defaultPlacement:Placement={mode:'free',x:10,y:32,width:50,height:200,z:1};
export function withWrap(p:Placement,wrap:Wrap):Placement{
 const overlay=wrap.mode==='behind'||wrap.mode==='front';
 return PlacementSchema.parse({...p,mode:overlay?'free':'flow',z:wrap.mode==='behind'?-1:wrap.mode==='front'?1:0,wrap});
}
// Wrapping floats work in block-flow surfaces, not flex/grid items. A stale
// contour (e.g. image replaced, cropped, captioned) safely becomes square.
export function effectivePlacement(p:Placement|undefined,allowFloat:boolean,assetId?:string):Placement|undefined{
 if(!p?.wrap)return p;
 if((isFloatWrap(p.wrap.mode)||p.wrap.mode==='top-bottom')&&!allowFloat)return {...p,mode:'flow',z:0,wrap:{...defaultWrap}};
 if((p.wrap.mode==='tight'||p.wrap.mode==='through')&&(!p.wrap.contour||p.wrap.contour.assetId!==assetId))return {...p,wrap:{mode:'square',side:p.wrap.side,gap:p.wrap.gap}};
 return p;
}
export function placementCss(cls:string,p:Placement){
 p=PlacementSchema.parse(p);const s='.'+cls,w=p.wrap;
 if(p.mode==='flow'&&w){
  const fallback='@media(max-width:767px){'+s+'{float:none!important;clear:both!important;width:auto!important;max-width:100%!important;margin:0!important;shape-outside:none!important}}';
  if(w.mode==='inline')return s+'{position:static!important;float:none!important;clear:both!important;z-index:auto!important}';
  if(w.mode==='top-bottom')return s+'{display:flow-root!important;position:static!important;clear:both!important;float:none!important;width:'+p.width+'%!important;max-width:100%!important;margin:'+w.gap+'px auto!important}'+s+'+*{clear:both}'+fallback;
  if(isFloatWrap(w.mode)){
   const shape=w.contour?'polygon('+w.contour.points.map(([x,y])=>x+'% '+y+'%').join(',')+') border-box':'margin-box';
   const gap=w.gap;
   const clean=w.contour?s+'{padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}'+s+'>figure{margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}':'';
   return s+'{box-sizing:border-box!important;display:block!important;position:static!important;float:'+w.side+'!important;clear:none!important;width:'+Math.min(p.width,75)+'%!important;max-width:75%!important;height:auto!important;margin:0 '+(w.side==='left'?gap:0)+'px '+gap+'px '+(w.side==='right'?gap:0)+'px!important;shape-outside:'+shape+';shape-margin:'+(w.contour?gap:0)+'px}'+clean+fallback;
  }
 }
 return p.mode==='flow'?s+'{position:relative!important;z-index:'+p.z+'!important}':
 s+'{box-sizing:border-box!important;position:absolute!important;left:'+Math.min(p.x,100-p.width)+'%!important;top:'+p.y+'px!important;width:'+p.width+'%!important;max-width:100%!important;height:'+p.height+'px!important;min-height:0!important;margin:0!important;overflow:auto!important;z-index:'+p.z+'!important;overflow-wrap:anywhere}'+
 '@media(max-width:767px){'+s+'{position:static!important;width:auto!important;height:auto!important;overflow:visible!important;z-index:auto!important}}';
}
export function placementRegion(selector:string,placements:(Placement|undefined)[]){
 if(!placements.some(Boolean))return '';
 const h=Math.max(0,...placements.filter(p=>p?.mode==='free').map(p=>p!.y+p!.height));
 const floats=placements.some(p=>isFloatWrap(p?.wrap?.mode));
 return selector+'{position:relative!important;isolation:isolate;'+(floats?'display:flow-root!important;':'')+(h?'min-height:'+h+'px!important;':'')+'}'+(h?'@media(max-width:767px){'+selector+'{min-height:0!important}}':'');
}
