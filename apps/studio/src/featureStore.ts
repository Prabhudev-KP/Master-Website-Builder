import type {CataloguePin} from './cataloguePin.ts';
import type {DesignSelection} from '../../../packages/design/index.ts';
import {catalog} from '../../../packages/catalog/index.ts';
import {resolveFeatures} from '../../../packages/resolver/index.ts';
import {defaultBrand} from './branding.ts';
import {defaultExportOptions,mixSections,newProject,validateOptions,type ExportOptions,type MixSection,type Preset,type WorkspaceProject} from './projects.ts';
import {toPortable} from './portable.ts';
import {pageList} from './pages.ts';
import {walkTrial} from './trial.ts';
export type LocalPreset={id:string;name:string;sections:MixSection[];theme?:DesignSelection;cataloguePin?:CataloguePin;options:Pick<ExportOptions,'basket'|'message'>};
export const presetStorageKey='mwb-local-presets-v1';
export function hasVisibleMenu(project:WorkspaceProject){return pageList(project).some(p=>walkTrial(p.data.content,true).some(n=>n.type==='Menu'));}
export function selectOption(options:ExportOptions,key:'basket'|'message',checked:boolean):ExportOptions{
 return key==='basket'?{...options,basket:checked,message:checked&&options.message}:{...options,message:checked,basket:checked||options.basket};
}
export function effectiveStarterOptions(options:ExportOptions,menu:boolean):ExportOptions{return menu?validateOptions(options):{...defaultExportOptions};}
export function starterProject(preset:Preset,sections:readonly MixSection[],options:ExportOptions){
 const p=newProject(preset,defaultBrand,sections);
 return {...p,exportOptions:effectiveStarterOptions(options,hasVisibleMenu(p))};
}
export function featurePlan(project:WorkspaceProject,options:ExportOptions){
 const effective=effectiveStarterOptions(options,hasVisibleMenu(project));
 const resolution=resolveFeatures(toPortable(project,effective));
 return catalog.map(feature=>({feature,selected:resolution.selected.includes(feature.id),reasons:resolution.reasons[feature.id]??[],required:feature.id==='core'||(resolution.reasons[feature.id]??[]).some(r=>r.startsWith('Block ')||r.startsWith('Required by '))}));
}
export function validateLocalPresets(raw:unknown):LocalPreset[]{
 if(!Array.isArray(raw)||raw.length>50)throw Error('Invalid local preset list (maximum 50)');
 const result=raw.map((v:unknown):LocalPreset=>{
  if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid local preset');
  const p=v as LocalPreset;
  if(typeof p.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||!Array.isArray(p.sections)||p.sections.some(s=>!mixSections.includes(s))||new Set(p.sections).size!==p.sections.length||!p.options||typeof p.options.basket!=='boolean'||typeof p.options.message!=='boolean'||p.options.message&&!p.options.basket||p.options.basket&&!p.sections.includes('menu'))throw Error('Invalid local preset configuration');
  return {id:p.id,name:p.name.trim(),sections:mixSections.filter(s=>p.sections.includes(s)),options:{basket:p.options.basket,message:p.options.message}};
 });
 if(new Set(result.map(p=>p.id)).size!==result.length||new Set(result.map(p=>p.name.toLowerCase())).size!==result.length)throw Error('Duplicate preset ID or name');
 return result;
}
export function readLocalPresets(storage:Pick<Storage,'getItem'>):LocalPreset[]{const raw=storage.getItem(presetStorageKey);return raw===null?[]:validateLocalPresets(JSON.parse(raw));}
export function writeLocalPresets(storage:Pick<Storage,'getItem'|'setItem'>,expected:LocalPreset[],next:LocalPreset[]):LocalPreset[]{
 if(JSON.stringify(readLocalPresets(storage))!==JSON.stringify(expected))throw Error('Presets changed in another tab. Reload before editing.');
 const checked=validateLocalPresets(next);storage.setItem(presetStorageKey,JSON.stringify(checked));return checked;
}
