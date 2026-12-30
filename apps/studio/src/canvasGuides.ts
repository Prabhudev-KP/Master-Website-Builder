import type {Geometry} from '../../../packages/design/index.ts';
export type Guide={id:string;axis:'x'|'y';position:number;locked:boolean};
export type GuideSettings={rulers:boolean;visible:boolean;grid:boolean;columns:number;gutter:number;margin:number;safe:number;snap:boolean;guides:Guide[]};
export const defaultGuides:GuideSettings={rulers:false,visible:true,grid:false,columns:0,gutter:24,margin:0,safe:0,snap:false,guides:[]};
export const clampGuide=(n:number,max=7600)=>Math.max(0,Math.min(max,Math.round(Number.isFinite(n)?n:0)));
export function guideTargets(settings:GuideSettings,width:number,height:number){
 if(!settings.visible||width<=0)return {x:[],y:[]};
 const x=settings.guides.filter(g=>g.axis==='x').map(g=>g.position).filter(n=>n<=width),y=settings.guides.filter(g=>g.axis==='y').map(g=>g.position).filter(n=>n<=height);
 for(const n of [settings.margin,settings.safe])if(n>0){if(n<width/2)x.push(n,width-n);if(n<height/2)y.push(n,height-n);}
 if(settings.grid){for(let n=0;n<=width;n+=24)x.push(n);for(let n=0;n<=height;n+=24)y.push(n);}
 const cols=columnBounds(settings,width);for(const c of cols)x.push(c.left,c.left+c.width);
 return {x,y};
}
export function columnBounds(settings:GuideSettings,width:number){
 const count=settings.columns,margin=Math.min(settings.margin,width/2),inner=width-margin*2,w=(inner-(count-1)*settings.gutter)/count;
 return count>0&&w>0?Array.from({length:count},(_,i)=>({left:margin+i*(w+settings.gutter),width:w})):[];
}
function nearEdge(value:number,size:number,targets:number[],radius:number){
 const ds=targets.flatMap(n=>[n-value,n-value-size/2,n-value-size]).filter(d=>Math.abs(d)<=radius).sort((a,b)=>Math.abs(a)-Math.abs(b));return ds[0]??0;
}
export function snapToCanvasGuides(x:number,y:number,g:Geometry,settings:GuideSettings,width:number,height:number,scale=1,offset?:{x:number;y:number;width:number}){
 if(!settings.snap||!settings.visible||width<=0)return {x,y};
 const targets=guideTargets(settings,offset?.width??width,height),radius=8/Math.max(.25,scale);
 return {x:Math.max(0,Math.min(100-g.width,Math.round(x+nearEdge((offset?.x??0)+x*width/100,g.width*width/100,targets.x,radius)*100/width))),y:Math.max(0,Math.min(6000,Math.round(y+nearEdge((offset?.y??0)+y,g.height,targets.y,radius))))};
}
export function unzoom(value:number,scale:number){return value/Math.max(.25,scale);}
