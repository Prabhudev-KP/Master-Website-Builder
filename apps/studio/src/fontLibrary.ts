import {FontAssetSchema,FontLibrarySchema,fontFormat,fontData,fontReferences,fontLimits,type FontAsset} from '../../../packages/design/index.ts';
import {pageList,siteOf} from './pages.ts';
import {walkTrial} from './trial.ts';
import type {WorkspaceProject} from './projects.ts';
export const projectFontUses=(p:WorkspaceProject,id:string)=>[...pageList(p).map(q=>q.data),siteOf(p).layout].flatMap(d=>walkTrial(d.content)).filter(b=>fontReferences(b.props.design).includes(id)).length;
export function removeProjectFont(p:WorkspaceProject,id:string){if(projectFontUses(p,id))throw Error('This font is in use. Change all text references before deleting it.');return FontLibrarySchema.parse((p.fonts??[]).filter(a=>a.id!==id));}
export async function readFontFile(file:File,name:string,license:boolean):Promise<FontAsset>{
 if(!license)throw Error('Confirm permission to embed this font.');
 if(file.size>fontLimits.file||file.size<48)throw Error('Font must be between 48 bytes and 1 MiB.');
 const buffer=await file.arrayBuffer(),bytes=new Uint8Array(buffer),format=fontFormat(bytes);
 const ext=file.name.split('.').at(-1)?.toLowerCase();if(ext!==format)throw Error('The file extension does not match its actual font format.');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))).map(b=>b.toString(16).padStart(2,'0')).join('');
 const id='mwb-font-'+hash.slice(0,24);
 // Browser font loader performs its native font sanitizer before accepting an upload.
 try{const face=new FontFace(id,buffer);await face.load();}catch{throw Error('The browser could not decode this font. Choose a valid supported file.');}
 return FontAssetSchema.parse({id,name:name.trim()||file.name.replace(/\.[^.]+$/,''),format,data:fontData(bytes,format),bytes:bytes.length,licenseConfirmed:true});
}
