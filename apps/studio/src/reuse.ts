import {validateBrand,type Brand} from './branding.ts';
import {validateTrial,walkTrial,childSlots,type TrialData} from './trial.ts';
import {pageData,setPageData,pageList} from './pages.ts';
import type {WorkspaceProject} from './projects.ts';
import {stripCustomFonts,ComponentStyleSchema,RichTextSchema} from '../../../packages/design/index.ts';
import {defaultImage,defaultImageEdit,ImageMaskSchema} from '../../../packages/media/index.ts';
type Block=TrialData['content'][number];
export type SectionEntry={id:string;name:string;kind:'section';block:Block;includeText:boolean;revision:number};
export type BrandEntry={id:string;name:string;kind:'brand';brand:Brand;revision:number};
export type ReuseEntry=SectionEntry|BrandEntry;
export type ReuseLibrary={revision:number;entries:ReuseEntry[]};
export type SectionLink={scope:string;blockId:string;entryId:string;revision:number};
export const emptyLibrary:ReuseLibrary={revision:0,entries:[]};
const key=(x:unknown):x is string=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(x);
const validName=(x:unknown):x is string=>typeof x==='string'&&!!x.trim()&&x.length<=80;
const int=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0;
const topTypes=['Group','Header','Hero','Menu','Paragraph','Footer','Feature','Testimonial','FAQ','Image','CTA','Shape','Table','Chart','Drawing'];
// Only known fields are carried over. IDs, destination links and image references are never copied.
export function sectionSnapshot(block:Block,includeText=false,fresh=false):Block{
 const validated=validateTrial({root:{props:{}},content:[block]}).content[0]!;
 if(!topTypes.includes(validated.type))throw new Error('Choose a top-level section.');
 let seq=0;
 function copy(b:Block|{type:string;props:Record<string,unknown>}):Block{
  const p=b.props as Record<string,unknown>, t=(k:string,placeholder:string)=>includeText?p[k]:placeholder;
  const design=p.design?ComponentStyleSchema.parse(p.design):undefined;
  stripCustomFonts(design);
  // A shape sampled from private source media is not a reusable style asset.
  if(design?.placement?.wrap?.contour){const {side,gap}=design.placement.wrap;design.placement={...design.placement,wrap:{mode:'square',side,gap}};}
  const rich=p.rich&&includeText&&(p.rich as {source:string}).source===p.text?RichTextSchema.parse(p.rich):undefined;
  if(rich)for(const range of rich.runs)delete range.style.link;
  const common={id:'section-'+(fresh?crypto.randomUUID():String(++seq)),...(design?{design}:{}),...(p.hidden!==undefined?{hidden:p.hidden}:{})};
  let fields:Record<string,unknown>;
  switch(b.type){
   case 'Group':fields={layout:p.layout,children:(p.children as Block[]).map(copy)};break;
   case 'Header':fields={compact:p.compact,logo:(p.logo as Block[]).map(copy),navigation:(p.navigation as Block[]).map(copy)};break;
   case 'Logo':fields={name:t('name','Your brand')};break;
   case 'NavItem':fields={label:t('label','Page'),target:'none'};break;
   case 'Hero':fields={title:t('title','Section headline'),eyebrow:t('eyebrow','WELCOME'),description:t('description','Introduce your idea here.')};break;
   case 'Menu':fields={title:t('title','Our menu'),columns:p.columns,items:(p.items as Block[]).map(copy)};break;
   case 'Dish':fields={name:t('name','Menu item'),description:t('description','Item description'),price:includeText?p.price:0};break;
   case 'Paragraph':fields={text:t('text','Add your text here.'),...(rich?{rich}:{})};break;
   case 'Footer':fields={text:t('text','Your brand'),...(rich?{rich}:{})};break;
   case 'Feature':fields={title:t('title','Feature title'),description:t('description','Describe this feature.')};break;
   case 'Testimonial':fields={quote:t('quote','Add an approved testimonial.'),author:t('author','Author')};break;
   case 'FAQ':fields={question:t('question','Frequently asked question'),answer:t('answer','Add your answer.')};break;
   case 'CTA':fields={title:t('title','Take the next step'),description:t('description','Add your invitation.'),label:t('label','Learn more'),target:'none'};break;
   case 'Drawing':{const drawing=structuredClone(p.drawing) as import('../../../packages/design/index.ts').DrawingSettings;if(!includeText){drawing.label='Drawing';drawing.strokes=[];}fields={drawing};break;}
   case 'Chart':{const chart=structuredClone(p.chart) as import('../../../packages/design/index.ts').ChartSettings;if(!includeText){chart.title='Chart title';chart.xLabel='Category';chart.yLabel='Value';chart.series.forEach((a,i)=>a.name='Series '+(i+1));chart.rows.forEach((a,i)=>{a.label='Category '+(i+1);a.x=i+1;a.values=a.values.map(()=>null);});}fields={chart};break;}
   case 'Table':{const table=structuredClone(p.table) as import('../../../packages/design/index.ts').TableSettings;if(!includeText){table.caption='';for(const a of table.cells)a.text='';}fields={table};break;}
   case 'Shape':{const a=structuredClone(p.shape) as import('../../../packages/design/index.ts').ShapeSettings;delete a.startAttachment;delete a.endAttachment;fields={shape:{...a,label:includeText?a.label:'',decorative:includeText?a.decorative:true}};break;}
   case 'Image':{const mask=(p.imageEdit as import('../../../packages/media/index.ts').ImageEdit|undefined)?.mask;fields={...defaultImage,assetId:'',alt:'',caption:'',decorative:p.decorative,fit:p.fit,ratio:p.ratio,...(mask?{imageEdit:{...defaultImageEdit,mask:ImageMaskSchema.parse(mask)}}:{})};break;}
   default:throw new Error('Unsupported reusable component');
  }
  return {type:b.type,props:{...common,...fields}} as Block;
 }
 return validateTrial({root:{props:{}},content:[copy(validated)]}).content[0]!;
}
export function brandSnapshot(brand:Brand,includeLogo=false):Brand{
 const b=validateBrand(brand);
 return validateBrand({name:'Reusable style',tagline:'',logo:includeLogo?b.logo:'',logoSize:b.logoSize,palette:{accent:b.palette.accent,secondary:b.palette.secondary,background:b.palette.background,foreground:b.palette.foreground},font:b.font,mode:b.mode,design:b.design,layout:b.layout,lighting:b.lighting,motion:b.motion});
}
export function applyBrandKit(project:WorkspaceProject,entry:BrandEntry):WorkspaceProject{
 // Design history and source brand identity are not copied; existing logo remains unless approved kit has one.
 return {...project,brand:validateBrand({...entry.brand,name:project.brand.name,tagline:project.brand.tagline,logo:entry.brand.logo||project.brand.logo,designStudio:undefined})};
}
export function validateLibrary(input:unknown):ReuseLibrary{
 if(!input||typeof input!=='object')throw new Error('Invalid reusable library');
 const v=input as ReuseLibrary;
 if(!int(v.revision)||!Array.isArray(v.entries)||v.entries.length>60)throw new Error('Invalid reusable library');
 const entries=v.entries.map((e):ReuseEntry=>{
  if(!e||!key(e.id)||!validName(e.name)||!int(e.revision)||e.revision<1)throw new Error('Invalid library entry');
  if(e.kind==='section'&&typeof e.includeText==='boolean')return {id:e.id,name:e.name,kind:e.kind,revision:e.revision,includeText:e.includeText,block:sectionSnapshot(e.block,e.includeText)};
  if(e.kind==='brand'){const b=validateBrand(e.brand);return {id:e.id,name:e.name,kind:e.kind,revision:e.revision,brand:brandSnapshot(b,!!b.logo)};}
  throw new Error('Invalid library item');
 });
 if(new Set(entries.map(e=>e.id)).size!==entries.length||JSON.stringify(entries).length>6_000_000)throw new Error('Duplicate entry or library size limit exceeded');
 return {revision:v.revision,entries};
}
export function changeLibrary(library:ReuseLibrary,entry:ReuseEntry|undefined,removeId?:string):ReuseLibrary{
 return validateLibrary({revision:library.revision+1,entries:[...(entry?[entry]:[]),...library.entries.filter(e=>e.id!==(entry?.id??removeId))]});
}
export function libraryBackup(library:ReuseLibrary){return {format:'mwb-reuse-library',version:1,library:validateLibrary(library)};}
export function parseLibraryBackup(input:unknown):ReuseLibrary{
 const b=input as ReturnType<typeof libraryBackup>;
 if(!b||b.format!=='mwb-reuse-library'||b.version!==1)throw new Error('Unsupported reusable library backup');
 return validateLibrary(b.library);
}
export function validateLinks(input:unknown,p:WorkspaceProject):SectionLink[]{
 if(input===undefined)return [];
 if(!Array.isArray(input)||input.length>5000)throw new Error('Invalid section links');
 const links:SectionLink[]=[],seen=new Set<string>();
 for(const l of input){
  if(!l||!key(l.scope)||!key(l.blockId)||!key(l.entryId)||!int(l.revision)||l.revision<1)throw new Error('Invalid section link');
  const scopeExists=l.scope==='layout'||pageList(p).some(x=>x.id===l.scope);
  if(!scopeExists||!walkTrial(pageData(p,l.scope).content).some(b=>b.props.id===l.blockId))continue;
  const k=l.scope+':'+l.blockId;if(seen.has(k))throw new Error('Duplicate section link');seen.add(k);
  links.push({scope:l.scope,blockId:l.blockId,entryId:l.entryId,revision:l.revision});
 }
 return links;
}
export function insertSection(p:WorkspaceProject,scope:string,e:SectionEntry):WorkspaceProject{
 if(scope==='layout'||!pageList(p).some(x=>x.id===scope))throw new Error('Choose a regular page first.');
 const data=pageData(p,scope),block=sectionSnapshot(e.block,e.includeText,true);
 return {...setPageData(p,scope,validateTrial({...data,content:[...data.content,block]})),sectionLinks:[...(p.sectionLinks??[]),{scope,blockId:block.props.id,entryId:e.id,revision:e.revision}]};
}
export function refreshSection(p:WorkspaceProject,link:SectionLink,e:SectionEntry):WorkspaceProject{
 if(link.entryId!==e.id||link.scope==='layout')throw new Error('Section link does not match library entry');
 const data=validateTrial(pageData(p,link.scope)),old=walkTrial(data.content).find(b=>b.props.id===link.blockId);
 if(!old||old.type!==e.block.type)throw new Error('Section is missing or incompatible.');
 const block=sectionSnapshot(e.block,e.includeText,true);block.props.id=link.blockId;
 function replace(items:TrialData['content']){for(let i=0;i<items.length;i++){const b=items[i]!;if(b.props.id===link.blockId){items[i]=block;return true;}if(childSlots(b).some(s=>replace(s.items)))return true;}return false;}replace(data.content);
 return {...setPageData(p,link.scope,validateTrial(data)),sectionLinks:(p.sectionLinks??[]).map(l=>l.scope===link.scope&&l.blockId===link.blockId?{...l,revision:e.revision}:l)};
}
export function detachSection(p:WorkspaceProject,link:SectionLink):WorkspaceProject{
 return {...p,sectionLinks:(p.sectionLinks??[]).filter(l=>l.scope!==link.scope||l.blockId!==link.blockId)};
}
