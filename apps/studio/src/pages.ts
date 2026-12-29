import {validateTrial} from './trial.ts';
import type {TrialData} from './trial.ts';
import type {WorkspaceProject} from './projects.ts';
export type PageMeta={id:string;path:string;title:string;description:string};
export type WorkspacePage=PageMeta & {data:TrialData};
export type SitePages={home:PageMeta;pages:WorkspacePage[];layout:TrialData};
export const emptyData=():TrialData=>({root:{props:{title:'Page'}},content:[]});
export const pageId=()=> 'page-'+crypto.randomUUID();
export const routeValid=(s:string)=>s.length<=180&&/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(s)&&!s.startsWith('/assets/')&&s!=='/assets';
export function siteOf(p:WorkspaceProject):SitePages{
  return p.site??{home:{id:'home',path:'/',title:p.brand.name,description:''},pages:[],layout:emptyData()};
}
export function pageList(p:WorkspaceProject):WorkspacePage[]{const s=siteOf(p);return [{...s.home,data:p.data},...s.pages];}
export function validateSite(value:unknown,homeData:TrialData):SitePages{
  if(!value||typeof value!=='object')throw new Error('Invalid page data');
  const s=value as SitePages;
  function meta(m:PageMeta,home=false):PageMeta{
    if(!m||typeof m.id!=='string'||!/^[a-z][a-z0-9_-]{0,63}$/.test(m.id)||typeof m.path!=='string'||!routeValid(m.path)||(home?m.id!=='home'||m.path!=='/':m.id==='home'||m.id==='layout'||m.path==='/')||typeof m.title!=='string'||!m.title.trim()||m.title.length>120||typeof m.description!=='string'||m.description.length>320)throw new Error('Invalid page name, URL or SEO description');
    return {id:m.id,path:m.path,title:m.title,description:m.description};
  }
  if(!Array.isArray(s.pages)||s.pages.length>49)throw new Error('Maximum 50 pages per project.');
  const home=meta(s.home,true),pages=s.pages.map(p=>({...meta(p),data:validateTrial(p.data)}));
  if(new Set([home,...pages].map(p=>p.id)).size!==pages.length+1||new Set([home,...pages].map(p=>p.path)).size!==pages.length+1)throw new Error('Page IDs and URLs must be unique.');
  const layout=validateTrial(s.layout);
  if(layout.content.some(b=>!['Header','Footer'].includes(b.type))||layout.content.filter(b=>b.type==='Header').length>1||layout.content.filter(b=>b.type==='Footer').length>1)throw new Error('Shared layout accepts at most one header and one footer.');
  const ids=new Set([home,...pages].map(p=>p.id));
  function check(data:TrialData){for(const b of data.content){const links=b.type==='Header'?b.props.navigation:(b.type==='NavItem'||b.type==='CTA')?[b]:[];for(const n of links){if((n.type==='NavItem'||n.type==='CTA')&&n.props.target?.startsWith('page:')&&!ids.has(n.props.target.slice(5)))throw new Error('Navigation points to a missing page.');}}}
  [homeData,...pages.map(p=>p.data),layout].forEach(check);
  return {home,pages,layout};
}
export function setPageData(p:WorkspaceProject,id:string,data:TrialData):WorkspaceProject{
  const s=siteOf(p);
  if(id==='home')return {...p,data};
  return {...p,site:id==='layout'?{...s,layout:data}:{...s,pages:s.pages.map(x=>x.id===id?{...x,data}:x)}};
}
export function pageData(p:WorkspaceProject,id:string):TrialData{
  return id==='home'?p.data:id==='layout'?siteOf(p).layout:siteOf(p).pages.find(x=>x.id===id)?.data??emptyData();
}
export function deletePage(p:WorkspaceProject,id:string):WorkspaceProject{
  if(id==='home'||id==='layout')throw new Error('Home and shared layout cannot be removed.');
  const s=structuredClone(siteOf(p)),data=structuredClone(p.data);
  s.pages=s.pages.filter(x=>x.id!==id);
  function unlink(d:TrialData){for(const b of d.content){const links=b.type==='Header'?b.props.navigation:(b.type==='NavItem'||b.type==='CTA')?[b]:[];for(const n of links)if((n.type==='NavItem'||n.type==='CTA')&&n.props.target==='page:'+id)n.props.target='none';}}
  [data,s.layout,...s.pages.map(x=>x.data)].forEach(unlink);return {...p,data,site:s};
}
export function useSharedLayout(p:WorkspaceProject):WorkspaceProject{
  const s=structuredClone(siteOf(p)),data=structuredClone(p.data);
  const header=data.content.find(n=>n.type==='Header'),footer=data.content.find(n=>n.type==='Footer');
  if(!s.layout.content.some(n=>n.type==='Header')&&header){s.layout.content.push(header);data.content=data.content.filter(n=>n!==header);}
  if(!s.layout.content.some(n=>n.type==='Footer')){if(footer){s.layout.content.push(footer);data.content=data.content.filter(n=>n!==footer);}else s.layout.content.push({type:'Footer',props:{id:'shared-footer',text:p.brand.name}});}
  return {...p,data,site:s};
}
