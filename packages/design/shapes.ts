import {z} from 'zod';
import {geometryAt,type Breakpoint,type Placement,type Geometry} from './placement.ts';
export const shapeKinds=['rectangle','rounded','ellipse','triangle','polygon','line','arrow','diamond','star','hexagon','chevron','burst','speech','badge','heart','check','plus','divider','document','connector'] as const;
export type ShapeKind=typeof shapeKinds[number];
export const arrowKinds=['none','triangle','open','circle'] as const;
const color=z.string().regex(/^#[0-9a-f]{6}$/i),point=z.number().int().min(0).max(100);
export const anchorSides=['top','right','bottom','left','center'] as const;
export const routeKinds=['straight','elbow','curved'] as const;
const attachment=z.strictObject({target:z.string().min(1).max(120),side:z.enum(anchorSides)});
export const ShapeSchema=z.strictObject({kind:z.enum(shapeKinds),fill:z.enum(['none','solid','gradient']),color,gradientColor:color,gradientAngle:z.number().int().min(0).max(360),strokeColor:color,strokeWidth:z.number().int().min(0).max(12),strokeStyle:z.enum(['solid','dashed','dotted']),radius:z.number().int().min(0).max(40),sides:z.number().int().min(3).max(12),x1:point,y1:point,x2:point,y2:point,startArrow:z.enum(arrowKinds),endArrow:z.enum(arrowKinds),shadow:z.strictObject({enabled:z.boolean(),color,opacity:point,x:z.number().int().min(-30).max(30),y:z.number().int().min(-30).max(30),blur:z.number().int().min(0).max(30)}),decorative:z.boolean(),label:z.string().max(240),routing:z.enum(routeKinds).optional(),startAttachment:attachment.optional(),endAttachment:attachment.optional()});
export type ShapeSettings=z.infer<typeof ShapeSchema>;
export const shapeNames:Record<ShapeKind,string>={rectangle:'Rectangle',rounded:'Rounded rectangle',ellipse:'Ellipse',triangle:'Triangle',polygon:'Polygon',line:'Line',arrow:'Arrow',diamond:'Diamond',star:'Star',hexagon:'Hexagon',chevron:'Chevron',burst:'Burst',speech:'Speech callout',badge:'Badge',heart:'Heart',check:'Check mark',plus:'Plus symbol',divider:'Divider',document:'Document',connector:'Connector'};
export const isLineShape=(s:ShapeSettings)=>['line','arrow','divider','connector'].includes(s.kind);
export function makeShape(kind:ShapeKind='rectangle'):ShapeSettings{return ShapeSchema.parse({kind,fill:'solid',color:'#28967c',gradientColor:'#87d4bf',gradientAngle:45,strokeColor:'#1b4055',strokeWidth:2,strokeStyle:'solid',radius:kind==='rounded'?16:0,sides:6,x1:10,y1:50,x2:90,y2:50,startArrow:'none',endArrow:kind==='arrow'||kind==='connector'?'triangle':'none',shadow:{enabled:false,color:'#17253b',opacity:35,x:3,y:5,blur:8},decorative:true,label:''});}
export const basicShapeKinds=shapeKinds.slice(0,7);
export const advancedShapeKinds=shapeKinds.slice(7);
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
 if(s.kind==='connector'){graphic='<path data-connector-route="true" d="'+connectorPath(s)+'"'+attrs+(s.startArrow!=='none'?' marker-start="url(#'+id+'-start)"':'')+(s.endArrow!=='none'?' marker-end="url(#'+id+'-end)"':'')+'/>';}
 else if(line){graphic='<line x1="'+s.x1+'" y1="'+s.y1+'" x2="'+s.x2+'" y2="'+s.y2+'"'+attrs+(s.startArrow!=='none'?' marker-start="url(#'+id+'-start)"':'')+(s.endArrow!=='none'?' marker-end="url(#'+id+'-end)"':'')+'/>';}
 else if(s.kind==='rectangle'||s.kind==='rounded')graphic='<rect x="7" y="7" width="86" height="86" rx="'+s.radius+'"'+attrs+'/>';
 else if(s.kind==='ellipse')graphic='<ellipse cx="50" cy="50" rx="43" ry="43"'+attrs+'/>';
 else if(s.kind==='heart')graphic='<path d="M 50 88 C 40 77 7 56 7 33 C 7 8 40 3 50 25 C 60 3 93 8 93 33 C 93 56 60 77 50 88 Z"'+attrs+'/>';
 else if(s.kind==='speech')graphic='<path d="M 8 12 H 92 V 68 H 48 L 25 92 V 68 H 8 Z"'+attrs+'/>';
 else if(s.kind==='badge')graphic='<path d="M 50 7 L 63 17 79 15 86 31 95 50 86 70 79 85 63 83 50 93 37 83 21 85 14 70 5 50 14 31 21 15 37 17 Z"'+attrs+'/>';
 else if(s.kind==='document')graphic='<path d="M 15 7 H 62 L 85 30 V 93 H 15 Z M 62 7 V 30 H 85"'+attrs+'/>';
 else if(s.kind==='chevron')graphic='<polygon points="7,8 55,8 93,50 55,92 7,92 45,50"'+attrs+'/>';
 else if(s.kind==='diamond')graphic='<polygon points="50,7 93,50 50,93 7,50"'+attrs+'/>';
 else if(s.kind==='check')graphic='<polygon points="8,52 21,37 39,55 79,12 94,26 39,87"'+attrs+'/>';
 else if(s.kind==='plus')graphic='<polygon points="38,7 62,7 62,38 93,38 93,62 62,62 62,93 38,93 38,62 7,62 7,38 38,38"'+attrs+'/>';
 else if(s.kind==='star'||s.kind==='burst'){const count=s.kind==='star'?5:12;const pts=Array.from({length:count*2},(_,i)=>{const a=Math.PI*i/count-Math.PI/2,r=i%2===0?44:s.kind==='star'?20:34;return num(50+r*Math.cos(a))+','+num(50+r*Math.sin(a));}).join(' ');graphic='<polygon points="'+pts+'"'+attrs+'/>';}
 else {const sides=s.kind==='triangle'?3:s.kind==='hexagon'?6:s.sides,pts=Array.from({length:sides},(_,i)=>{const a=2*Math.PI*i/sides-Math.PI/2;return num(50+43*Math.cos(a))+','+num(50+43*Math.sin(a));}).join(' ');graphic='<polygon points="'+pts+'"'+attrs+'/>';}
 return '<svg class="mwb-vector-shape" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none" '+(s.decorative?'aria-hidden="true" focusable="false"':'role="img" aria-label="'+esc(s.label||shapeNames[s.kind])+'"')+'>'+(defs?'<defs>'+defs+'</defs>':'')+graphic+'</svg>';
}
export function shapeCss(cls:string,s:ShapeSettings){
 const a=ShapeSchema.parse(s),root='.'+cls;const shadow=a.shadow;
 const filter=shadow.enabled?'drop-shadow('+shadow.x+'px '+shadow.y+'px '+shadow.blur+'px '+shadow.color+Math.round(shadow.opacity*255/100).toString(16).padStart(2,'0')+')':'none';
 return root+'{width:100%;min-width:0;max-width:100%;overflow:visible}'+root+' .mwb-shape-art{width:100%;min-width:0;overflow:visible}'+root+' .mwb-vector-shape{display:block;width:100%;height:auto;aspect-ratio:'+(isLineShape(a)?'4/1':'2/1')+';overflow:visible;filter:'+filter+'}';
}

