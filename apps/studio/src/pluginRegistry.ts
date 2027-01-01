import {z} from 'zod';
import {DesignSelectionSchema} from '../../../packages/design/index.ts';
import {mixSections,type MixSection} from './projects.ts';
import type {CatalogueDraft} from './adminCatalogue.ts';

export const registryKey='mwb-plugin-registry-v1';
export const registryLimit=50;
const identifier=z.string().regex(/^[a-z][a-z0-9-]{0,47}$/);
const version=z.string().regex(/^(0|[1-9][0-9]{0,3})\.(0|[1-9][0-9]{0,3})\.(0|[1-9][0-9]{0,3})$/);
const refSchema=z.strictObject({id:identifier,version});
const permissionIds=['local-basket','external-message-handoff'] as const;
const featureIds=['basket','order.message'] as const;
export const manifestSchema=z.strictObject({
 schemaVersion:z.literal(1),id:identifier,version,name:z.string().trim().min(1).max(80),
 blocks:z.array(z.enum(mixSections)).max(mixSections.length),
 theme:DesignSelectionSchema.optional(),
 features:z.array(z.enum(featureIds)).max(2),
 requires:z.array(refSchema).max(12),
 conflicts:z.array(identifier).max(12),
 permissions:z.array(z.enum(permissionIds)).max(2)
});
export type PluginManifest=z.infer<typeof manifestSchema>;
export function parseManifest(text:string):PluginManifest{
 if(new TextEncoder().encode(text).length>16000)throw Error('Manifest exceeds 16 KB');
 return manifestSchema.parse(JSON.parse(text));
}
function unique(values:string[],label:string){if(new Set(values).size!==values.length)throw Error('Duplicate '+label);}
export function composeManifest(manifest:PluginManifest,registered:PluginManifest[]):Pick<CatalogueDraft,'sections'|'theme'|'options'>{
 const root=manifestSchema.parse(manifest),map=new Map(registered.map(m=>[m.id,m]));
 if(map.has(root.id))throw Error('Plugin ID already registered');
 map.set(root.id,root);
 const visiting=new Set<string>(),seen=new Map<string,PluginManifest>();
 function visit(m:PluginManifest){
  if(visiting.has(m.id))throw Error('Dependency cycle: '+m.id);
  if(seen.has(m.id))return;
  visiting.add(m.id);
  unique(m.blocks,'block');unique(m.features,'feature');unique(m.permissions,'permission');unique(m.conflicts,'conflict');unique(m.requires.map(r=>r.id),'dependency');
  if(m.conflicts.includes(m.id))throw Error('Self conflict: '+m.id);
  for(const r of m.requires){const dep=map.get(r.id);if(!dep||dep.version!==r.version)throw Error('Missing exact dependency: '+r.id+' @ '+r.version);visit(dep);}
  visiting.delete(m.id);seen.set(m.id,m);
 }
 visit(root);
 const blocks=new Set<MixSection>(),features=new Set<string>();let theme:PluginManifest['theme'];
 for(const m of seen.values()){
  for(const conflict of m.conflicts)if(seen.has(conflict))throw Error('Conflicting plugins: '+m.id+' and '+conflict);
  m.blocks.forEach(b=>blocks.add(b));m.features.forEach(f=>features.add(f));
  if(m.theme){if(theme&&JSON.stringify(theme)!==JSON.stringify(m.theme))throw Error('Conflicting theme registrations');theme=m.theme;}
 }
 if(!blocks.size&&!theme&&!features.size)throw Error('Manifest has no supported contributions');
 if(features.has('order.message')&&!features.has('basket'))throw Error('Message enquiry requires basket');
 if(features.has('basket')&&!blocks.has('menu'))throw Error('Basket requires a menu block');
 const needed=permissionIds.filter(p=>p==='local-basket'?features.has('basket'):features.has('order.message'));
 if(needed.length!==root.permissions.length||needed.some(p=>!root.permissions.includes(p)))throw Error('Permissions must exactly match effective features (including dependencies)');
 return {sections:mixSections.filter(b=>blocks.has(b)),...(theme?{theme:structuredClone(theme)}:{}),options:{basket:features.has('basket'),message:features.has('order.message')}};
}
export function validateRegistry(raw:unknown):PluginManifest[]{
 const rows=z.array(manifestSchema).max(registryLimit).parse(raw);
 const checked:PluginManifest[]=[];
 for(const row of rows){composeManifest(row,checked);checked.push(row);}
 return checked;
}
export function readRegistry(storage:Pick<Storage,'getItem'>):PluginManifest[]{
 const raw=storage.getItem(registryKey);return raw===null?[]:validateRegistry(JSON.parse(raw));
}
export function registerManifest(storage:Pick<Storage,'getItem'|'setItem'>,expected:PluginManifest[],candidate:PluginManifest):PluginManifest[]{
 if(JSON.stringify(readRegistry(storage))!==JSON.stringify(expected))throw Error('Registry changed in another tab. Reload before registering.');
 const next=validateRegistry([...expected,candidate]);storage.setItem(registryKey,JSON.stringify(next));return next;
}
export function registeredConfiguration(manifest:PluginManifest,rows:PluginManifest[]){
 const index=rows.findIndex(row=>row.id===manifest.id&&row.version===manifest.version);
 if(index<0)throw Error('Manifest is not registered');
 return composeManifest(rows[index]!,rows.slice(0,index));
}
