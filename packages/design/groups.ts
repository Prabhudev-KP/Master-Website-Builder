import {z} from 'zod';
export const groupModes=['stack','grid','flex','sidebar','canvas'] as const;
export const GroupLayoutSchema=z.strictObject({mode:z.enum(groupModes),columns:z.number().int().min(2).max(4),gap:z.number().int().min(0).max(48),align:z.enum(['stretch','start','center'])});
export type GroupLayout=z.infer<typeof GroupLayoutSchema>;
export const defaultGroup:GroupLayout={mode:'grid',columns:2,gap:16,align:'stretch'};
export function groupCss(cls:string,input:GroupLayout){
 const g=GroupLayoutSchema.parse(input),s='.'+cls;
 const layout=g.mode==='canvas'?'display:flow-root;position:relative':g.mode==='flex'?'display:flex;flex-wrap:wrap':g.mode==='stack'?'display:grid;grid-template-columns:minmax(0,1fr)':g.mode==='sidebar'?'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,3fr)':'display:grid;grid-template-columns:repeat('+g.columns+',minmax(0,1fr))';
 const child=g.mode==='flex'?'flex:1 1 min(100%,220px);':'';
 return s+'{'+layout+';gap:'+g.gap+'px;align-items:'+g.align+';min-width:0}'+s+'>*{'+child+'min-width:0;max-width:100%;overflow-wrap:anywhere}'+(g.mode==='grid'&&g.columns>2?'@media(max-width:1023px){'+s+'{grid-template-columns:repeat(2,minmax(0,1fr))}}':'')+(g.mode==='canvas'?'':'@media(max-width:767px){'+s+'{display:grid;grid-template-columns:minmax(0,1fr);align-items:stretch}}');
}
