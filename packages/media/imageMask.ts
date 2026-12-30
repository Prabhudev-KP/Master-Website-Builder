import {z} from 'zod';
export const maskKinds=['rectangle','rounded','circle','ellipse','triangle','diamond','hexagon','star','custom'] as const;
export type MaskKind=typeof maskKinds[number];
export const maskNames:Record<MaskKind,string>={rectangle:'Rectangle',rounded:'Rounded rectangle',circle:'Circle',ellipse:'Ellipse',triangle:'Triangle',diamond:'Diamond',hexagon:'Hexagon',star:'Star',custom:'Custom polygon'};
const point=z.strictObject({x:z.number().int().min(0).max(100),y:z.number().int().min(0).max(100)});
export const MaskPointsSchema=z.array(point).min(3).max(24).refine(p=>new Set(p.map(a=>a.x+','+a.y)).size===p.length&&Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length]!;return s+a.x*b.y-b.x*a.y;},0))>=20,'Use distinct points enclosing a visible area');
export const ImageMaskSchema=z.strictObject({kind:z.enum(maskKinds),enabled:z.boolean(),rounding:z.number().int().min(0).max(50),points:MaskPointsSchema});
export type ImageMask=z.infer<typeof ImageMaskSchema>;
export function makeMask(kind:MaskKind='rounded'):ImageMask{return {kind,enabled:true,rounding:18,points:[{x:50,y:0},{x:100,y:100},{x:0,y:100}]};}
const polygons:Partial<Record<MaskKind,string>>={triangle:'50% 0%,100% 100%,0% 100%',diamond:'50% 0%,100% 50%,50% 100%,0% 50%',hexagon:'25% 0%,75% 0%,100% 50%,75% 100%,25% 100%,0% 50%',star:'50% 0%,61% 35%,98% 35%,68% 57%,79% 95%,50% 72%,21% 95%,32% 57%,2% 35%,39% 35%'};
export function maskClip(input:ImageMask):string{
 const m=ImageMaskSchema.parse(input);if(!m.enabled)return 'none';
 switch(m.kind){case 'rectangle':return 'inset(0)';case 'rounded':return 'inset(0 round '+m.rounding+'%)';case 'circle':return 'circle(closest-side at 50% 50%)';case 'ellipse':return 'ellipse(50% 50% at 50% 50%)';case 'custom':return 'polygon('+m.points.map(p=>p.x+'% '+p.y+'%').join(',')+')';default:return 'polygon('+polygons[m.kind]+')';}
}
export function parseMaskPoints(input:string){if(input.length>600)throw Error('Maximum 24 coordinate pairs.');return MaskPointsSchema.parse(input.trim().split(/\n/).map(line=>{const match=/^\s*(\d{1,3})\s*,\s*(\d{1,3})\s*$/.exec(line);if(!match)throw Error('Enter one X,Y pair per line (0–100).');return {x:Number(match[1]),y:Number(match[2])};}));}
