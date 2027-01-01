import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate';
import {makeBackup,parseBackup} from './storage.ts';
import type {WorkspaceProject} from './projects.ts';
const archiveLimit=24_000_000;
const manifestName='source-manifest.json',projectName='project-backup.json',readmeName='README.txt';
const allowed=new Set([manifestName,projectName,readmeName]);
const hash=async(content:Uint8Array)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(content)))].map(n=>n.toString(16).padStart(2,'0')).join('');
export async function buildSourceArchive(project:WorkspaceProject){
 const files:Record<string,Uint8Array>={[projectName]:strToU8(JSON.stringify(makeBackup([project]),null,2)),[readmeName]:strToU8('Master Website Builder editable source archive\n\nImport this ZIP via Import source ZIP in the builder, or restore project-backup.json as a workspace backup. Then Review & export to regenerate deployment files. This is not a hostable website or the builder application source code. The archive contains private editable draft content, assets, and export settings; keep it private. Local version history and reusable library are stored separately.\n')};
 if(files[projectName]!.length>archiveLimit)throw new Error('Editable source exceeds the 24 MB archive limit.');
 const inventory=await Promise.all(Object.entries(files).map(async([path,data])=>({path,bytes:data.length,sha256:await hash(data)})));
 files[manifestName]=strToU8(JSON.stringify({format:'mwb-source-archive',version:1,files:inventory},null,2));
 return zipSync(files,{level:6,mtime:new Date('2026-01-01T00:00:00Z')});
}
export async function readSourceArchive(data:Uint8Array){
 if(!data.length||data.length>archiveLimit)throw new Error('Source ZIP must be under 24 MB.');
 const seen=new Set<string>();let total=0;
 const files=unzipSync(data,{filter:f=>{if(!allowed.has(f.name)||seen.has(f.name)||!Number.isSafeInteger(f.originalSize)||f.originalSize<0||f.originalSize>(f.name===projectName?archiveLimit:16000))throw new Error('Invalid or unexpected source archive entry');seen.add(f.name);total+=f.originalSize;if(total>archiveLimit+32000)throw new Error('Source archive exceeds unpacked size limit');return true;}});
 if(seen.size!==allowed.size||Object.keys(files).length!==allowed.size)throw new Error('Incomplete source archive');
 const manifest=JSON.parse(strFromU8(files[manifestName]!)) as {format:string;version:number;files:{path:string;bytes:number;sha256:string}[]};
 if(manifest.format!=='mwb-source-archive'||manifest.version!==1||!Array.isArray(manifest.files)||manifest.files.length!==2)throw new Error('Unsupported source archive manifest');
 for(const path of [projectName,readmeName]){const entry=manifest.files.find(f=>f.path===path),bytes=files[path]!;if(!entry||entry.bytes!==bytes.length||entry.sha256!==await hash(bytes))throw new Error('Source archive checksum mismatch: '+path);}
 const projects=parseBackup(JSON.parse(strFromU8(files[projectName]!)));if(projects.length!==1)throw new Error('Source archive must contain exactly one project');
 return projects[0]!;
}
