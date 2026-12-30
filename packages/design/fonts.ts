import {z} from 'zod';
export const fontFormats=['ttf','otf','woff','woff2'] as const;
export type FontFormat=typeof fontFormats[number];
export const fontIdPattern=/^mwb-font-[a-f0-9]{24}$/;
export const isCustomFont=(v:unknown):v is `mwb-font-${string}`=>typeof v==='string'&&fontIdPattern.test(v);
export const fontLimits={file:1024*1024,total:4*1024*1024,count:12} as const;
const mime:Record<FontFormat,string>={ttf:'font/ttf',otf:'font/otf',woff:'font/woff',woff2:'font/woff2'};
const formatName:Record<FontFormat,string>={ttf:'truetype',otf:'opentype',woff:'woff',woff2:'woff2'};
export function fontFormat(bytes:Uint8Array):FontFormat{
 if(bytes.length<48||bytes.length>fontLimits.file)throw Error('Font file must be between 48 bytes and 1 MiB.');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),tag=(o:number)=>String.fromCharCode(...bytes.subarray(o,o+4)),magic=tag(0);
 const sfnt=magic==='OTTO'||v.getUint32(0)===0x00010000;
 if(sfnt){
  const count=v.getUint16(4);if(!count||count>128||12+count*16>bytes.length)throw Error('Invalid OpenType table directory.');
  const tables=new Set<string>();for(let i=0;i<count;i++){const o=12+i*16,t=tag(o),offset=v.getUint32(o+8),len=v.getUint32(o+12);if(tables.has(t)||offset<12+count*16||offset>bytes.length||len>bytes.length-offset||t==='SVG ')throw Error('Invalid or unsupported font table.');tables.add(t);}
  for(const t of ['cmap','head','hhea','hmtx','maxp','name'])if(!tables.has(t))throw Error('Missing required font table.');
  if(magic==='OTTO'?!tables.has('CFF ')&&!tables.has('CFF2'):!tables.has('glyf')||!tables.has('loca'))throw Error('Missing font outlines.');
  return magic==='OTTO'?'otf':'ttf';
 }
 if(magic==='wOFF'||magic==='wOF2'){
  const count=v.getUint16(12),flavor=v.getUint32(4);if((flavor!==0x00010000&&flavor!==0x4f54544f)||v.getUint32(8)!==bytes.length||!count||count>128||v.getUint16(14)!==0||v.getUint32(16)>8*1024*1024||v.getUint32(16)<12+count*16)throw Error('Invalid WOFF header.');
  if(magic==='wOFF'){if(44+count*20>bytes.length)throw Error('Invalid WOFF table directory.');const tables=new Set<string>();for(let i=0;i<count;i++){const o=44+i*20,t=tag(o),off=v.getUint32(o+4),comp=v.getUint32(o+8),len=v.getUint32(o+12);if(tables.has(t)||t==='SVG '||off<44+count*20||off>bytes.length||comp>bytes.length-off||comp>len||len>8*1024*1024)throw Error('Invalid or unsupported WOFF table.');tables.add(t);}return 'woff';}
  const compressed=v.getUint32(20);if(!compressed||compressed>bytes.length-48)throw Error('Invalid WOFF2 payload.');return 'woff2';
 }
 throw Error('Choose a valid TTF, OTF, WOFF or WOFF2 font file.');
}
export function fontBytes(data:string){return Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0));}
export function fontData(bytes:Uint8Array,format:FontFormat){let bin='';for(let i=0;i<bytes.length;i+=16384)bin+=String.fromCharCode(...bytes.subarray(i,i+16384));return 'data:'+mime[format]+';base64,'+btoa(bin);}
export const FontAssetSchema=z.strictObject({id:z.string().regex(fontIdPattern),name:z.string().trim().min(1).max(100).refine(v=>!/[\u0000-\u001f\u007f]/.test(v)),format:z.enum(fontFormats),data:z.string().max(Math.ceil(fontLimits.file/3)*4+40).regex(/^data:font\/(?:ttf|otf|woff|woff2);base64,[A-Za-z0-9+/]+={0,2}$/),bytes:z.number().int().min(48).max(fontLimits.file),licenseConfirmed:z.literal(true)}).superRefine((a,ctx)=>{try{const b=fontBytes(a.data);if(b.length!==a.bytes||fontFormat(b)!==a.format||fontData(b,a.format)!==a.data)throw Error('Invalid font data.');}catch(e){ctx.addIssue({code:'custom',message:e instanceof Error?e.message:'Invalid font asset'});}});
export type FontAsset=z.infer<typeof FontAssetSchema>;
export const FontLibrarySchema=z.array(FontAssetSchema).max(fontLimits.count).superRefine((a,ctx)=>{if(new Set(a.map(x=>x.id)).size!==a.length||a.reduce((n,x)=>n+x.bytes,0)>fontLimits.total)ctx.addIssue({code:'custom',message:'Duplicate font ID or total font library exceeds 4 MiB.'});});
export function fontPath(a:FontAsset){return 'assets/fonts/'+a.id+'.'+a.format;}
export function fontFaceCss(a:FontAsset,inline=false){return '@font-face{font-family:"'+a.id+'";src:url("'+(inline?a.data:fontPath(a).slice(7))+'") format("'+formatName[a.format]+'");font-display:swap;}';}
export type FontReferenceStyle={fontFamily?:string;tablet?:{fontFamily?:string};mobile?:{fontFamily?:string}};
export function fontReferences(style:FontReferenceStyle|undefined):string[]{return [style?.fontFamily,style?.tablet?.fontFamily,style?.mobile?.fontFamily].filter(isCustomFont);}
export function stripCustomFonts(style:FontReferenceStyle|undefined){if(!style)return;for(const s of [style,style.tablet,style.mobile])if(s&&isCustomFont(s.fontFamily))delete s.fontFamily;}
