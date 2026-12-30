import {z} from 'zod';
const point=z.strictObject({x:z.number().int().min(0).max(1000),y:z.number().int().min(0).max(600)});
export type DrawPoint=z.infer<typeof point>;
export const drawingTools=['pencil','pen','highlighter','line','curve'] as const;
export type DrawingTool=typeof drawingTools[number];
export const StrokeSchema=z.strictObject({tool:z.enum(drawingTools),points:z.array(point).min(2).max(200),color:z.string().regex(/^#[0-9a-f]{6}$/i),width:z.number().int().min(1).max(48),opacity:z.number().int().min(1).max(100)}).superRefine((v,ctx)=>{if(v.tool==='line'&&v.points.length!==2||v.tool==='curve'&&v.points.length!==3)ctx.addIssue({code:'custom',message:'Line requires two points and curve requires three'});});
export type DrawStroke=z.infer<typeof StrokeSchema>;
export const DrawingSchema=z.strictObject({label:z.string().max(240),strokes:z.array(StrokeSchema).max(40),width:z.number().int().min(10).max(100)}).superRefine((v,ctx)=>{if(v.strokes.reduce((n,s)=>n+s.points.length,0)>2000)ctx.addIssue({code:'custom',message:'Drawing exceeds 2,000 points'});});
export type DrawingSettings=z.infer<typeof DrawingSchema>;
export const makeDrawing=():DrawingSettings=>({label:'Drawing',strokes:[],width:100});
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function strokePath(s:DrawStroke){const [a,b,c]=s.points;return 'M '+a!.x+' '+a!.y+(s.tool==='curve'?' Q '+b!.x+' '+b!.y+' '+c!.x+' '+c!.y:s.points.slice(1).map(p=>' L '+p.x+' '+p.y).join(''));}
export function drawingSvg(input:DrawingSettings){const d=DrawingSchema.parse(input);return '<svg xmlns="http://www.w3.org/2000/svg" class="mwb-drawing-svg" viewBox="0 0 1000 600" role="img" aria-label="'+escape(d.label||'Drawing')+'"><title>'+escape(d.label||'Drawing')+'</title>'+d.strokes.map(s=>'<path d="'+strokePath(s)+'" fill="none" stroke="'+s.color+'" stroke-width="'+s.width+'" stroke-opacity="'+s.opacity/100+'" stroke-linecap="round" stroke-linejoin="round"/>').join('')+'</svg>';}
export function drawingCss(cls:string,d:DrawingSettings){return '.'+cls+'{min-width:0;max-width:100%}.'+cls+' .mwb-drawing-svg{display:block;width:'+d.width+'%;height:auto;max-width:100%;margin:auto}';}
export function addDrawingStroke(d:DrawingSettings,s:DrawStroke){return DrawingSchema.parse({...d,strokes:[...d.strokes,s]});}
