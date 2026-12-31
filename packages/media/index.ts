import {z} from 'zod';
import {ImageEditSchema} from './imageEdit.ts';
export * from './imageEdit.ts';
export * from './photoAdjust.ts';
export * from './imageMask.ts';
export const maxMediaCount=40;
export const maxMediaData=6_000_000;
export const maxAssetData=1_000_000;
export const maxMediaDimension=1600;
export const maxUploadBytes=10_000_000;
export const mediaId=z.string().regex(/^img-[a-z0-9-]{1,60}$/);
export const imageFit=z.enum(['cover','contain']);
export const imageRatio=z.enum(['auto','16x9','4x3','1x1']);
export const imageFields={assetId:z.union([z.literal(''),mediaId]),alt:z.string().max(240),decorative:z.boolean(),fit:imageFit,ratio:imageRatio,caption:z.string().max(240),imageEdit:ImageEditSchema.optional()};
export const ImageSettingsSchema=z.strictObject(imageFields);
export type ImageSettings=z.infer<typeof ImageSettingsSchema>;
export const defaultImage:ImageSettings={assetId:'',alt:'',decorative:false,fit:'contain',ratio:'auto',caption:''};
export function bytesOf(data:string){return Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0));}
export function rasterDimensions(data:string):{width:number;height:number}|undefined{
 try{
  const b=bytesOf(data),v=new DataView(b.buffer),word=(i:number,n:number)=>String.fromCharCode(...b.slice(i,i+n));
  if(data.startsWith('data:image/png;base64,')&&b.length>=45&&word(0,8)==='\x89PNG\r\n\x1a\n'&&word(12,4)==='IHDR'&&v.getUint32(8)===13){
   let i=8,seenData=false;while(i+12<=b.length){const size=v.getUint32(i),kind=word(i+4,4);if(size>b.length-i-12)return;if(kind==='IDAT'&&size>0)seenData=true;if(kind==='IEND')return seenData&&size===0&&i+12===b.length?{width:v.getUint32(16),height:v.getUint32(20)}:undefined;i+=12+size;}return;
  }
  if(!data.startsWith('data:image/webp;base64,')||b.length<30||word(0,4)!=='RIFF'||word(8,4)!=='WEBP'||v.getUint32(4,true)+8!==b.length)return;
  let i=12,hasImage=false;while(i+8<=b.length){const n=v.getUint32(i+4,true),tag=word(i,4);if(n>b.length-i-8)return;if((tag==='VP8 '||tag==='VP8L')&&n>=10)hasImage=true;i+=8+n+(n%2);}if(i!==b.length||!hasImage)return;
  const kind=word(12,4);
  if(kind==='VP8X'&&!(b[20]!&2)&&v.getUint32(16,true)===10)return {width:1+b[24]!+(b[25]!<<8)+(b[26]!<<16),height:1+b[27]!+(b[28]!<<8)+(b[29]!<<16)};
  if(kind==='VP8L'&&b[20]===0x2f){const t=v.getUint32(21,true);return {width:(t&0x3fff)+1,height:((t>>>14)&0x3fff)+1};}
  if(kind==='VP8 '&&b[23]===0x9d&&b[24]===1&&b[25]===0x2a)return {width:v.getUint16(26,true)&0x3fff,height:v.getUint16(28,true)&0x3fff};
 }catch{/* rejected by schema */}
}
const VariantSchema=z.strictObject({width:z.union([z.literal(480),z.literal(960)]),height:z.number().int().min(1).max(maxMediaDimension),data:z.string().max(maxAssetData).regex(/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+={0,2}$/)});
export type MediaVariant=z.infer<typeof VariantSchema>;
export const MediaAssetSchema=z.strictObject({id:mediaId,name:z.string().trim().min(1).max(100),data:z.string().max(maxAssetData).regex(/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+={0,2}$/),width:z.number().int().min(1).max(maxMediaDimension),height:z.number().int().min(1).max(maxMediaDimension),originalBytes:z.number().int().min(1).max(maxUploadBytes),variants:z.array(VariantSchema).max(2).optional()}).superRefine((a,ctx)=>{
 const dimensions=rasterDimensions(a.data);
 if(!dimensions||dimensions.width!==a.width||dimensions.height!==a.height)ctx.addIssue({code:'custom',message:'Invalid raster header or dimensions',path:['data']});
 const widths=new Set<number>();
 for(const v of a.variants??[]){const d=rasterDimensions(v.data);if(widths.has(v.width)||v.width>=a.width||v.height!==Math.max(1,Math.round(a.height*v.width/a.width))||!d||d.width!==v.width||d.height!==v.height||v.data.length>=a.data.length)ctx.addIssue({code:'custom',message:'Invalid responsive image variant',path:['variants']});widths.add(v.width);}
});
export type MediaAsset=z.infer<typeof MediaAssetSchema>;
export const mediaEncodedSize=(a:MediaAsset)=>a.data.length+(a.variants??[]).reduce((n,v)=>n+v.data.length,0);
export function variantPath(a:MediaAsset,v:MediaVariant){return 'assets/media/variants/'+a.id+'/'+v.width+(v.data.startsWith('data:image/webp;')?'.webp':'.png');}
export const MediaSchema=z.array(MediaAssetSchema).max(maxMediaCount).superRefine((assets,ctx)=>{
 if(new Set(assets.map(a=>a.id)).size!==assets.length)ctx.addIssue({code:'custom',message:'Duplicate media ID'});
 if(assets.reduce((n,a)=>n+mediaEncodedSize(a),0)>maxMediaData)ctx.addIssue({code:'custom',message:'Media library exceeds the 6 MB encoded budget'});
});
export function assetPath(a:MediaAsset){return 'assets/media/'+a.id+(a.data.startsWith('data:image/webp;')?'.webp':'.png');}
export const ratios={auto:undefined,'16x9':'16 / 9','4x3':'4 / 3','1x1':'1 / 1'} as const;
