import {ParagraphStylesSchema,type NamedParagraphStyle,FontLibrarySchema,fontReferences,type FontAsset,pageSurfaceAssetIds} from '../../../packages/design/index.ts';
import {validateLinks,type SectionLink} from './reuse.ts';
import {MediaSchema,type MediaAsset} from '../../../packages/media/index.ts';
import {defaultBrand,validateBrand} from './branding.ts';
import type {Brand} from './branding.ts';
import {sample,validateTrial,walkTrial,childSlots} from './trial.ts';
import type {TrialData} from './trial.ts';
import {validateSite,siteOf,pageList} from './pages.ts';
import type {SitePages} from './pages.ts';
export type Preset='cafe'|'portfolio'|'landing'|'blank';
export type ExportOptions={basket:boolean;message:boolean;destination:string};
export const defaultExportOptions:ExportOptions={basket:false,message:false,destination:''};
export type WorkspaceProject={id:string;preset:Preset;brand:Brand;data:TrialData;updated:number;exportOptions?:ExportOptions;site?:SitePages;media?:MediaAsset[];fonts?:FontAsset[];paragraphStyles?:NamedParagraphStyle[];sectionLinks?:SectionLink[];projectName?:string;archived?:boolean};
export const projectKey='mwb-workspace-v2';
export function starter(preset:Preset,brand:Brand):TrialData{
  const data=structuredClone(sample);
  data.root={props:{title:brand.name}};
  const header=data.content[0]!;
  if(header.type==='Header'){
    header.props.logo=[{type:'Logo',props:{id:'logo',name:brand.name}}];
    header.props.navigation=[{type:'NavItem',props:{id:'nav-home',label:'Home',target:'home'}},{type:'NavItem',props:{id:'nav-content',label:preset==='cafe'?'Menu':'About',target:preset==='cafe'?'menu':'about'}}];
  }
  const hero=data.content[1]!;
  if(hero.type==='Hero'){hero.props.eyebrow=brand.name;hero.props.title=brand.tagline||'Welcome to '+brand.name;hero.props.description=preset==='cafe'?'Discover our menu and visit us.':preset==='portfolio'?'Explore my work, ideas and experience.':'Discover what we do.';}
  if(preset==='blank')data.content=[];
  else if(preset!=='cafe')data.content=[header,hero,{type:'Paragraph',props:{id:'intro',text:preset==='portfolio'?'Add your featured projects and experience here.':'Tell visitors about your product or service here.'}}];
  return validateTrial(data);
}
export function newProject(preset:Preset,brand:Brand):WorkspaceProject{
  return {id:crypto.randomUUID(),preset,brand:validateBrand(brand),data:starter(preset,brand),updated:Date.now()};
}
export function validateOptions(o:unknown):ExportOptions{if(!o)return {...defaultExportOptions};const v=o as ExportOptions;if(typeof v.basket!=='boolean'||typeof v.message!=='boolean'||typeof v.destination!=='string'||v.destination.length>15||!/^[0-9]*$/.test(v.destination)||v.message&&!v.basket)throw new Error('Invalid export preferences');return {...v};}
export function validateProject(input:unknown):WorkspaceProject{
  if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Invalid project');
  const p=input as WorkspaceProject;
  if(!['cafe','portfolio','landing','blank'].includes(p.preset)||typeof p.id!=='string'||!p.id||p.id.length>120||!Number.isSafeInteger(p.updated)||p.updated<0)throw new Error('Invalid project metadata');
  if(p.projectName!==undefined&&(typeof p.projectName!=='string'||!p.projectName.trim()||p.projectName.length>100))throw new Error('Invalid project name');
  if(p.archived!==undefined&&typeof p.archived!=='boolean')throw new Error('Invalid archive status');
  const data=validateTrial(p.data);const result:WorkspaceProject={id:p.id,preset:p.preset,brand:validateBrand(p.brand),data,updated:p.updated,...(p.projectName!==undefined?{projectName:p.projectName.trim()}:{}),...(p.archived!==undefined?{archived:p.archived}:{}),exportOptions:validateOptions(p.exportOptions),...(p.site!==undefined?{site:validateSite(p.site,data)}:{}),...(p.media!==undefined?{media:MediaSchema.parse(p.media)}:{}),...(p.fonts!==undefined?{fonts:FontLibrarySchema.parse(p.fonts)}:{}),...(p.paragraphStyles!==undefined?{paragraphStyles:ParagraphStylesSchema.parse(p.paragraphStyles)}:{})};
  const ids=new Set((result.media??[]).map(a=>a.id));for(const d of [...pageList(result).map(p=>p.data),siteOf(result).layout])for(const b of walkTrial(d.content))if(b.type==='Image'&&b.props.assetId&&!ids.has(b.props.assetId))throw new Error('Image references missing media');for(const page of pageList(result))for(const id of pageSurfaceAssetIds(page.surface))if(!ids.has(id))throw new Error('Page background references missing media');const fontIds=new Set((result.fonts??[]).map(a=>a.id));for(const d of [...pageList(result).map(p=>p.data),siteOf(result).layout])for(const b of walkTrial(d.content))for(const id of fontReferences(b.props.design))if(!fontIds.has(id))throw Error("Text references missing custom font");if(p.sectionLinks!==undefined)result.sectionLinks=validateLinks(p.sectionLinks,result);return result;
}
export function validateProjects(input:unknown):WorkspaceProject[]{
  if(!Array.isArray(input)||input.length>500)throw new Error('Invalid project list (maximum 500 projects)');
  const projects=input.map(validateProject);
  if(new Set(projects.map(p=>p.id)).size!==projects.length)throw new Error('Duplicate project ID');
  return projects;
}
export function loadProjects():WorkspaceProject[]{
  const raw=localStorage.getItem(projectKey);
  if(raw!==null)return validateProjects(JSON.parse(raw));
  const legacy=localStorage.getItem('mwb-editor-lab-v1');
  if(legacy!==null)return [validateProject({id:'legacy-cafe',preset:'cafe',brand:defaultBrand,data:JSON.parse(legacy),updated:Date.now()})];
  return [];
}
export function moveChoices(input:TrialData):{id:string;label:string}[]{
  const result:{id:string;label:string}[]=[];
  function walk(items:TrialData['content'],prefix=''){
    for(const item of items){const p=item.props;result.push({id:p.id,label:prefix+item.type+' · '+('name'in p?p.name:'label'in p?p.label:'title'in p?p.title:p.id)});
      for(const slot of childSlots(item))walk(slot.items,prefix+item.type+' / ');
    }
  }walk(input.content);return result;
}
export function moveSibling(input:TrialData,id:string,direction:-1|1):TrialData{
  const copy=validateTrial(input);
  function walk(items:TrialData['content']):boolean{
    const idx=items.findIndex(i=>i.props.id===id);if(idx>=0){const target=idx+direction;if(target>=0&&target<items.length)[items[idx],items[target]]=[items[target]!,items[idx]!];return true;}
    for(const i of items){
      if(childSlots(i).some(slot=>walk(slot.items)))return true;
    }return false;
  }walk(copy.content);return validateTrial(copy);
}
