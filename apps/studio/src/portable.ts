import {fontPath} from '../../../packages/design/index.ts';
import {auditBuild} from '../../../packages/quality/index.ts';
import {assetPath,variantPath} from '../../../packages/media/index.ts';
import {parseProject} from '../../../packages/schema/index.ts';
import type {Project,Block} from '../../../packages/schema/index.ts';
import {renderStatic} from '../../../packages/export-static/render.ts';
import {validateBrand} from './branding.ts';
import {validateTrial,walkTrial} from './trial.ts';
import type {TrialData,TrialProps} from './trial.ts';
import {pageList,siteOf,validateSite} from './pages.ts';
import {validateOptions,validateProject} from './projects.ts';
import type {WorkspaceProject,ExportOptions,Preset} from './projects.ts';
import {zipSync,strToU8} from 'fflate';

const presets:Record<Preset,string>={cafe:'food.cafe',portfolio:'personal.portfolio',landing:'marketing.landing',blank:'custom.blank',blog:'content.blog',mix:'custom.mix'};
const stable=(raw:string)=>{
  if(/^[a-z][a-z0-9_-]{0,63}$/.test(raw))return raw;
  let h=2166136261;for(const c of raw)h=Math.imul(h^c.charCodeAt(0),16777619);
  return 'n-'+raw.toLowerCase().replace(/[^a-z0-9_-]/g,'-').slice(0,48)+'-'+(h>>>0).toString(16);
};
const targetFor=(label:string)=>label.toLowerCase()==='home'?'home':label.toLowerCase()==='menu'?'menu':label.toLowerCase()==='about'?'about':'none';
export function toPortable(workspace:WorkspaceProject,options:ExportOptions=validateOptions(workspace.exportOptions)):Project{
  workspace=validateProject(workspace);const brand=validateBrand(workspace.brand),opts=validateOptions(options);
  const nodes:Project['nodes']={},collections:Project['collections']={};const mapped=new Set<string>();
  let scope='home';
  function key(raw:string){const id=stable(scope==='home'||raw.startsWith('n-'+scope+'-')?raw:scope+':'+raw);if(mapped.has(id))throw new Error('Component ID collision: '+raw);mapped.add(id);return id;}
  function convert(item:TrialData['content'][number]):string{
    const id=key(item.props.id);
    let node:Block;
    switch(item.type){
      case 'Group':node={type:'section',children:item.props.children.map(convert),layout:item.props.layout};break;
      case 'Header':node={type:'header',logo:(item.props.logo as TrialData['content']).map(convert),navigation:(item.props.navigation as TrialData['content']).map(convert),compact:item.props.compact==='yes'};break;
      case 'Logo':node={type:'logo',name:item.props.name};break;
      case 'NavItem':node={type:'navItem',label:item.props.label,target:item.props.target??targetFor(item.props.label)};break;
      case 'Hero':node={type:'hero',eyebrow:item.props.eyebrow,title:item.props.title,description:item.props.description};break;
      case 'Footer':node={type:'footer',text:item.props.text,...(item.props.rich?.source===item.props.text?{rich:item.props.rich}:{})};break;
      case 'Paragraph':node={type:'paragraph',text:item.props.text,...(item.props.rich?.source===item.props.text?{rich:item.props.rich}:{})};break;
      case 'Dish':node={type:'dish',name:item.props.name,description:item.props.description,priceMinor:Math.round(item.props.price*100)};break;
      case 'Drawing':node={type:'drawing',drawing:item.props.drawing};break;
      case 'Chart':node={type:'chart',chart:item.props.chart};break;
      case 'Table':node={type:'table',table:item.props.table};break;
      case 'Shape':{const shape={...item.props.shape};for(const k of ['startAttachment','endAttachment'] as const){const a=shape[k];if(a)shape[k]={...a,target:stable(scope==='home'||a.target.startsWith('n-'+scope+'-')?a.target:scope+':'+a.target)};}node={type:'shape',shape};break;}
      case 'Image':{const {assetId,alt,decorative,fit,ratio,caption,imageEdit}=item.props;node={type:'image',assetId,alt,decorative,fit,ratio,caption,...(imageEdit?{imageEdit}:{})};break;}
      case 'Feature':node={type:'feature',title:item.props.title,description:item.props.description};break;
      case 'Testimonial':node={type:'testimonial',quote:item.props.quote,author:item.props.author};break;
      case 'FAQ':node={type:'faq',question:item.props.question,answer:item.props.answer};break;
      case 'CTA':node={type:'cta',title:item.props.title,description:item.props.description,label:item.props.label,target:item.props.target};break;
      case 'Menu':{
        const source=id;
        collections[source]={type:'menu',items:(item.props.items as TrialData['content']).map(i=>{if(i.type!=='Dish')throw new Error('Menu contains unsupported block');return {id:key(i.props.id),...(i.props.design?{design:i.props.design}:{}),...(i.props.hidden!==undefined?{hidden:i.props.hidden}:{}),...(i.props.locked!==undefined?{locked:i.props.locked}:{}),name:i.props.name,description:i.props.description,priceMinor:Math.round(i.props.price*100)};})};
        node={type:'menuList',source,title:item.props.title,columns:item.props.columns};break;
      }
    }
    nodes[id]={...node,...(item.props.design?{design:item.props.design}:{}),...(item.props.hidden!==undefined?{hidden:item.props.hidden}:{}),...(item.props.locked!==undefined?{locked:item.props.locked}:{})};return id;
  }
  const pages=pageList(workspace).map(page=>{scope=page.id;return {id:page.id,path:page.path,title:page.title,...(page.description?{description:page.description}:{}),...(page.locale?{locale:page.locale}:{}),...(page.surface?{surface:page.surface}:{}),root:page.data.content.map(convert)};});
  scope='layout';const shared:NonNullable<Project['shared']>={};
  for(const item of siteOf(workspace).layout.content){const id=convert(item);if(item.type==='Header')shared.header=id;else if(item.type==='Footer')shared.footer=id;}

  const visibleMenu=pageList(workspace).some(p=>walkTrial(p.data.content,true).some(b=>b.type==='Menu'));
  const menuHidden=!visibleMenu&&pageList(workspace).some(p=>walkTrial(p.data.content).some(b=>b.type==='Menu'));
  const requested=menuHidden?[]:opts.message?['order.message']:opts.basket?['basket']:[];
  return parseProject({schemaVersion:1,projectId:stable(workspace.id),revision:Math.max(0,Math.round(workspace.updated)),preset:presets[workspace.preset],catalogVersion:'1',title:brand.name,locale:workspace.locale??'en-IN',...(siteOf(workspace).origin?{siteOrigin:siteOf(workspace).origin}:{}),currency:'INR',target:{delivery:'static',navigation:'mpa',pwa:false},requested,excluded:[],providers:{},theme:{...brand.palette,font:brand.font,...(brand.motion?{motion:brand.motion}:{}),...(brand.layout?{layout:brand.layout}:{}),...(brand.lighting?{lighting:brand.lighting}:{}),...(brand.design?{design:brand.design}:{})},branding:{name:brand.name,tagline:brand.tagline,logo:brand.logo,logoSize:brand.logoSize,mode:brand.mode,...(brand.designStudio?{designStudio:brand.designStudio}:{})},...(workspace.media?{media:workspace.media}:{}),...(workspace.fonts?{fonts:workspace.fonts}:{}),...(workspace.paragraphStyles?{paragraphStyles:workspace.paragraphStyles}:{}),pages,...(Object.keys(shared).length?{shared}:{}),nodes,collections,...(!menuHidden&&opts.message?{order:{destination:opts.destination||undefined}}:{})});
}
export function fromPortable(input:unknown):WorkspaceProject{
  const p=parseProject(input);
  if(!p.branding||p.pages.length>50||p.target.delivery!=='static'||p.target.navigation!=='mpa'||p.target.pwa||p.currency!=='INR'||p.excluded.length||Object.keys(p.providers).length||p.requested.some(f=>!['basket','order.message'].includes(f)))throw new Error('This project uses features outside the current visual workspace.');
  const preset=(Object.entries(presets).find(([,v])=>v===p.preset)?.[0]) as Preset|undefined;if(!preset)throw new Error('Unsupported visual starter');
  const brand=validateBrand({...p.branding,palette:{accent:p.theme.accent,secondary:p.theme.secondary??p.theme.accent,background:p.theme.background,foreground:p.theme.foreground},font:p.theme.font??'modern',...(p.theme.motion?{motion:p.theme.motion}:{}),...(p.theme.layout?{layout:p.theme.layout}:{}),...(p.theme.lighting?{lighting:p.theme.lighting}:{}),...(p.theme.design?{design:p.theme.design}:{})});
  function convert(id:string):TrialData['content'][number]{
    const b=p.nodes[id]!;const styled={...(b.design?{design:b.design}:{}),...(b.hidden!==undefined?{hidden:b.hidden}:{}),...(b.locked!==undefined?{locked:b.locked}:{})};
    switch(b.type){
      case 'section':{if(!b.layout)throw new Error('Unsupported legacy section in visual workspace');return {type:'Group',props:{id,...styled,children:b.children.map(convert),layout:b.layout}};}
      case 'header':return {type:'Header',props:{id,...styled,logo:b.logo.map(convert),navigation:b.navigation.map(convert),compact:b.compact?'yes':'no'}};
      case 'logo':return {type:'Logo',props:{id,...styled,name:b.name}};
      case 'navItem':return {type:'NavItem',props:{id,...styled,label:b.label,target:b.target as TrialProps['NavItem']['target']}};
      case 'hero':return {type:'Hero',props:{id,...styled,eyebrow:b.eyebrow,title:b.title,description:b.description}};
      case 'footer':return {type:'Footer',props:{id,...styled,text:b.text,...(b.rich?.source===b.text?{rich:b.rich}:{})}};
      case 'paragraph':return {type:'Paragraph',props:{id,...styled,text:b.text,...(b.rich?.source===b.text?{rich:b.rich}:{})}};
      case 'dish':return {type:'Dish',props:{id,...styled,name:b.name,description:b.description,price:b.priceMinor/100}};
      case 'drawing':return {type:'Drawing',props:{id,...styled,drawing:b.drawing}};
      case 'chart':return {type:'Chart',props:{id,...styled,chart:b.chart}};
      case 'table':return {type:'Table',props:{id,...styled,table:b.table}};
      case 'shape':return {type:'Shape',props:{id,...styled,shape:b.shape}};
      case 'image':{const {assetId,alt,decorative,fit,ratio,caption,imageEdit}=b;return {type:'Image',props:{id,...styled,assetId,alt,decorative,fit,ratio,caption,...(imageEdit?{imageEdit}:{})}};}
      case 'feature':return {type:'Feature',props:{id,...styled,title:b.title,description:b.description}};
      case 'testimonial':return {type:'Testimonial',props:{id,...styled,quote:b.quote,author:b.author}};
      case 'faq':return {type:'FAQ',props:{id,...styled,question:b.question,answer:b.answer}};
      case 'cta':return {type:'CTA',props:{id,...styled,title:b.title,description:b.description,label:b.label,target:b.target}};
      case 'menuList':{const c=p.collections[b.source];if(c?.type!=='menu')throw new Error('Invalid menu collection');return {type:'Menu',props:{id,...styled,title:b.title??'Menu',columns:b.columns??'2',items:c.items.map(i=>({type:'Dish',props:{id:i.id,...(i.design?{design:i.design}:{}),...(i.hidden!==undefined?{hidden:i.hidden}:{}),...(i.locked!==undefined?{locked:i.locked}:{}),name:i.name,description:i.description,price:i.priceMinor/100}}))}};}
      default:throw new Error('Unsupported block: '+b.type);
    }
  }
  const home=p.pages.find(x=>x.path==='/')!;
  if(home.id!=='home')throw new Error('Unsupported visual home page ID');
  const dataFor=(page:Project['pages'][number])=>validateTrial({root:{props:{title:page.title}},content:page.root.map(convert)});
  const data=dataFor(home);
  const meta=(page:Project['pages'][number])=>({id:page.id,path:page.path,title:page.title,description:page.description??'',...(page.locale?{locale:page.locale}:{}),...(page.surface?{surface:page.surface}:{})});
  const layout=validateTrial({root:{props:{title:'Shared layout'}},content:[p.shared?.header,p.shared?.footer].filter((id):id is string=>!!id).map(convert)});
  const draft:WorkspaceProject={id:crypto.randomUUID(),preset,brand,data,...(p.locale!=='en-IN'?{locale:p.locale}:{}),...(p.media?{media:p.media}:{}),...(p.fonts?{fonts:p.fonts}:{}),...(p.paragraphStyles?{paragraphStyles:p.paragraphStyles}:{}),updated:Date.now(),exportOptions:{basket:p.requested.includes('basket')||p.requested.includes('order.message'),message:p.requested.includes('order.message'),destination:p.order?.destination??''}};
  if(p.pages.length>1||p.shared||p.siteOrigin||home.locale||home.surface||home.description||home.title!==brand.name)draft.site=validateSite({home:meta(home),pages:p.pages.filter(x=>x!==home).map(x=>({...meta(x),data:dataFor(x)})),layout,...(p.siteOrigin?{origin:p.siteOrigin}:{})},data);
  return draft;
}
export async function buildWebsite(p:Project){
  const rendered=renderStatic(p);
  const audit=auditBuild(p,rendered);if(audit.errors)throw new Error('Generated build has '+audit.errors+' blocking quality issues.');
  const files:Record<string,Uint8Array>={};
  for(const [path,content] of rendered.files)files[path]=strToU8(content);
  for(const [path,content] of rendered.binaryFiles)files[path]=content;
  const inventory=await Promise.all(Object.entries(files).sort(([a],[b])=>a.localeCompare(b)).map(async([path,content])=>({path,bytes:content.byteLength,sha256:[...new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(content)))].map(n=>n.toString(16).padStart(2,'0')).join('')})));
  return {zip:zipSync(files,{level:6,mtime:new Date('2026-01-01T00:00:00Z')}),manifest:{schemaVersion:rendered.schemaVersion,catalogVersion:rendered.catalogVersion,features:rendered.features,files:inventory,quality:audit}};
}
export function previewHTML(p:Project,pageId='home',anchor='',r=renderStatic(p),probeKey=''){
  const page=p.pages.find(x=>x.id===pageId)??p.pages[0]!;
  let html=r.files.get(page.path==='/'?'index.html':page.path.slice(1)+'/index.html')!;
  const base=page.path==='/'?'./':'../'.repeat(page.path.slice(1).split('/').length);
  html=html.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,name:string)=>'<style>'+r.files.get(name.slice(base.length))+'</style>');
  html=html.replace(/<script defer src="([^"]+)"><\/script>/g,(_,name:string)=>'<script>'+r.files.get(name.slice(base.length))+'</script>');
  html=html.replaceAll('src="'+base+'assets/logo.png"','src="'+(p.branding?.logo??'')+'"');
  for(const a of p.media??[]){html=html.replaceAll('src="'+base+assetPath(a)+'"','src="'+a.data+'"').replaceAll('url("'+assetPath(a).slice(7)+'")','url("'+a.data+'")');
    for(const v of a.variants??[])html=html.replaceAll(base+variantPath(a,v)+' '+v.width+'w',v.data+' '+v.width+'w');html=html.replaceAll(base+assetPath(a)+' '+a.width+'w',a.data+' '+a.width+'w');}
  for(const a of p.fonts??[])html=html.replaceAll('url("'+fontPath(a).slice(7)+'")','url("'+a.data+'")');

  const csp='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data:; font-src data:; base-uri \'none\'; form-action \'none\'">';
  const probe=probeKey?";(()=>{let last='';const send=()=>{const data={type:'mwb-preview-quality',key:"+JSON.stringify(probeKey).replaceAll('<','\\u003c')+",width:document.documentElement.clientWidth,scroll:Math.max(document.documentElement.clientWidth,document.documentElement.scrollWidth)};const next=JSON.stringify(data);if(last!==next){last=next;parent.postMessage(data,'*')}};window.addEventListener('load',send);window.addEventListener('resize',send);if(typeof ResizeObserver!=='undefined')new ResizeObserver(send).observe(document.documentElement);requestAnimationFrame(send)})();":"";
  return html.replace('<head>','<head>'+csp).replace('</body>',"<script>document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const h=a.getAttribute('href')||'';if(h==='#__mwb-main'){e.preventDefault();const main=document.getElementById('__mwb-main');main?.focus();main?.scrollIntoView()}else if(a.dataset.page){e.preventDefault();parent.postMessage({type:'mwb-preview-page',id:a.dataset.page,anchor:a.dataset.anchor||''},'*')}else if(!h.startsWith('#'))e.preventDefault()});"+(anchor&&/^[a-z][a-z0-9_-]{0,63}$/.test(anchor)?"document.getElementById("+JSON.stringify(anchor)+")?.scrollIntoView();":"")+probe+"</script></body>");
}
