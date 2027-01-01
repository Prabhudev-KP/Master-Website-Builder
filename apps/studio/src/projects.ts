import {CataloguePinSchema,type CataloguePin} from './cataloguePin.ts';
import {PageLocaleSchema,type PageLocale} from '../../../packages/schema/seo.ts';
import {ParagraphStylesSchema,type NamedParagraphStyle,FontLibrarySchema,fontReferences,type FontAsset,pageSurfaceAssetIds} from '../../../packages/design/index.ts';
import {validateLinks,type SectionLink} from './reuse.ts';
import {MediaSchema,type MediaAsset} from '../../../packages/media/index.ts';
import {defaultBrand,validateBrand} from './branding.ts';
import type {Brand} from './branding.ts';
import {sample,validateTrial,walkTrial,childSlots} from './trial.ts';
import type {TrialData} from './trial.ts';
import {validateSite,siteOf,pageList,addStaticPost} from './pages.ts';
import type {SitePages} from './pages.ts';
export const presetIds=['cafe','portfolio','landing','blank','blog','mix'] as const;
export type Preset=typeof presetIds[number];
export const mixSections=['header','hero','intro','menu','feature','faq','cta','footer','blog'] as const;
export type MixSection=typeof mixSections[number];
export const mixLabels:Record<MixSection,string>={header:'Header & navigation',hero:'Hero',intro:'Introduction',menu:'Menu & prices',feature:'Feature / project',faq:'FAQ',cta:'Call to action',footer:'Footer',blog:'Static blog & article'};
export function starterChoices(preset:Preset):MixSection[]{return preset==='mix'?['header','hero','intro','feature','footer']:preset==='cafe'?['intro','footer']:preset==='portfolio'?['feature','footer']:preset==='landing'?['feature','faq','cta','footer']:[];}
export type ExportOptions={basket:boolean;message:boolean;destination:string};
export const defaultExportOptions:ExportOptions={basket:false,message:false,destination:''};
export type WorkspaceProject={id:string;preset:Preset;brand:Brand;data:TrialData;updated:number;locale?:PageLocale;exportOptions?:ExportOptions;site?:SitePages;media?:MediaAsset[];fonts?:FontAsset[];paragraphStyles?:NamedParagraphStyle[];sectionLinks?:SectionLink[];projectName?:string;archived?:boolean;cataloguePin?:CataloguePin};
export const projectKey='mwb-workspace-v2';
export function starter(preset:Preset,brand:Brand,sections?:readonly MixSection[]):TrialData{
  if(sections&&(!Array.isArray(sections)||sections.some(s=>!mixSections.includes(s))||new Set(sections).size!==sections.length))throw Error("Invalid starter sections");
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
  if(preset==='blog'){
    if(header.type==='Header')header.props.navigation=[{type:'NavItem',props:{id:'nav-home',label:'Home',target:'page:home'}}];
    if(hero.type==='Hero'){hero.props.title=brand.tagline||brand.name+' Journal';hero.props.description='Articles, ideas and updates.';}
    data.content=[header,hero,{type:'Footer',props:{id:'footer',text:brand.name}}];
  }
  const chosen=sections??(preset==='mix'?starterChoices('mix'):[]);
  if(preset==='mix'){
    if(header.type==='Header')header.props.navigation=[{type:'NavItem',props:{id:'nav-home',label:'Home',target:'page:home'}},...(chosen.includes('menu')?[{type:'NavItem' as const,props:{id:'nav-menu',label:'Menu',target:'menu' as const}}]:[])];
    data.content=[];
    if(chosen.includes('header'))data.content.push(header);
    if(chosen.includes('hero'))data.content.push(hero);
  }
  if((preset==='mix'||preset==='cafe')&&chosen.includes('intro'))data.content.push({type:'Paragraph',props:{id:'intro',text:'Introduce your story, service or business.'}});
  if(preset==='mix'&&chosen.includes('menu'))data.content.push(structuredClone(sample.content[2]!));
  if(chosen.includes('feature')&&preset!=='blog'&&preset!=='blank')data.content.push({type:'Feature',props:{id:'starter-feature',title:preset==='portfolio'?'Featured project':'What we offer',description:'Replace this sample with your own details.'}});
  if(chosen.includes('faq')&&preset!=='blog'&&preset!=='blank')data.content.push({type:'FAQ',props:{id:'starter-faq',question:'Frequently asked question',answer:'Add your answer here.'}});
  if(chosen.includes('cta')&&preset!=='blog'&&preset!=='blank')data.content.push({type:'CTA',props:{id:'starter-cta',title:'Learn more',description:'Invite visitors to take the next step.',label:'Back to top',target:'home'}});
  if(chosen.includes('footer')&&preset!=='blog'&&preset!=='blank')data.content.push({type:'Footer',props:{id:'footer',text:brand.name}});
  return validateTrial(data);
}
export function newProject(preset:Preset,brand:Brand,sections?:readonly MixSection[]):WorkspaceProject{
  let project:WorkspaceProject={id:crypto.randomUUID(),preset,brand:validateBrand(brand),data:starter(preset,brand,sections),updated:Date.now()};
  if(preset==='blog'||preset==='mix'&&sections?.includes('blog')){
    const site=siteOf(project),layout=site.layout;
    layout.content=project.data.content.filter(b=>b.type==='Header'||b.type==='Footer');
    project={...project,data:{...project.data,content:project.data.content.filter(b=>b.type!=='Header'&&b.type!=='Footer')},site};
    project=addStaticPost(project,'Welcome to our journal','/blog/welcome','Introduce your first article here.','post-welcome').project;
  }
  return validateProject(project);
}
export function validateOptions(o:unknown):ExportOptions{if(!o)return {...defaultExportOptions};const v=o as ExportOptions;if(typeof v.basket!=='boolean'||typeof v.message!=='boolean'||typeof v.destination!=='string'||v.destination.length>15||!/^[0-9]*$/.test(v.destination)||v.message&&!v.basket)throw new Error('Invalid export preferences');return {...v};}
export function validateProject(input:unknown):WorkspaceProject{
  if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Invalid project');
  const p=input as WorkspaceProject;
  if(!presetIds.includes(p.preset)||typeof p.id!=='string'||!p.id||p.id.length>120||!Number.isSafeInteger(p.updated)||p.updated<0)throw new Error('Invalid project metadata');
  if(p.projectName!==undefined&&(typeof p.projectName!=='string'||!p.projectName.trim()||p.projectName.length>100))throw new Error('Invalid project name');
  if(p.archived!==undefined&&typeof p.archived!=='boolean')throw new Error('Invalid archive status');
  const data=validateTrial(p.data);const result:WorkspaceProject={id:p.id,preset:p.preset,brand:validateBrand(p.brand),data,updated:p.updated,...(p.locale!==undefined?{locale:PageLocaleSchema.parse(p.locale)}:{}),...(p.projectName!==undefined?{projectName:p.projectName.trim()}:{}),...(p.archived!==undefined?{archived:p.archived}:{}),...(p.cataloguePin!==undefined?{cataloguePin:CataloguePinSchema.parse(p.cataloguePin)}:{}),exportOptions:validateOptions(p.exportOptions),...(p.site!==undefined?{site:validateSite(p.site,data)}:{}),...(p.media!==undefined?{media:MediaSchema.parse(p.media)}:{}),...(p.fonts!==undefined?{fonts:FontLibrarySchema.parse(p.fonts)}:{}),...(p.paragraphStyles!==undefined?{paragraphStyles:ParagraphStylesSchema.parse(p.paragraphStyles)}:{})};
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
