import {pageLocales,localeNames,normalizeSiteOrigin,type PageLocale} from '../../../packages/schema/seo.ts';
import {PageSurfacePanel} from './PageSurfacePanel.tsx';
import {defaultGroup,type PageSurface} from '../../../packages/design/index.ts';
import {newFeature} from './releasePreview.ts';
import {detachSharedLayout,duplicatePage} from './transactions.ts';
import {useEffect,useRef,useState} from 'react';
import type {WorkspaceProject} from './projects.ts';
import {validateProject} from './projects.ts';
import {deletePage,emptyData,pageId,pageList,siteOf,useSharedLayout,addStaticPost} from './pages.ts';
import type {PageMeta} from './pages.ts';
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'page';
export function PagePanel({project,onApply,onClose}:{project:WorkspaceProject;onApply:(p:WorkspaceProject,scope:string)=>void;onClose:()=>void}){
 const dialog=useRef<HTMLDivElement>(null);useEffect(()=>{const prior=document.activeElement as HTMLElement|null;dialog.current?.querySelector('button')?.focus();return ()=>prior?.focus();},[]);
 const pages=pageList(project),site=siteOf(project);
 const [origin,setOrigin]=useState(site.origin??'');const [locale,setLocale]=useState<PageLocale|''>('');
 const [surface,setSurface]=useState<PageSurface|undefined>();const [section,setSection]=useState('none');
 const [editing,setEditing]=useState<string>('new');const [article,setArticle]=useState(false);
 const [title,setTitle]=useState(''),[path,setPath]=useState(''),[description,setDescription]=useState(''),[error,setError]=useState(''),[confirm,setConfirm]=useState(false),[detachConfirm,setDetachConfirm]=useState(false);
 const layoutEnabled=site.layout.content.length>0;
 function select(id:string){setArticle(false);setEditing(id);setConfirm(false);setError('');const p=pages.find(x=>x.id===id);setTitle(p?.title??'');setPath(p?.path??'');setDescription(p?.description??'');setLocale(p?.locale??'');setSurface(p?.surface);setSection('none');}
 function apply(next:WorkspaceProject,scope:string,addSection=false){try{if(addSection&&section!=='none'){const group={type:'Group' as const,props:{id:'section-'+crypto.randomUUID(),layout:{...defaultGroup,mode:section==='stack'?'stack' as const:'grid' as const,columns:section==='stack'?2:Number(section)},children:[]}};if(scope==='home')next={...next,data:{...next.data,content:[...next.data.content,group]}};else if(next.site)next={...next,site:{...next.site,pages:next.site.pages.map(p=>p.id===scope?{...p,data:{...p.data,content:[...p.data.content,group]}}:p)}};}onApply(validateProject(next),scope);onClose();}catch(e){setError(e instanceof Error?e.message:'Unable to save pages');}}
 function submit(){
   try{
   const nextOrigin=normalizeSiteOrigin(origin);
   const updatedSite={...site,origin:nextOrigin};
   const pageFields={description,surface,locale:locale||undefined};
   if(editing==='new'&&article){const next=addStaticPost({...project,site:updatedSite},title,path||'/blog/'+slug(title),description);apply({...next.project,site:{...next.project.site!,pages:next.project.site!.pages.map(x=>x.id===next.id?{...x,...pageFields}:x)}},next.id);}
   else if(editing==='new'){const id=pageId();const meta:PageMeta={id,title:title.trim(),path:path.trim()||'/'+slug(title),...pageFields};apply({...project,site:{...updatedSite,pages:[...site.pages,{...meta,data:{...emptyData(),content:[{type:'Hero',props:{id:'hero',eyebrow:project.brand.name,title:meta.title,description:'Add your page content.'}}]}}]}},id,true);}
   else if(editing==='home')apply({...project,site:{...updatedSite,home:{...site.home,title:title.trim(),...pageFields}}},'home',true);
   else apply({...project,site:{...updatedSite,pages:site.pages.map(p=>p.id===editing?{...p,title:title.trim(),path:path.trim(),...pageFields}:p)}},editing,true);
   }catch(e){setError(e instanceof Error?e.message:'Could not save page settings');}
 }
 function duplicate(){const p=pages.find(x=>x.id===editing);if(!p)return;let i=1;let url='/'+slug(p.title)+'-copy';while(pages.some(x=>x.path===url))url='/'+slug(p.title)+'-copy-'+(++i);try{const next=duplicatePage(project,p.id,url,p.title.slice(0,110)+' copy');apply(next.project,next.id);}catch(e){setError(e instanceof Error?e.message:'Page duplication failed');}}
 function detach(){try{apply(detachSharedLayout(project),'home');}catch(e){setError(e instanceof Error?e.message:'Could not detach shared layout');}}

 function enableLayout(){
   const next=useSharedLayout(project);const layout=next.site!.layout;
   if(!layout.content.some(n=>n.type==='Header'))layout.content.unshift({type:'Header',props:{id:'shared-header',logo:[{type:'Logo',props:{id:'shared-logo',name:project.brand.name}}],navigation:[],compact:'yes'}});
   for(const b of layout.content)if(b.type==='Header')for(const n of b.props.navigation)if(n.type==='NavItem'&&n.props.target==='home')n.props.target='page:home';
   apply(next,'layout');
 }
 function syncLinks(){
   const next=structuredClone(project);const s=siteOf(next);const header=s.layout.content.find(n=>n.type==='Header');
   if(!header||header.type!=='Header'){setError('Create a shared header first.');return;}
   for(const p of pages)if(!header.props.navigation.some(n=>n.type==='NavItem'&&n.props.target==='page:'+p.id))header.props.navigation.push({type:'NavItem',props:{id:'nav-'+crypto.randomUUID(),label:p.path==='/'?'Home':p.title,target:('page:'+p.id) as `page:${string}`}});
   apply({...next,site:s},'layout');
 }
 return <div ref={dialog} className="pages-panel" role="dialog" aria-modal="true" aria-label="Pages and shared layout" onKeyDown={e=>{if(e.key==='Escape')onClose();}}>
   <div className="pages-panel-head"><div><h2>Pages & layout</h2><p className="muted">Manage routes and shared website components.</p></div><button className="secondary" onClick={onClose}>Close</button></div>
   <div className="pages-panel-grid"><div className="page-tree"><button className={editing==='new'?'selected':''} onClick={()=>select('new')}>+ New page</button>{pages.map(p=><button key={p.id} className={editing===p.id?'selected':''} onClick={()=>select(p.id)}><b>{p.title}</b><small>{p.path}</small></button>)}
    <div className="shared-controls"><h3>Shared layout</h3><p className="muted">Edit the shared header and footer once; they appear on every exported page.</p>{!layoutEnabled?<button className="secondary" onClick={enableLayout}>Enable shared header & footer</button>:<><button className="secondary" onClick={()=>{onApply(project,'layout');onClose();}}>Edit shared layout</button><button className="secondary" onClick={syncLinks}>Add missing page links</button><button className="secondary" onClick={()=>setDetachConfirm(true)}>Detach shared layout</button>{detachConfirm&&<div className="delete-confirm"><p>Make independent header and footer copies on every page? This can be undone in the editor.</p><button className="primary" onClick={detach}>Confirm detach layout</button><button className="secondary" onClick={()=>setDetachConfirm(false)}>Cancel</button></div>}</>}</div>
   </div>
   <form className="page-form" onSubmit={e=>{e.preventDefault();submit();}}><h3>{editing==='new'?'Create a page':'Page settings'}</h3>{editing==='new'&&<label {...newFeature('0.1.0')}>Page type<select aria-label="Page type" value={article?'article':'page'} onChange={e=>{const a=e.target.value==='article';setArticle(a);setPath((a?'/blog/':'/')+slug(title));}}><option value="page">Standard page</option><option value="article">Static article + home index link</option></select></label>}<label>Page title<input required maxLength={120} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();submit();}}} value={title} onChange={e=>{setTitle(e.target.value);if(editing==='new')setPath((article?'/blog/':'/')+slug(e.target.value));}} placeholder="About us"/></label>
   <label>Page URL<input required maxLength={180} disabled={editing==='home'} value={path} onChange={e=>setPath(e.target.value)} placeholder="/about"/></label><small>Use lowercase letters, numbers, hyphens and optional nested paths.</small>
   <label {...newFeature('0.1.2')}>SEO description<textarea maxLength={320} rows={3} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Short description for search engines"/></label>
   <section className="seo-settings" {...newFeature('0.1.2')}><h3>Search & language</h3><label>Page language<select aria-label="Page language" value={locale} onChange={e=>setLocale(e.target.value as PageLocale|'')}><option value="">Inherit {localeNames[project.locale??'en-IN']}</option>{pageLocales.map(l=><option value={l} key={l}>{localeNames[l]} · {l}</option>)}</select></label>
   {editing!=='home'&&!article&&<button type="button" className="secondary" {...newFeature('0.1.2')} onClick={()=>setPath('/'+(locale||project.locale||'en-IN').split('-')[0]+'/'+slug(title))}>Use language route</button>}
   <label>Canonical website origin (all pages)<input {...newFeature('0.1.2')} aria-label="Canonical website origin" type="url" maxLength={254} value={origin} onChange={e=>setOrigin(e.target.value)} placeholder="https://example.com"/></label><small>Optional HTTPS origin, no path. Saving this page sets it for the whole project and generates canonical tags, sitemap.xml and robots.txt on export. Leave blank for a portable offline export.</small>
   <small>Write translated text yourself. Use the Text toolbox's heading roles (H1–H3); Review & export checks the heading hierarchy and duplicate metadata. Shared headers and generated basket labels are not translated automatically.</small></section>
   <PageSurfacePanel key={editing} project={project} value={surface} onChange={setSurface}/><label {...newFeature('0.0.34')}>Append section on save<select aria-label="Append section on save" value={section} onChange={e=>setSection(e.target.value)}><option value="none">No new section</option><option value="stack">Stack section</option>{[2,3,4].map(n=><option key={n} value={n}>{n} column section</option>)}</select></label>
   {error&&<p role="alert" className="warning">{error}</p>}
   <div className="page-form-actions"><button className="primary" type="button" onClick={submit} disabled={!title.trim()}>{editing==='new'?(article?'Create article':'Create page'):'Save page settings'}</button>{editing!=='new'&&<button type="button" className="secondary" onClick={duplicate}>Duplicate page</button>}{editing!=='new'&&editing!=='home'&&<button type="button" className="danger" onClick={()=>setConfirm(true)}>Delete page</button>}</div>
   {confirm&&<div className="delete-confirm">Delete this page and unlink navigation pointing to it? <button type="button" className="danger" onClick={()=>apply(deletePage(project,editing),'home')}>Confirm page deletion</button><button type="button" className="secondary" onClick={()=>setConfirm(false)}>Cancel</button></div>}
   </form></div></div>;
}
