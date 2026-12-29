// A bounded, normalized contour derived from an alpha raster. Tight uses the
// convex hull; through preserves open recesses on the two scanline edges.
// CSS floats cannot place line fragments inside completely enclosed holes.
type Point=[number,number];
const cross=(o:Point,a:Point,b:Point)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
function hull(points:Point[]):Point[]{
 const sorted=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const half=(p:Point[])=>{const out:Point[]=[];for(const x of p){while(out.length>=2&&cross(out.at(-2)!,out.at(-1)!,x)<=0)out.pop();out.push(x);}return out.slice(0,-1);};
 return [...half(sorted),...half(sorted.reverse())];
}
export function alphaContour(alpha:Uint8ClampedArray,width:number,height:number,mode:'tight'|'through'):Point[]{
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>64||height>32||alpha.length!==width*height)throw new Error('Invalid alpha raster');
 const left:Point[]=[],right:Point[]=[];const q=(n:number,d:number)=>Math.round(100*n/d);
 for(let y=0;y<height;y++){
  let lo=width,hi=-1;for(let x=0;x<width;x++)if(alpha[y*width+x]!>=48){lo=Math.min(lo,x);hi=Math.max(hi,x);}
  if(hi<0)continue; // skip fully transparent rows; enclosed gaps are not independently flowed
  left.push([q(lo,width),q(y,height)],[q(lo,width),q(y+1,height)]);
  right.push([q(hi+1,width),q(y,height)],[q(hi+1,width),q(y+1,height)]);
 }
 const outline=[...left,...right.reverse()];const points=mode==='tight'?hull(outline):outline;
 if(points.length<3||!alpha.some(a=>a>=48))throw new Error('Image has no visible contour; use square wrapping.');
 return points;
}
