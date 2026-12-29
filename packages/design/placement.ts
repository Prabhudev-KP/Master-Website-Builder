import {z} from 'zod';
// Percentage of containing surface width, pixel Y and bounded box height.
// Mobile uses document order by default; no arbitrary CSS or executable content.
export const PlacementSchema=z.strictObject({mode:z.enum(['flow','free']),x:z.number().int().min(0).max(100),y:z.number().int().min(0).max(6000),width:z.number().int().min(5).max(100),height:z.number().int().min(32).max(1600),z:z.number().int().min(-1000).max(1000)});
export type Placement=z.infer<typeof PlacementSchema>;
export const defaultPlacement:Placement={mode:'free',x:10,y:32,width:50,height:200,z:1};
export function placementCss(cls:string,p:Placement){
 p=PlacementSchema.parse(p);const s='.'+cls;
 return p.mode==='flow'?s+'{position:relative!important;z-index:'+p.z+'!important}':
 s+'{box-sizing:border-box!important;position:absolute!important;left:'+Math.min(p.x,100-p.width)+'%!important;top:'+p.y+'px!important;width:'+p.width+'%!important;max-width:100%!important;height:'+p.height+'px!important;min-height:0!important;margin:0!important;overflow:auto!important;z-index:'+p.z+'!important;overflow-wrap:anywhere}'+
 '@media(max-width:767px){'+s+'{position:static!important;width:auto!important;height:auto!important;overflow:visible!important;z-index:auto!important}}';
}
export function placementRegion(selector:string,placements:(Placement|undefined)[]){
 if(!placements.some(Boolean))return '';
 const h=Math.max(0,...placements.filter(p=>p?.mode==='free').map(p=>p!.y+p!.height));
 return selector+'{position:relative!important;isolation:isolate;'+(h?'min-height:'+h+'px!important;':'')+'}'+(h?'@media(max-width:767px){'+selector+'{min-height:0!important}}':'');
}
