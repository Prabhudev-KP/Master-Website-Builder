import { StrictMode, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Puck } from '@puckeditor/core';
import '@puckeditor/core/no-external.css';
import './studio.css';
import { sample,validateTrial } from './trial.ts';
import type { TrialData } from './trial.ts';
import { contrast,defaultBrand,mix,paletteFrom,readLogo,suggestName } from './branding.ts';
import type { Brand,Palette } from './branding.ts';
import {loadProjects,moveChoices,moveSibling,newProject,projectKey,validateOptions} from './projects.ts';
import type {Preset,WorkspaceProject} from './projects.ts';
import {makeConfig} from './config.tsx';
import {catalogue} from './catalogue.ts';
import {ExportPanel} from './ExportPanel.tsx';
import {fromPortable} from './portable.ts';
import type {ExportOptions} from './projects.ts';

const presets:{id:Preset;title:string;desc:string;symbol:string;tags:string[]}[]=[
  {id:'cafe',title:'Food & Hospitality',desc:'Cafés, restaurants and menus.',symbol:'food',tags:['Menu','Prices','Location']},
  {id:'portfolio',title:'Portfolio',desc:'Show work, skills and your story.',symbol:'folio',tags:['Projects','About','Contact']},
  {id:'landing',title:'Landing page',desc:'Introduce a product or service.',symbol:'landing',tags:['Hero','Intro','CTA-ready']},
  {id:'blank',title:'Blank canvas',desc:'Build your own layout from scratch.',symbol:'blank',tags:['Custom','Drag & drop']},
];
function Mark(){return <span className="mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M5 23V9l11 8L27 9v14M5 9l11 15L27 9" stroke="currentColor" strokeWidth="2.7" strokeLinejoin="round" strokeLinecap="round"/></svg></span>;}
function Preview({brand,preset}:{brand:Brand;preset:Preset}){
 const p=brand.palette;
 return <div className="mock-window" style={{background:p.background,color:p.foreground,fontFamily:brand.font==='classic'?'Georgia,serif':'system-ui,sans-serif'}}>
   <div className="mock-browser"><i/><i/><i/><span>your website</span></div>
   <div className="mock-nav"><strong>{brand.logo&&<img src={brand.logo} alt="Brand logo preview" style={{width:brand.logoSize,height:brand.logoSize}}/>}{brand.name||'Your brand'}</strong><span>Home &nbsp; About</span></div>
   <div className="mock-hero" style={{background:mix(p.background,p.secondary,.13)}}><small style={{color:p.secondary}}>{preset==='cafe'?'FRESHLY MADE':preset==='portfolio'?'SELECTED WORK':'WELCOME'}</small><h2>{brand.tagline||'Make your vision visible.'}</h2><p>Introduce your business, work or idea with a website that feels like your brand.</p><span className="mock-cta" style={{background:p.accent,color:contrast(p.accent,'#ffffff')>=4.5?'#ffffff':'#000000'}}>Explore more</span></div>
   <div className="mock-body"><strong>{preset==='cafe'?'Our menu':preset==='portfolio'?'Featured projects':'Discover more'}</strong><div className="mock-cards">{[0,1].map(i=><div key={i} style={{borderColor:mix(p.background,p.foreground,.2)}}><span style={{background:mix(p.background,i?p.secondary:p.accent,.23)}}/><b>{preset==='cafe'?['Signature dish','House coffee'][i]:['Highlight one','Highlight two'][i]}</b><small>Sample content</small></div>)}</div></div>
 </div>;
}
function Setup({preset,onBack,onCreate,existing}:{preset:Preset;onBack:()=>void;onCreate:(p:WorkspaceProject)=>void;existing?:WorkspaceProject}){
 const [brand,setBrand]=useState<Brand>(()=>existing?structuredClone(existing.brand):({...structuredClone(defaultBrand),name:'',tagline:'',font:'modern',palette:suggestName('new brand')}));
 const [source,setSource]=useState<'name'|'logo'|'manual'>(existing?'manual':'name');const [colors,setColors]=useState<[string,string]|null>(null);
 const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 const update=(patch:Partial<Brand>)=>setBrand(b=>({...b,...patch}));
 const setPalette=(p:Palette)=>{update({palette:p});setSource('manual');};
 async function upload(file:File|undefined){if(!file)return;setBusy(true);setError('');try{const result=await readLogo(file);setColors(result.colors);setBrand(b=>({...b,logo:result.logo,palette:paletteFrom(...result.colors,b.mode)}));setSource('logo');}catch(e){setError(e instanceof Error?e.message:'Unable to process image');}finally{setBusy(false);}}
 const theme=(mode:Brand['mode'])=>setBrand(b=>({...b,mode,palette:source==='logo'&&colors?paletteFrom(...colors,mode):source==='name'?suggestName(b.name,mode):paletteFrom(b.palette.accent,b.palette.secondary,mode)}));
 return <div className="setup"><button className="back" onClick={onBack}>← All templates</button><div className="setup-heading"><div><div className="eyebrow">CREATE PROJECT / {presets.find(p=>p.id===preset)?.title}</div><h1>Make it yours.</h1><p>Start with your identity. Adjust every colour and component later.</p></div><span className="pill">Brand setup</span></div>
 <div className="setup-grid"><form className="form-panel" onSubmit={e=>{e.preventDefault();try{if(existing){const data=validateTrial(existing.data);data.root={props:{...data.root.props,title:brand.name}};for(const item of data.content){if(item.type==='Header')for(const logo of item.props.logo){if(logo.type==='Logo'&&logo.props.name===existing.brand.name)logo.props.name=brand.name;}if(item.type==='Hero'){if(item.props.eyebrow===existing.brand.name)item.props.eyebrow=brand.name;if(item.props.title===existing.brand.tagline)item.props.title=brand.tagline;}}onCreate({...existing,brand,data,updated:Date.now()});}else onCreate(newProject(preset,brand));}catch(x){setError(x instanceof Error?x.message:'Could not create project');}}}>
  <section><h2>Brand identity</h2><label>Brand or website name<input required maxLength={100} value={brand.name} placeholder="e.g. Copperleaf Café" onChange={e=>{const name=e.target.value;setBrand(b=>({...b,name,palette:source==='name'?suggestName(name,b.mode):b.palette}));}}/></label>
  <label>Tagline <small>Optional</small><input maxLength={180} value={brand.tagline} placeholder="A short line that describes your brand" onChange={e=>update({tagline:e.target.value})}/></label>
  <label className="upload">{brand.logo?<img src={brand.logo} alt="Uploaded logo"/>:<span className="upload-icon">↥</span>}<span><b>{busy?'Processing logo…':brand.logo?'Replace logo':'Upload your logo'}</b><small>PNG, JPEG or WebP · up to 5 MB</small></span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{void upload(e.target.files?.[0]);e.target.value='';}} disabled={busy}/></label>
  {brand.logo&&<div className="inline-options"><label>Logo size <input aria-label="Logo size" type="range" min={24} max={96} value={brand.logoSize} onChange={e=>update({logoSize:Number(e.target.value)})}/></label><button type="button" className="text-button" onClick={()=>{update({logo:''});setColors(null);setSource('manual');}}>Remove logo</button></div>}
  </section>
  <section><div className="section-title"><h2>Colour system</h2><span className="pill">{source==='logo'?'From logo':source==='name'?'From name':'Custom'}</span></div><p className="muted">Suggestions are generated locally. A brand-name palette is a deterministic suggestion, not a logo search.</p><div className="inline-options"><button type="button" className="secondary" onClick={()=>{update({palette:suggestName(brand.name,brand.mode)});setSource('name');}}>Suggest from name</button>{colors&&<button type="button" className="secondary" onClick={()=>{update({palette:paletteFrom(...colors,brand.mode)});setSource('logo');}}>Use logo colours</button>}</div>
  <div className="swatches">{(['accent','secondary','background','foreground'] as const).map(k=><label key={k}><input aria-label={k+' color'} type="color" value={brand.palette[k]} onChange={e=>setPalette({...brand.palette,[k]:e.target.value})}/><b>{k}</b><small>{brand.palette[k]}</small></label>)}</div>
  {contrast(brand.palette.foreground,brand.palette.background)<4.5&&<p className="warning">Text contrast is below 4.5:1. Choose a more readable combination.</p>}
  <div className="inline-options"><label>Appearance<select value={brand.mode} onChange={e=>theme(e.target.value as Brand['mode'])}><option value="light">Light</option><option value="dark">Dark</option></select></label><label>Typography<select value={brand.font} onChange={e=>update({font:e.target.value as Brand['font']})}><option value="modern">Modern sans</option><option value="classic">Classic serif</option></select></label></div></section>
  {error&&<p role="alert" className="warning">{error}</p>}<button className="primary full" type="submit" disabled={busy||!brand.name.trim()}>{existing?'Save brand & open editor':'Create & open editor'} <span>→</span></button></form>
  <aside className="preview-panel"><div className="section-title"><h2>Live brand preview</h2><span className="pill">Auto-updated</span></div><Preview brand={brand} preset={preset}/><p className="muted">A sample layout to preview your brand. Your chosen starter will open in the editor.</p></aside>
 </div></div>;
}
function Editor({project,onUpdate,onBack,onBrand}:{project:WorkspaceProject;onUpdate:(p:WorkspaceProject)=>boolean;onBack:()=>void;onBrand:(p:WorkspaceProject)=>void}){
 const [status,setStatus]=useState('Local draft');const [current,setCurrent]=useState(()=>validateTrial(project.data));const currentRef=useRef(current);const modifiedAt=useRef(project.updated);
 const past=useRef<TrialData[]>([]);const future=useRef<TrialData[]>([]);const [epoch,setEpoch]=useState(0);const [mountData,setMountData]=useState(()=>validateTrial(project.data));const [selected,setSelected]=useState('');
 const config=useMemo(()=>makeConfig(project.brand),[project.brand]);
 const [exportOpen,setExportOpen]=useState(false);const [options,setOptions]=useState(()=>validateOptions(project.exportOptions));const optsRef=useRef(options);
 function changeOptions(v:ExportOptions){optsRef.current=validateOptions(v);setOptions(optsRef.current);persist(currentRef.current);}
 function persist(data:TrialData){modifiedAt.current=Math.max(Date.now(),modifiedAt.current+1);setStatus(onUpdate({...project,data,exportOptions:optsRef.current,updated:modifiedAt.current})?'Draft saved locally':'Draft not saved · storage error');}
 function publish(data:TrialData,record=true,remount=false){
   try{const valid=validateTrial(data);if(JSON.stringify(valid)===JSON.stringify(currentRef.current)){if(!record)persist(valid);return;}
   if(record){past.current.push(validateTrial(currentRef.current));if(past.current.length>50)past.current.shift();future.current=[];}
   currentRef.current=valid;setCurrent(valid);persist(valid);
   if(remount){setMountData(validateTrial(valid));setEpoch(n=>n+1);}
   }catch(e){setStatus('Draft not saved · '+(e instanceof Error?e.message:'invalid data'));}
 }
 function history(dir:'undo'|'redo'){const from=dir==='undo'?past:future,to=dir==='undo'?future:past;const next=from.current.pop();if(next){to.current.push(validateTrial(currentRef.current));publish(next,false,true);}}
 const choices=moveChoices(current);
 return <div className="app-shell"><div inert={exportOpen}><div className="topline"><button className="editor-back" onClick={onBack}>← Projects</button><button className="editor-back" onClick={()=>onBrand({...project,data:currentRef.current,exportOptions:optsRef.current,updated:modifiedAt.current})}>Brand settings</button><div className="brand"><Mark/><div><strong>{project.brand.name}</strong><span className="subtitle">Visual workspace</span></div></div><div className="editor-history"><button onClick={()=>history('undo')} disabled={!past.current.length}>↶ Undo</button><button onClick={()=>history('redo')} disabled={!future.current.length}>↷ Redo</button></div><button className="export-button" onClick={()=>setExportOpen(true)}>Review & export</button><div role="status" className="status">{status}</div></div>
 <div className="movebar"><label>Move component <select aria-label="Move component" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a component</option>{choices.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label><button disabled={!selected} onClick={()=>publish(moveSibling(currentRef.current,selected,-1),true,true)}>↑ Move up</button><button disabled={!selected} onClick={()=>publish(moveSibling(currentRef.current,selected,1),true,true)}>↓ Move down</button><span>Keyboard-accessible ordering within the same section</span></div>
 <Puck key={epoch} config={config} data={mountData} onChange={d=>publish(d as TrialData)} onPublish={d=>persist(validateTrial(d))} headerTitle={project.brand.name} headerPath="/" height="calc(100vh - 102px)" viewports={[{width:390,height:'auto',label:'Mobile'},{width:768,height:'auto',label:'Tablet'},{width:1440,height:'auto',label:'Desktop'}]} renderHeaderActions={({state})=><button className="save" onClick={()=>persist(validateTrial(state.data))}>Save draft</button>}/></div>
 {exportOpen&&<ExportPanel project={{...project,data:current,updated:modifiedAt.current}} options={options} onChange={changeOptions} onClose={()=>setExportOpen(false)}/> }
 </div>;
}
function App(){
 const [initial]=useState(()=>{try{return {projects:loadProjects(),error:''};}catch{return {projects:[] as WorkspaceProject[],error:'Existing drafts could not be read. Stored data has been left unchanged.'};}});
 const [projects,setProjects]=useState(initial.projects);const projectsRef=useRef(initial.projects);const [error,setError]=useState(initial.error);const [active,setActive]=useState<WorkspaceProject|null>(null);const [editingBrand,setEditingBrand]=useState<WorkspaceProject|null>(null);const [preset,setPreset]=useState<Preset|null>(null);const [query,setQuery]=useState('');const [section,setSection]=useState<'overview'|'catalogue'>('overview');
 function save(p:WorkspaceProject){const next=[p,...projectsRef.current.filter(x=>x.id!==p.id)];try{if(initial.error)throw new Error('Unreadable storage');localStorage.setItem(projectKey,JSON.stringify(next));projectsRef.current=next;setProjects(next);return true;}catch{setError('Unable to save locally. Existing saved drafts are unchanged.');return false;}}
 function create(p:WorkspaceProject){if(!save(p))throw new Error('Could not save project. Check browser storage.');setActive(p);setPreset(null);setEditingBrand(null);}
 async function importFile(file:File|undefined){if(!file)return;try{if(file.size>2_000_000)throw new Error('Project JSON must be under 2 MB.');const p=fromPortable(JSON.parse(await file.text()));create(p);setError('');}catch(e){setError(e instanceof Error?e.message:'Project import failed');}}
 function demo(){const p={...newProject('cafe',defaultBrand),data:validateTrial(sample)};create(p);}
 if(active)return <Editor key={active.id} project={active} onUpdate={save} onBack={()=>setActive(null)} onBrand={p=>{setEditingBrand(p);setPreset(p.preset);setActive(null);}}/>;
 return <div className="dashboard"><aside className="sidebar"><div className="side-brand"><Mark/><div><b>Master</b><span>Website Builder</span></div></div><div className="side-workspace">WORKSPACE</div><button className={section==='overview'?'nav active':'nav'} onClick={()=>{setSection('overview');setPreset(null);setEditingBrand(null);}}>▦ <span>Overview</span></button><button className={section==='catalogue'?'nav active':'nav'} onClick={()=>{setSection('catalogue');setPreset(null);setEditingBrand(null);}}>▤ <span>Website catalogue</span></button><button className="nav" onClick={()=>{setSection('overview');setPreset(null);setEditingBrand(null);setTimeout(()=>document.getElementById('projects')?.scrollIntoView({behavior:'smooth'}),0);}}>▣ <span>My projects</span></button><div className="sidebar-bottom"><span className="online-dot"/> Local workspace<small>v0.0.3 · Drafts stay on this device</small></div></aside>
 <main className="dashboard-main"><header className="dashboard-header"><span>Workspace <b>/ {preset?'New project':section==='catalogue'?'Catalogue':'Overview'}</b></span><span className="local-pill"><i/> Local-first</span></header><div className="dashboard-content">
 {error&&<p className="warning" role="alert">{error}</p>}
 {preset?<Setup key={preset} preset={preset} existing={editingBrand??undefined} onBack={()=>{setPreset(null);setEditingBrand(null);}} onCreate={create}/>:<>
 <div className="welcome"><div><div className="eyebrow">YOUR WEBSITE STUDIO</div><h1>Build something<br/>worth visiting.</h1><p>Choose a starting point, bring your brand, and make it your own.</p><div className="home-actions"><button className="primary" onClick={()=>setPreset('blank')}>+ New blank project</button><label className="secondary import-button">Import project JSON<input aria-label="Import project JSON" type="file" accept="application/json,.json" onChange={e=>{void importFile(e.target.files?.[0]);e.target.value='';}}/></label></div></div><div className="hero-art" aria-hidden="true"><div className="art-window"><div className="art-bar"><i/><i/><i/></div><div className="art-content"><div className="art-copy"><i/><b/><b/><span/></div><div className="art-image"><div/><div/></div></div><div className="art-row"><i/><i/><i/></div></div><div className="art-float"><i/><i/><i/><i/></div></div></div>
 {section==='overview'&&<section id="projects" className="home-section"><div className="section-title"><h2>Your projects</h2><span className="muted">{projects.length} saved</span></div>{projects.length?<div className="project-grid">{projects.map(p=><button key={p.id} className="project-card" onClick={()=>setActive(p)}><span className="project-cover" style={{background:p.brand.palette.background,color:p.brand.palette.accent}}>{p.brand.logo?<img src={p.brand.logo} alt=""/>:<strong>{p.brand.name.slice(0,2).toUpperCase()}</strong>}</span><span><b>{p.brand.name}</b><small>{presets.find(x=>x.id===p.preset)?.title} · Local draft</small></span><span>→</span></button>)}</div>:<div className="empty"><div><b>No projects yet</b><p>Try the editable café sample or create a project below.</p></div><button className="secondary" onClick={demo}>Open sample project</button></div>}</section>}
 <section className="home-section"><div className="section-title"><div><h2>Choose a starting point</h2><p className="muted">Available visual starters</p></div><input className="search" aria-label="Search website types" placeholder="Search website types…" value={query} onChange={e=>setQuery(e.target.value)}/></div>
 <div className="template-grid">{presets.filter(p=>(p.title+' '+p.desc+' '+p.tags.join(' ')).toLowerCase().includes(query.toLowerCase())).map(p=><button key={p.id} className="template-card" onClick={()=>setPreset(p.id)}><div className={'template-art '+p.symbol}><span/><span/><span/><i/></div><div className="template-body"><div className="section-title"><b>{p.title}</b><span>↗</span></div><p>{p.desc}</p><div className="tags">{p.tags.map(t=><span key={t}>{t}</span>)}</div></div></button>)}</div>
 <div className="section-title catalogue-heading"><h2>Full catalogue</h2><span className="muted">Other categories are planned</span></div><div className="catalogue-grid">{catalogue.filter(c=>c.toLowerCase().includes(query.toLowerCase())).map(c=><div key={c} className="catalogue-item">{c}<span>Planned</span></div>)}</div></section></>}
 </div></main></div>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