// Connector coordinates are derived, never written back to the saved document.
// A link is local to a compatible surface and falls back to its editable endpoint
// if the target is absent, hidden, reparented or in normal flow at this breakpoint.
type Endpoint={x:number;y:number};
export type ConnectorTarget={id:string;placement?:Placement;hidden?:boolean;connector?:boolean};
export function connectorPath(s:Pick<ShapeSettings,'x1'|'x2'|'y1'|'y2'|'routing'>){
 const {x1,y1,x2,y2}=s,m=num((x1+x2)/2);
 return s.routing==='elbow'?`M ${x1} ${y1} H ${m} V ${y2} H ${x2}`:s.routing==='curved'?`M ${x1} ${y1} C ${m} ${y1} ${m} ${y2} ${x2} ${y2}`:`M ${x1} ${y1} L ${x2} ${y2}`;
}
export function connectorFrame(s:ShapeSettings,p:Placement|undefined,targets:ConnectorTarget[],bp:Breakpoint){
 if(s.kind!=='connector'||!p||(!s.startAttachment&&!s.endAttachment))return;
 const g=geometryAt(p,bp);if(g.mode!=='free')return;
 const origin=(q:Geometry)=>Math.min(q.x,100-q.width);
 const fallback=(x:number,y:number):Endpoint=>({x:origin(g)+g.width*x/100,y:g.y+g.height*y/100});
 const point=(a:ShapeSettings['startAttachment'],f:Endpoint)=>{const t=targets.find(t=>t.id===a?.target&&!t.hidden&&!t.connector);if(!a||!t?.placement)return f;const q=geometryAt(t.placement,bp);if(q.mode!=='free')return f;return {x:origin(q)+q.width*(a.side==='left'?0:a.side==='right'?1:.5),y:q.y+q.height*(a.side==='top'?0:a.side==='bottom'?1:.5)};};
 const a=point(s.startAttachment,fallback(s.x1,s.y1)),b=point(s.endAttachment,fallback(s.x2,s.y2));
 const width=Math.min(100,Math.max(5,Math.ceil(Math.abs(a.x-b.x))+2)),height=Math.max(32,Math.ceil(Math.abs(a.y-b.y))+16);if(height>1600)return;
 const x=Math.max(0,Math.min(100-width,Math.floor(Math.min(a.x,b.x)-1))),y=Math.max(0,Math.min(6000,Math.floor(Math.min(a.y,b.y)-8)));
 const v=(n:number)=>Math.max(0,Math.min(100,Math.round(n)));
 const shape={...s,x1:v((a.x-x)*100/width),y1:v((a.y-y)*100/height),x2:v((b.x-x)*100/width),y2:v((b.y-y)*100/height)};
 return {geometry:{mode:'free' as const,x,y,width,height},shape};
}
export function connectorLayout(s:ShapeSettings,p:Placement|undefined,targets:ConnectorTarget[]){
 const d=connectorFrame(s,p,targets,'desktop'),t=connectorFrame(s,p,targets,'tablet'),m=connectorFrame(s,p,targets,'mobile');
 if(!p||(!d&&!t&&!m))return {placement:p,css:()=>''};
 const placement:Placement={...p,...(d?.geometry??{}),wrap:undefined,tablet:t?.geometry??geometryAt(p,'tablet'),mobile:m?.geometry??geometryAt(p,'mobile')};
 const css=(cls:string,bp?:Breakpoint)=>{const rule=(frame:ReturnType<typeof connectorFrame>)=>'.'+cls+' [data-connector-route]{d:path("'+connectorPath(frame?.shape??s)+'")}';return bp?rule(bp==='desktop'?d:bp==='tablet'?t:m):rule(d)+'@media(min-width:768px) and (max-width:1023px){'+rule(t)+'}@media(max-width:767px){'+rule(m)+'}';};
 return {placement,css};
}
