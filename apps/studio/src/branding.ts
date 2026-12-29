import {DesignSelectionSchema,designStudioSchema,LayoutSchema,LightingSchema,MotionSchema,type Motion,type LayoutId,type LightingId,type DesignSelection,type DesignStudio} from '../../../packages/design/index.ts';
export type Palette={accent:string;secondary:string;background:string;foreground:string};
export type Brand={name:string;tagline:string;logo:string;logoSize:number;palette:Palette;font:'modern'|'classic';mode:'light'|'dark';design?:DesignSelection;designStudio?:DesignStudio;layout?:LayoutId;lighting?:LightingId;motion?:Motion};
const hex=(n:number)=>Math.round(n).toString(16).padStart(2,'0');
const rgb=(v:string)=>[parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16)];
export function mix(a:string,b:string,t:number){return '#'+rgb(a).map((x,i)=>hex(x*(1-t)+rgb(b)[i]!*t)).join('');}
export function contrast(a:string,b:string){const lum=(s:string)=>rgb(s).map(x=>{const c=x/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;}).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i]!,0);const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
export function readable(color:string,bg:string){let c=color;const target=contrast('#ffffff',bg)>contrast('#000000',bg)?'#ffffff':'#000000';for(let i=0;i<20&&contrast(c,bg)<4.5;i++)c=mix(c,target,.15);return c;}
export function paletteFrom(primary:string,secondary:string,mode:Brand['mode']):Palette{
  const background=mode==='dark'?mix(primary,'#10151f',.94):mix(primary,'#ffffff',.96);
  return {accent:readable(primary,background),secondary:readable(secondary,background),background,foreground:readable(mode==='dark'?'#f5f5f5':'#26313e',background)};
}
const seeds=['#b34a2c','#167b72','#385fa3','#774e9f','#b16b19','#28764d','#b3416a'];
export function suggestName(name:string,mode:Brand['mode']='light'){let hash=0;for(const c of name.trim().toLowerCase())hash=(Math.imul(hash,31)+c.codePointAt(0)!)>>>0;return paletteFrom(seeds[hash%seeds.length]!,seeds[(hash+3)%seeds.length]!,mode);}
export function extractColors(pixels:Uint8ClampedArray):[string,string]{
  const counts=new Map<string,{count:number;rgb:number[]}>();
  for(let i=0;i+3<pixels.length;i+=4){
    const r=pixels[i]!,g=pixels[i+1]!,b=pixels[i+2]!,a=pixels[i+3]!;
    if(a<128||Math.max(r,g,b)-Math.min(r,g,b)<22||Math.max(r,g,b)<45||Math.min(r,g,b)>235)continue;
    const key=[r,g,b].map(x=>Math.floor(x/32)).join(',');
    const entry=counts.get(key)??{count:0,rgb:[0,0,0]};entry.count++;entry.rgb[0]!+=r;entry.rgb[1]!+=g;entry.rgb[2]!+=b;counts.set(key,entry);
  }
  const ranked=[...counts.values()].sort((a,b)=>b.count-a.count).map(e=>'#'+e.rgb.map(c=>hex(c/e.count)).join(''));
  const first=ranked[0]??'#385fa3';
  return [first,ranked.find(c=>rgb(c).reduce((n,x,i)=>n+Math.abs(x-rgb(first)[i]!),0)>110)??mix(first,'#207c74',.6)];
}
export async function readLogo(file:File){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5_000_000)throw new Error('Choose a PNG, JPEG or WebP under 5 MB.');
  const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const valid=file.type==='image/png'?bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71:file.type==='image/jpeg'?bytes[0]===255&&bytes[1]===216:file.type==='image/webp'&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
  if(!valid)throw new Error('Invalid image format.');
  const bitmap=await createImageBitmap(file);
  try{
    const canvas=document.createElement('canvas');const factor=Math.min(1,256/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*factor));canvas.height=Math.max(1,Math.round(bitmap.height*factor));
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image processing unavailable.');
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    return {logo:canvas.toDataURL('image/png'),colors:extractColors(ctx.getImageData(0,0,canvas.width,canvas.height).data)};
  }finally{bitmap.close();}
}
export const defaultBrand:Brand={name:'Copperleaf Café',tagline:'Good food, slow mornings.',logo:'',logoSize:42,palette:paletteFrom('#a9472c','#547654','light'),font:'classic',mode:'light'};
export function validateBrand(b:Brand):Brand{
  if(!b||typeof b.name!=='string'||!b.name.trim()||b.name.length>100||typeof b.tagline!=='string'||b.tagline.length>180||typeof b.logo!=='string'||b.logo.length>500000|| (b.logo&&!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(b.logo))||!Number.isFinite(b.logoSize)||b.logoSize<24||b.logoSize>96||!['modern','classic'].includes(b.font)||!['light','dark'].includes(b.mode)||!b.palette||!['accent','secondary','background','foreground'].every(k=>/^#[a-f0-9]{6}$/i.test(b.palette[k as keyof Palette])))throw new Error('Invalid brand kit');
  if(b.design!==undefined)DesignSelectionSchema.parse(b.design);
  if(b.designStudio!==undefined)designStudioSchema.parse(b.designStudio);
  if(b.layout!==undefined)LayoutSchema.parse(b.layout);
  if(b.lighting!==undefined)LightingSchema.parse(b.lighting);
  if(b.motion!==undefined)MotionSchema.parse(b.motion);
  return structuredClone(b);
}
