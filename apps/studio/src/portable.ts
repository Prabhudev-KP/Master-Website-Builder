import {parseProject} from '../../../packages/schema/index.ts';
import type {Project,Block} from '../../../packages/schema/index.ts';
import {renderStatic} from '../../../packages/export-static/render.ts';
import {validateBrand} from './branding.ts';
import {validateTrial} from './trial.ts';
import type {TrialData} from './trial.ts';
import {validateOptions} from './projects.ts';
import type {WorkspaceProject,ExportOptions,Preset} from './projects.ts';
import {zipSync,strToU8} from 'fflate';

const presets:Record<Preset,string>={cafe:'food.cafe',portfolio:'personal.portfolio',landing:'marketing.landing',blank:'custom.blank'};
const stable=(raw:string)=>{
  if(/^[a-z][a-z0-9_-]{0,63}$/.test(raw))return raw;
  let h=2166136261;for(const c of raw)h=Math.imul(h^c.charCodeAt(0),16777619);
  return 'n-'+raw.toLowerCase().replace(/[^a-z0-9_-]/g,'-').slice(0,48)+'-'+(h>>>0).toString(16);
};
const targetFor=(label:string)=>label.toLowerCase()==='home'?'home':label.toLowerCase()==='menu'?'menu':label.toLowerCase()==='about'?'about':'none';
export function toPortable(workspace:WorkspaceProject,options:ExportOptions=validateOptions(workspace.exportOptions)):Project{
  const brand=validateBrand(workspace.brand),data=validateTrial(workspace.data),opts=validateOptions(options);
  const nodes:Project['nodes']={},collections:Project['collections']={};const mapped=new Set<string>();
  function key(raw:string){const id=stable(raw);if(mapped.has(id))throw new Error('Component ID collision: '+raw);mapped.add(id);return id;}
  function convert(item:TrialData['content'][number]):string{
    const id=key(item.props.id);
    let node:Block;
    switch(item.type){
      case 'Header':node={type:'header',logo:(item.props.logo as TrialData['content']).map(convert),navigation:(item.props.navigation as TrialData['content']).map(convert),compact:item.props.compact==='yes'};break;
      case 'Logo':node={type:'logo',name:item.props.name};break;
      case 'NavItem':node={type:'navItem',label:item.props.label,target:item.props.target??targetFor(item.props.label)};break;
      case 'Hero':node={type:'hero',eyebrow:item.props.eyebrow,title:item.props.title,description:item.props.description};break;
      case 'Paragraph':node={type:'paragraph',text:item.props.text};break;
      case 'Dish':node={type:'dish',name:item.props.name,description:item.props.description,priceMinor:Math.round(item.props.price*100)};break;
      case 'Menu':{
        const source=id;
        collections[source]={type:'menu',items:(item.props.items as TrialData['content']).map(i=>{if(i.type!=='Dish')throw new Error('Menu contains unsupported block');return {id:key(i.props.id),name:i.props.name,description:i.props.description,priceMinor:Math.round(i.props.price*100)};})};
        node={type:'menuList',source,title:item.props.title,columns:item.props.columns};break;
      }
    }
    nodes[id]=node;return id;
  }
  const root=data.content.map(convert);
  const requested=opts.message?['order.message']:opts.basket?['basket']:[];
  return parseProject({schemaVersion:1,projectId:stable(workspace.id),revision:Math.max(0,Math.round(workspace.updated)),preset:presets[workspace.preset],catalogVersion:'1',title:brand.name,locale:'en-IN',currency:'INR',target:{delivery:'static',navigation:'mpa',pwa:false},requested,excluded:[],providers:{},theme:{...brand.palette,font:brand.font},branding:{name:brand.name,tagline:brand.tagline,logo:brand.logo,logoSize:brand.logoSize,mode:brand.mode},pages:[{id:'home',path:'/',title:brand.name,root}],nodes,collections,...(opts.message?{order:{destination:opts.destination||undefined}}:{})});
}
export function fromPortable(input:unknown):WorkspaceProject{
  const p=parseProject(input);
  if(!p.branding||p.pages.length!==1||p.pages[0]?.path!=='/'||p.target.delivery!=='static'||p.target.navigation!=='mpa'||p.target.pwa||p.currency!=='INR'||p.locale!=='en-IN'||p.excluded.length||Object.keys(p.providers).length||p.requested.some(f=>!['basket','order.message'].includes(f)))throw new Error('This project uses features outside the current visual workspace.');
  const preset=(Object.entries(presets).find(([,v])=>v===p.preset)?.[0]) as Preset|undefined;if(!preset)throw new Error('Unsupported visual starter');
  const brand=validateBrand({...p.branding,palette:{accent:p.theme.accent,secondary:p.theme.secondary??p.theme.accent,background:p.theme.background,foreground:p.theme.foreground},font:p.theme.font??'modern'});
  function convert(id:string):TrialData['content'][number]{
    const b=p.nodes[id]!;
    switch(b.type){
      case 'header':return {type:'Header',props:{id,logo:b.logo.map(convert),navigation:b.navigation.map(convert),compact:b.compact?'yes':'no'}};
      case 'logo':return {type:'Logo',props:{id,name:b.name}};
      case 'navItem':return {type:'NavItem',props:{id,label:b.label,target:b.target}};
      case 'hero':return {type:'Hero',props:{id,eyebrow:b.eyebrow,title:b.title,description:b.description}};
      case 'paragraph':return {type:'Paragraph',props:{id,text:b.text}};
      case 'dish':return {type:'Dish',props:{id,name:b.name,description:b.description,price:b.priceMinor/100}};
      case 'menuList':{const c=p.collections[b.source];if(c?.type!=='menu')throw new Error('Invalid menu collection');return {type:'Menu',props:{id,title:b.title??'Menu',columns:b.columns??'2',items:c.items.map(i=>({type:'Dish',props:{id:i.id,name:i.name,description:i.description,price:i.priceMinor/100}}))}};}
      default:throw new Error('Unsupported block: '+b.type);
    }
  }
  return {id:crypto.randomUUID(),preset,brand,data:validateTrial({root:{props:{title:p.title}},content:p.pages[0]!.root.map(convert)}),updated:Date.now(),exportOptions:{basket:p.requested.includes('basket')||p.requested.includes('order.message'),message:p.requested.includes('order.message'),destination:p.order?.destination??''}};
}
export async function buildWebsite(p:Project){
  const rendered=renderStatic(p);
  const files:Record<string,Uint8Array>={};
  for(const [path,content] of rendered.files)files[path]=strToU8(content);
  for(const [path,content] of rendered.binaryFiles)files[path]=content;
  const inventory=await Promise.all(Object.entries(files).sort(([a],[b])=>a.localeCompare(b)).map(async([path,content])=>({path,bytes:content.byteLength,sha256:[...new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(content)))].map(n=>n.toString(16).padStart(2,'0')).join('')})));
  return {zip:zipSync(files,{level:6,mtime:new Date('2026-01-01T00:00:00Z')}),manifest:{schemaVersion:rendered.schemaVersion,catalogVersion:rendered.catalogVersion,features:rendered.features,files:inventory}};
}
export function previewHTML(p:Project){
  const r=renderStatic(p);
  let html=r.files.get('index.html')!;
  html=html.replace(/<link rel="stylesheet" href="\.\/([^"]+)">/g,(_,name:string)=>'<style>'+r.files.get(name)+'</style>');
  html=html.replace(/<script defer src="\.\/([^"]+)"><\/script>/g,(_,name:string)=>'<script>'+r.files.get(name)+'</script>');
  html=html.replaceAll('src="./assets/logo.png"','src="'+(p.branding?.logo??'')+'"');
  const csp='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'">';
  // Preview cannot initiate outbound navigation; real generated source keeps the optional enquiry link.
  return html.replace('<head>','<head>'+csp).replace('</body>',"<script>document.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.getAttribute('href')?.startsWith('https:'))e.preventDefault()})</script></body>");
}
