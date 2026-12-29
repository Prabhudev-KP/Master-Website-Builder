import {MediaAssetSchema,maxUploadBytes,maxAssetData,maxMediaDimension,type MediaAsset} from '../../../packages/media/index.ts';
export async function readMedia(file:File):Promise<MediaAsset>{
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||!file.size||file.size>maxUploadBytes)throw new Error('Choose a PNG, JPEG or WebP image under 10 MB.');
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const word=(i:number,n:number)=>String.fromCharCode(...bytes.slice(i,i+n));
 if(!(file.type==='image/png'?word(0,8)==='\x89PNG\r\n\x1a\n':file.type==='image/jpeg'?bytes[0]===255&&bytes[1]===216:word(0,4)==='RIFF'&&word(8,4)==='WEBP'))throw new Error('Image format does not match the file.');
 const bitmap=await createImageBitmap(file);
 try{
  if(bitmap.width*bitmap.height>40_000_000)throw new Error('Image exceeds the 40 megapixel processing limit.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image processing is unavailable.');
  let scale=Math.min(1,maxMediaDimension/Math.max(bitmap.width,bitmap.height));
  for(let i=0;i<8;i++){
   canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
   const data=canvas.toDataURL('image/webp',.82);
   if(data.length<=maxAssetData)return MediaAssetSchema.parse({id:'img-'+crypto.randomUUID(),name:file.name.replace(/\.[^.]+$/,'').trim().slice(0,100)||'Image',data,width:canvas.width,height:canvas.height,originalBytes:file.size});
   scale*=.72;
  }
  throw new Error('Image could not fit the per-image storage budget.');
 }finally{bitmap.close();}
}
