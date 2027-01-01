import {brandSnapshot,sectionSnapshot} from './reuse.ts';
import {validateProject,defaultExportOptions,type WorkspaceProject} from './projects.ts';
import {pageId,pageList,siteOf,emptyData,type PageMeta} from './pages.ts';
import {validateTrial,walkTrial,type TrialData} from './trial.ts';
type Item=TrialData['content'][number];
function freshId(){return 'block-'+crypto.randomUUID();}
function targets(b:Item):Item[]{return walkTrial([b]).filter(x=>x.type==='NavItem'||x.type==='CTA');}
function targetMap(b:Item,map:Map<string,string>){
 for(const n of targets(b))if((n.type==='CTA'||n.type==='NavItem')&&n.props.target?.startsWith('page:')){
  const id=map.get(n.props.target.slice(5));if(id)n.props.target='page:'+id as `page:${string}`;
 }
}
function freshBlock(block:Item):Item{
 const b=structuredClone(block);b.props.id=freshId();
 if(b.type==='Header'){b.props.logo=b.props.logo.map(freshBlock);b.props.navigation=b.props.navigation.map(freshBlock);}
 if(b.type==='Menu')b.props.items=b.props.items.map(freshBlock);
 if(b.type==='Group')b.props.children=b.props.children.map(freshBlock);
 return b;
}
export function freshPage(data:TrialData,map=new Map<string,string>()):TrialData{
 const d=validateTrial(data);d.content=d.content.map(freshBlock);d.content.forEach(b=>targetMap(b,map));return validateTrial(d);
}
export function projectLabel(p:WorkspaceProject){return p.projectName??p.brand.name;}
export function renameProject(p:WorkspaceProject,name:string){return validateProject({...p,projectName:name.trim()});}
export function cloneStructure(input:WorkspaceProject):WorkspaceProject{
 const p=validateProject(input),s=siteOf(p),source=pageList(p);
 const ids=new Map(source.map((page,i)=>[page.id,i===0?'home':pageId()]));
 function structure(d:TrialData,title:string){
  return validateTrial({root:{props:{title}},content:d.content.map(b=>{
   const next=sectionSnapshot(b,false,true);
   // Only safe internal page topology is retained, never source page names, URL paths or arbitrary destinations.
   const oldTargets=targets(b),newTargets=targets(next);
   newTargets.forEach((n,i)=>{
    const old=oldTargets[i];if((n.type==='CTA'||n.type==='NavItem')&&old&&(old.type==='CTA'||old.type==='NavItem')){
     const target=old.props.target;
     if(target?.startsWith('page:')){const id=ids.get(target.slice(5));if(id)n.props.target='page:'+id as `page:${string}`;}
     else if(target==='home')n.props.target='home';
    }
   });
   return next;
  })});
 }
 const brand={...brandSnapshot(p.brand),name:'New website'};
 const home:PageMeta={id:'home',path:'/',title:'Home',description:''};
 const pages=source.slice(1).map((page,i)=>({id:ids.get(page.id)!,path:'/page-'+(i+1),title:'Page '+(i+1),description:'',data:structure(page.data,'Page '+(i+1))}));
 return validateProject({id:crypto.randomUUID(),projectName:'Untitled clone',preset:p.preset,brand,data:structure(p.data,'Home'),updated:Date.now(),exportOptions:defaultExportOptions,site:{home,pages,layout:structure(s.layout,'Shared layout')},media:[],sectionLinks:[]});
}
export function duplicatePage(p:WorkspaceProject,sourceId:string,path:string,title:string){
 const source=pageList(p).find(x=>x.id===sourceId);if(!source)throw new Error('Page not found');
 const id=pageId(),site=siteOf(p),data=freshPage(source.data,sourceId==='home'?new Map():new Map([[sourceId,id]]));
 return {project:validateProject({...p,site:{...site,pages:[...site.pages,{id,path,title,description:source.description,...(source.locale?{locale:source.locale}:{}),...(source.surface?{surface:source.surface}:{}),data}]}}),id};
}
export function detachSharedLayout(input:WorkspaceProject):WorkspaceProject{
 const p=validateProject(input),s=siteOf(p);if(!s.layout.content.length)return p;
 const header=s.layout.content.find(b=>b.type==='Header'),footer=s.layout.content.find(b=>b.type==='Footer');
 const localize=(d:TrialData)=>validateTrial({...d,content:[...(header?[freshBlock(header)]:[]),...d.content,...(footer?[freshBlock(footer)]:[])]});
 return validateProject({...p,data:localize(p.data),site:{...s,pages:s.pages.map(page=>({...page,data:localize(page.data)})),layout:emptyData()}});
}
export type HistoryEntry={project:WorkspaceProject;scope:string;size:number};
const historyBudget=24_000_000;
export function canRecordHistory(project:WorkspaceProject){return JSON.stringify(project).length<=historyBudget;}
export function historyEntry(project:WorkspaceProject,scope:string):HistoryEntry{return {project,scope,size:JSON.stringify(project).length};}
export function pushHistory(stack:HistoryEntry[],entry:HistoryEntry){
 if(entry.size>historyBudget){stack.length=0;return;}
 stack.push(entry);let size=stack.reduce((n,x)=>n+x.size,0);
 while(stack.length>50||size>historyBudget){size-=stack.shift()!.size;}
}
