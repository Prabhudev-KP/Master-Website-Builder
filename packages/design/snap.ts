import type {Geometry} from './placement.ts';
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
function nearest(value:number,targets:number[],threshold:number){
 const valid=targets.filter(n=>Math.abs(n-value)<=threshold).sort((a,b)=>Math.abs(a-value)-Math.abs(b-value));
 return valid[0];
}
export function snapGeometry(x:number,y:number,current:Geometry,peers:Geometry[],enabled:boolean){
 const maxX=100-current.width;
 if(!enabled)return {x:clamp(Math.round(x),0,maxX),y:clamp(Math.round(y),0,6000)};
 const px=peers.filter(p=>p.mode==='free');
 const targetsX=[0,maxX,maxX/2,...px.flatMap(p=>[p.x,p.x+p.width,p.x-current.width,p.x+p.width-current.width])].filter(v=>v>=0&&v<=maxX);
 const targetsY=[0,...px.flatMap(p=>[p.y,p.y+p.height,p.y-current.height,p.y+p.height-current.height])].filter(v=>v>=0&&v<=6000);
 const gx=nearest(x,targetsX,1.5),gy=nearest(y,targetsY,8);
 return {x:clamp(Math.round(gx??Math.round(x/2)*2),0,maxX),y:clamp(Math.round(gy??Math.round(y/8)*8),0,6000)};
}
