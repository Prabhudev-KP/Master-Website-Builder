import {z} from 'zod';
export const shapeKinds=['rectangle','rounded','ellipse','triangle','polygon','line','arrow'] as const;
export type ShapeKind=typeof shapeKinds[number];
export const arrowKinds=['none','triangle','open','circle'] as const;
const color=z.string().regex(/^#[0-9a-f]{6}$/i),point=z.number().int().min(0).max(100);
export const ShapeSchema=z.strictObject({kind:z.enum(shapeKinds),fill:z.enum(['none','solid','gradient']),color,gradientColor:color,gradientAngle:z.number().int().min(0).max(360),strokeColor:color,strokeWidth:z.number().int().min(0).max(12),strokeStyle:z.enum(['solid','dashed','dotted']),radius:z.number().int().min(0).max(40),sides:z.number().int().min(3).max(12),x1:point,y1:point,x2:point,y2:point,startArrow:z.enum(arrowKinds),endArrow:z.enum(arrowKinds),shadow:z.strictObject({enabled:z.boolean(),color,opacity:point,x:z.number().int().min(-30).max(30),y:z.number().int().min(-30).max(30),blur:z.number().int().min(0).max(30)}),decorative:z.boolean(),label:z.string().max(240)});
export type ShapeSettings=z.infer<typeof ShapeSchema>;
export const shapeNames:Record<ShapeKind,string>={rectangle:'Rectangle',rounded:'Rounded rectangle',ellipse:'Ellipse',triangle:'Triangle',polygon:'Polygon',line:'Line',arrow:'Arrow'};
export const isLineShape=(s:ShapeSettings)=>s.kind==='line'||s.kind==='arrow';
export function makeShape(kind:ShapeKind='rectangle'):ShapeSettings{return ShapeSchema.parse({kind,fill:'solid',color:'#28967c',gradientColor:'#87d4bf',gradientAngle:45,strokeColor:'#1b4055',strokeWidth:2,strokeStyle:'solid',radius:kind==='rounded'?16:0,sides:6,x1:10,y1:50,x2:90,y2:50,startArrow:'none',endArrow:kind==='arrow'?'triangle':'none',shadow:{enabled:false,color:'#17253b',opacity:35,x:3,y:5,blur:8},decorative:true,label:''});}
const num=(v:number)=>Number(v.toFixed(4));
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function shapeSvg(input:ShapeSettings,id:string){
 const s=ShapeSchema.parse(input);if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Invalid shape ID');
 const line=isLineShape(s),rad=s.gradientAngle*Math.PI/180,dx=Math.cos(rad)*50,dy=Math.sin(rad)*50;
 const gradient='<linearGradient id="'+id+'-gradient" x1="'+num(50-dx)+'%" y1="'+num(50-dy)+'%" x2="'+num(50+dx)+'%" y2="'+num(50+dy)+'%"><stop offset="0%" stop-color="'+s.color+'"/><stop offset="100%" stop-color="'+s.gradientColor+'"/></linearGradient>';
 const marker=(kind:ShapeSettings['startArrow'],side:'start'|'end')=>kind==='none'?'':'<marker id="'+id+'-'+side+'" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto-start-reverse" markerUnits="strokeWidth" viewBox="0 0 6 6">'+(kind==='circle'?'<circle cx="3" cy="3" r="2.5" fill="'+s.strokeColor+'"/>':kind==='open'?'<path d="M 0 0.5 L 5 3 L 0 5.5" fill="none" stroke="'+s.strokeColor+'" stroke-width="1"/>':'<path d="M 0 0 L 6 3 L 0 6 Z" fill="'+s.strokeColor+'"/>')+'</marker>';
 const defs=(s.fill==='gradient'&&!line?gradient:'')+(line?marker(s.startArrow,'start')+marker(s.endArrow,'end'):'');
 const fill=line||s.fill==='none'?'none':s.fill==='gradient'?'url(#'+id+'-gradient)':s.color;
 const dash=s.strokeStyle==='dashed'?s.strokeWidth*3+' '+s.strokeWidth*2:s.strokeStyle==='dotted'?'0 '+Math.max(1,s.strokeWidth*2):'';
 const attrs=' fill="'+fill+'" stroke="'+(s.strokeWidth?s.strokeColor:'none')+'" stroke-width="'+s.strokeWidth+'" stroke-linejoin="round" stroke-linecap="'+(s.strokeStyle==='dotted'?'round':'butt')+'" vector-effect="non-scaling-stroke"'+(dash?' stroke-dasharray="'+dash+'"':'');
 let graphic='';
 if(line){graphic='<line x1="'+s.x1+'" y1="'+s.y1+'" x2="'+s.x2+'" y2="'+s.y2+'"'+attrs+(s.startArrow!=='none'?' marker-start="url(#'+id+'-start)"':'')+(s.endArrow!=='none'?' marker-end="url(#'+id+'-end)"':'')+'/>';}
 else if(s.kind==='rectangle'||s.kind==='rounded')graphic='<rect x="7" y="7" width="86" height="86" rx="'+s.radius+'"'+attrs+'/>';
 else if(s.kind==='ellipse')graphic='<ellipse cx="50" cy="50" rx="43" ry="43"'+attrs+'/>';
 else {const sides=s.kind==='triangle'?3:s.sides,pts=Array.from({length:sides},(_,i)=>{const a=2*Math.PI*i/sides-Math.PI/2;return num(50+43*Math.cos(a))+','+num(50+43*Math.sin(a));}).join(' ');graphic='<polygon points="'+pts+'"'+attrs+'/>';}
 return '<svg class="mwb-vector-shape" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none" '+(s.decorative?'aria-hidden="true" focusable="false"':'role="img" aria-label="'+esc(s.label||shapeNames[s.kind])+'"')+'>'+(defs?'<defs>'+defs+'</defs>':'')+graphic+'</svg>';
}
export function shapeCss(cls:string,s:ShapeSettings){
 const a=ShapeSchema.parse(s),root='.'+cls;const shadow=a.shadow;
 const filter=shadow.enabled?'drop-shadow('+shadow.x+'px '+shadow.y+'px '+shadow.blur+'px '+shadow.color+Math.round(shadow.opacity*255/100).toString(16).padStart(2,'0')+')':'none';
 return root+'{width:100%;min-width:0;max-width:100%;overflow:visible}'+root+' .mwb-shape-art{width:100%;min-width:0;overflow:visible}'+root+' .mwb-vector-shape{display:block;width:100%;height:auto;aspect-ratio:'+(isLineShape(a)?'4/1':'2/1')+';overflow:visible;filter:'+filter+'}';
}
