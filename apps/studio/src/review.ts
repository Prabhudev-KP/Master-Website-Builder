import {pageList,siteOf} from './pages.ts';
import {walkTrial} from './trial.ts';
import type {WorkspaceProject} from './projects.ts';
import type {AuditIssue} from '../../../packages/quality/index.ts';
export function reviewDraft(project:WorkspaceProject):AuditIssue[]{
 const sample=/\b(?:lorem ipsum|sample project|placeholder text|your text here|your heading here)\b/i;
 const defaults=new Set(['your headline','add a short description.','add your text.','add a description.','describe your advantage.','add a real customer quote.','customer name','add the answer here.','add a call to action.','new link']);
 const findings:AuditIssue[]=[],pages=pageList(project),assets=new Set(project.media?.map(a=>a.id));
 const visible=[...pages.flatMap(p=>walkTrial(p.data.content,true)),...walkTrial(siteOf(project).layout.content,true)];
 for(const {path,data} of [...pages,{path:'Shared layout',data:siteOf(project).layout}]){
  for(const b of walkTrial(data.content,true)){
   const add=(level:AuditIssue['level'],area:AuditIssue['area'],message:string)=>findings.push({level,area,page:path,message:message+' ('+b.props.id+')'});
   if(b.type==='Image'){
    if(!b.props.assetId||!assets.has(b.props.assetId))add('error','Links & assets','Select an available image');
    else if(!b.props.decorative&&!b.props.alt.trim())add('error','Accessibility','Add alternative text or select decorative');
   }
   if(b.type==='NavItem'||b.type==='CTA'){
    const {label}=b.props;const target=b.props.target??(['home','menu','about'].includes(label.toLowerCase())?label.toLowerCase():'none');
    if(!label.trim())add('warning','Accessibility','Add a meaningful link label');
    if(target==='none'||(target==='menu'&&!visible.some(v=>v.type==='Menu'))||(target==='about'&&!visible.some(v=>v.type==='Paragraph'||v.type==='Hero'))||(target?.startsWith('page:')&&!pages.some(p=>'page:'+p.id===target)))add('warning','Links & assets','Link has no available destination');
   }
   if(Object.entries(b.props).some(([k,v])=>['title','description','text','eyebrow','label','quote','author','question','answer'].includes(k)&&typeof v==='string'&&(sample.test(v)||defaults.has(v.trim().toLowerCase()))))add('warning','Content','Review sample or placeholder content');
  }
 }
 return findings;
}
