import {z} from 'zod';

// Closed, bounded settings only. No arbitrary keyframes, selectors, JS or external assets.
export const entranceIds=['none','fade','rise','zoom','kinetic'] as const;
export const hoverIds=['none','lift','press','underline'] as const;
export const MotionSchema=z.strictObject({
 entrance:z.enum(entranceIds),hover:z.enum(hoverIds),scroll:z.boolean(),
 duration:z.number().int().min(150).max(1000),
});
export type Motion=z.infer<typeof MotionSchema>;
export const defaultMotion:Motion={entrance:'none',hover:'none',scroll:false,duration:450};
export function motionCss(input?:Motion):string{
 if(!input)return '';
 const m=MotionSchema.parse(input);
 if(m.entrance==='none'&&m.hover==='none'&&!m.scroll)return '';
 const scope='.mwb-site';
 const hero=scope+' :is(.mwb-hero,.visual-hero,.mock-hero)';
 const title=hero+' :is(h1,h2)';
 const cards=scope+' :is(.mwb-dish,.visual-dish,.visual-menu .cards li,.mwb-extra,.visual-extra,.mock-cards>div)';
 const controls=scope+' :is(a,button,summary,.mock-cta,.mwb-header nav span)';
 const time=m.duration+'ms',quick=Math.min(240,m.duration)+'ms';
 let css='',motion='';
 if(m.entrance!=='none'){
  const name='mwb-enter-'+m.entrance;
  const start=m.entrance==='fade'?'opacity:.65':m.entrance==='rise'?'opacity:.8;transform:translateY(14px)':m.entrance==='zoom'?'opacity:.8;transform:scale(.97)':'opacity:.8;transform:translateY(9px);letter-spacing:.06em';
  motion+='@keyframes '+name+'{from{'+start+'}to{opacity:1;transform:none}}'+(m.entrance==='kinetic'?title:hero)+'{animation:'+name+' '+time+' cubic-bezier(.2,.7,.2,1) both}';
 }
 if(m.hover==='lift'){
  motion+=cards+'{transition:translate '+quick+' ease}'+controls+'{transition:translate '+quick+' ease}';
  motion+='@media(hover:hover) and (pointer:fine){'+cards+':hover,'+controls+':hover{translate:0 -3px}}';
 }else if(m.hover==='press'){
  motion+=controls+'{transition:scale '+quick+' ease}'+controls+':active{scale:.97}';
 }else if(m.hover==='underline'){
  motion+=controls+'{text-decoration-color:transparent;text-underline-offset:4px;transition:text-decoration-color '+quick+' ease}'+controls+':hover,'+controls+':focus-visible{text-decoration:underline;text-decoration-color:currentColor}';
 }
 if(m.scroll){
  // Progressive scroll-linked entry: unsupported browsers remain fully static and visible.
  motion+='@supports(animation-timeline:view()){ @keyframes mwb-scroll-entry{from{opacity:.8;transform:translateY(12px)}to{opacity:1;transform:none}}'+cards+'{animation:mwb-scroll-entry 1ms linear both;animation-timeline:view();animation-range:entry 0% entry 100%}}';
 }
 // Focus feedback stays enabled for reduced-motion users. No animation ever runs for them.
 css=scope+' :is(a,button,summary):focus-visible{outline:3px solid currentColor;outline-offset:3px}';
 return css+'@media(prefers-reduced-motion:no-preference){'+motion+'}';
}
