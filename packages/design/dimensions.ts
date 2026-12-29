import {z} from 'zod';
export const layoutIds=['bento','asymmetric','split','cards','masonry','single','f-pattern','z-pattern','fullscreen','typography','sidebar','modular','horizontal','mobile-first'] as const;
export const lightingIds=['light','dark','mono','duotone','high-contrast','pastel','neon','gradient','earth','texture'] as const;
export const LayoutSchema=z.enum(layoutIds);
export const LightingSchema=z.enum(lightingIds);
export type LayoutId=z.infer<typeof LayoutSchema>;
export type LightingId=z.infer<typeof LightingSchema>;
export type DesignPalette={accent:string;secondary:string;background:string;foreground:string};
const colors:Record<LightingId,DesignPalette>={
 light:{background:'#fafafa',foreground:'#202632',accent:'#285da8',secondary:'#376d62'},
 dark:{background:'#151a24',foreground:'#f1f5fa',accent:'#a5caff',secondary:'#9be2d7'},
 mono:{background:'#ffffff',foreground:'#171717',accent:'#363636',secondary:'#555555'},
 duotone:{background:'#fff2df',foreground:'#46205c',accent:'#663183',secondary:'#46205c'},
 'high-contrast':{background:'#080808',foreground:'#ffffff',accent:'#ffdf45',secondary:'#ffffff'},
 pastel:{background:'#f9eff7',foreground:'#382c48',accent:'#6c4188',secondary:'#386e6d'},
 neon:{background:'#0d1020',foreground:'#f1f4ff',accent:'#42f5ca',secondary:'#ff9ef4'},
 gradient:{background:'#f0f0ff',foreground:'#25223e',accent:'#5246a6',secondary:'#286b83'},
 earth:{background:'#f6efe2',foreground:'#3b3021',accent:'#79512e',secondary:'#46603a'},
 texture:{background:'#e9e3d5',foreground:'#302d26',accent:'#754125',secondary:'#445c4b'},
};
export function resolvePalette(base:DesignPalette,lighting?:LightingId):DesignPalette{return lighting?{...colors[LightingSchema.parse(lighting)]}:{...base};}
export function lightingCss(lighting?:LightingId):string{
 if(!lighting)return '';
 const scope='.mwb-site';
 if(lighting==='gradient')return scope+' :is(.mwb-hero,.visual-hero,.mock-hero){background-image:linear-gradient(125deg,#ffffff00,#7765b51c 48%,#26758c18)!important;background-size:cover!important}';
 if(lighting==='texture')return scope+' :is(.mwb-hero,.visual-hero,.mock-hero){background-image:radial-gradient(#4a3b2719 .65px,transparent .75px)!important;background-size:5px 5px!important}';
 if(lighting==='neon')return scope+' :is(.mwb-dish,.visual-dish,.visual-menu .cards li,.mock-cards>div){box-shadow:0 0 18px #42f5ca22!important}';
 return '';
}
// Layout rules use the same semantic hooks in the editor iframe and static output.
// Existing per-component desktop settings win unless an explicit layout changes that property.
export function layoutCss(layout?:LayoutId):string{
 if(!layout)return '';
 const scope='.mwb-site',hero=scope+' :is(.mwb-hero,.visual-hero,.mock-hero)',heading=hero+' :is(h1,h2)',cards=scope+' :is(.mwb-menu-items,.visual-menu .cards,.mock-cards)',header=scope+' :is(.mwb-header,.visual-header,.mock-nav)';
 const grid=(columns:string)=>cards+ '{display:grid!important;grid-template-columns:'+columns+'!important;gap:14px!important;min-width:0}';
 const narrow='@media(max-width:767px){'+grid('minmax(0,1fr)')+hero+'{display:block!important;min-height:0!important;grid-template-columns:1fr!important}'+heading+'{max-width:100%!important}}';
 switch(LayoutSchema.parse(layout)){
 case 'bento':return grid('repeat(3,minmax(0,1fr))')+cards+'>:first-child{grid-column:span 2}'+narrow+'@media(max-width:767px){'+cards+'>:first-child{grid-column:auto}}';
 case 'asymmetric':return grid('minmax(0,2fr) minmax(0,1fr)')+narrow;
 case 'split':return hero+'{display:grid!important;grid-template-columns:1fr 1fr;align-items:center;gap:20px}'+hero+' > :is(.eyebrow,.mwb-eyebrow,small){grid-column:1/-1}'+heading+'{max-width:100%!important}'+narrow;
 case 'cards':return grid('repeat(auto-fit,minmax(min(100%,220px),1fr))')+cards+'>*{border:1px solid #8885;border-radius:14px;min-width:0}';
 case 'masonry':return cards+'{display:block!important;columns:3 180px;column-gap:14px}'+cards+'>*{break-inside:avoid;margin-bottom:14px!important;min-width:0}';
 case 'single':return grid('minmax(0,1fr)')+hero+'{max-width:760px;margin:auto}';
 case 'f-pattern':return hero+'{text-align:left;border-inline-start:5px solid currentColor}'+heading+'{max-width:22ch!important}'+grid('repeat(2,minmax(0,1fr))')+narrow;
 case 'z-pattern':return hero+'{text-align:right}'+heading+'{margin-inline-start:auto!important}'+hero+' p{margin-inline-start:auto!important}'+grid('repeat(2,minmax(0,1fr))')+narrow;
 case 'fullscreen':return hero+'{min-height:min(85vh,820px);display:flex!important;flex-direction:column;justify-content:center}';
 case 'typography':return heading+'{font-size:clamp(36px,8vw,100px)!important;max-width:18ch!important}'+hero+'{padding-block:clamp(30px,9vw,110px)!important}';
 case 'sidebar':return header+'{flex-direction:column!important;align-items:flex-start!important;border-inline-end:1px solid #8885}'+header+' nav{flex-direction:column;align-items:flex-start}'+grid('repeat(2,minmax(0,1fr))')+'@media(min-width:768px){body.mwb-site:has(>.visual-header){display:grid;grid-template-columns:minmax(160px,240px) minmax(0,1fr);align-items:start}body.mwb-site>.visual-main{min-width:0;width:100%}body.mwb-site>.visual-footer{grid-column:1/-1}body.mwb-site:not(:has(>.visual-header)) .visual-main:has(>.visual-header:first-child){display:flow-root}body.mwb-site:not(:has(>.visual-header)) .visual-main>.visual-header:first-child{float:left;width:min(28%,240px)}body.mwb-site:not(:has(>.visual-header)) .visual-main>.visual-header:first-child~*{margin-inline-start:min(28%,240px)}}'+narrow+'@media(max-width:767px){'+header+'{border-inline-end:0}'+header+' nav{flex-direction:row;flex-wrap:wrap}}';
 case 'modular':return grid('repeat(auto-fit,minmax(min(100%,220px),1fr))')+hero+'{border:1px solid #8885;margin:12px;border-radius:12px}'+scope+' :is(.visual-extra,.mwb-extra){margin:12px!important;border:1px solid #8885}';
 case 'horizontal':return cards+'{display:flex!important;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:12px!important}'+cards+'>*{flex:0 0 min(82%,280px)!important;min-width:0;scroll-snap-align:start}';
 case 'mobile-first':return grid('minmax(0,1fr)')+header+'{gap:8px!important}'+header+' a{min-height:44px;display:inline-flex;align-items:center}@media(min-width:768px){'+grid('repeat(2,minmax(0,1fr))')+'}';
 }
}
