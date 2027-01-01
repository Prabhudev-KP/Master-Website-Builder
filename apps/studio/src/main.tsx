import {ReferenceLab} from './ReferenceLab.tsx';
import {TenantLab} from './TenantLab.tsx';
import {prepareSuggestionApplication,rememberAIReceipt,type AIReceipt} from './aiSuggestions.ts';
import {AIContextPanel} from './AIContextPanel.tsx';
import {SnapshotPanel} from './SnapshotPanel.tsx';
import {readSourceArchive} from './sourceArchive.ts';
import type {ProjectSnapshot} from './snapshots.ts';
import {FeatureOptions,FeaturePlan,LocalPresetStore} from './FeatureStore.tsx';
import {effectiveStarterOptions,starterProject,hasVisibleMenu,type LocalPreset} from './featureStore.ts';
import {FontPanel} from './FontPanel.tsx';
import type {FontAsset} from '../../../packages/design/index.ts';
import {ChromeContext,WorkspaceDrawer,WorkspaceOutline,WorkspaceHeader,WorkspaceSave,CanvasContextBridge,changeLock} from './WorkspaceChrome.tsx';
import {newFeature} from './releasePreview.ts';
import type {ElementClipboard} from './editorCommands.ts';
import {ToolboxInspector} from './Toolbox.tsx';
import {version as appVersion} from '../package.json';
import {PlacementPanel} from './PlacementPanel.tsx';
import {LayerPanel} from './LayerPanel.tsx';
import {assertProjectLocks,layerEntries} from './layers.ts';
import {cloneStructure,projectLabel,renameProject,historyEntry,pushHistory,canRecordHistory,type HistoryEntry} from './transactions.ts';
import {ReusePanel} from './ReusePanel.tsx';
import {emptyLibrary,type ReuseLibrary} from './reuse.ts';
import {MediaPanel} from './MediaPanel.tsx';
import {defaultImage,type MediaAsset} from '../../../packages/media/index.ts';
import {DesignPicker} from './DesignPicker.tsx';
import {MotionPicker,ContrastReview} from './MotionPicker.tsx';
import {visualStyle,headingStyle,layoutIds,layoutNames,lightingIds,colorNames,resolvePalette,layoutCss,lightingCss,motionCss,nodeClass,type LayoutId,type LightingId} from '../../../packages/design/index.ts';
import { StrictMode, useEffect, useMemo, useRef, useState, useCallback, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Puck } from '@puckeditor/core';
import '@puckeditor/core/no-external.css';
import './studio.css';
import { sample,validateTrial,walkTrial } from './trial.ts';
import type { TrialData } from './trial.ts';
import { contrast,defaultBrand,mix,paletteFrom,readLogo,suggestName } from './branding.ts';
import type { Brand,Palette } from './branding.ts';
import {loadProjects,moveChoices,moveSibling,newProject,validateProject,validateOptions,defaultExportOptions,starterChoices,mixSections,mixLabels,starter} from './projects.ts';
import type {Preset,WorkspaceProject,MixSection} from './projects.ts';
import {makeConfig} from './config.tsx';
import {recordAudit} from './adminAudit.ts';
import {AdminCatalogue,CatalogueStarters,loadCatalogue} from './AdminCatalogue.tsx';
import {referencesForProjects,removeCatalogueDraft,planCatalogueMigration,type MigrationChoices} from './catalogueImpact.ts';
import type {CataloguePin} from './cataloguePin.ts';
import {catalogueCategories,publishedCatalogue,readCatalogue,assertPublishedPin} from './adminCatalogue.ts';
import {PagePanel} from './PagePanel.tsx';
import {pageList,pageData,setPageData,siteOf} from './pages.ts';
import {ExportPanel,download} from './ExportPanel.tsx';
import {openWorkspace,makeBackup,parseBackup,copyProject,rawRecovery,backupLimit,storageMessage} from './storage.ts';
import type {WorkspaceStore} from './storage.ts';
import {fromPortable} from './portable.ts';
import type {ExportOptions} from './projects.ts';

const toolboxOverrides={components:WorkspaceDrawer,outline:WorkspaceOutline,header:WorkspaceHeader,iframe:CanvasContextBridge,headerActions:WorkspaceSave,fields:({children}:{children:ReactNode})=><ToolboxInspector>{children}</ToolboxInspector>};
const presets:{id:Preset;title:string;desc:string;symbol:string;tags:string[]}[]=[
  {id:'cafe',title:'Food & Hospitality',desc:'Cafés, restaurants and menus.',symbol:'food',tags:['Menu','Prices','Location']},
  {id:'portfolio',title:'Portfolio',desc:'Show work, skills and your story.',symbol:'folio',tags:['Projects','About','Contact']},
  {id:'landing',title:'Landing page',desc:'Introduce a product or service.',symbol:'landing',tags:['Hero','Intro','CTA-ready']},
  {id:'blog',title:'Static blog',desc:'An article index and editable post pages.',symbol:'blog',tags:['Articles','Offline export']},
  {id:'mix',title:'Custom mix',desc:'Choose the sections and article pages you need.',symbol:'mix',tags:['Compose','Optional content']},
  {id:'blank',title:'Blank canvas',desc:'Build your own layout from scratch.',symbol:'blank',tags:['Custom','Drag & drop']},
];
function Mark(){return <span className="mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M5 23V9l11 8L27 9v14M5 9l11 15L27 9" stroke="currentColor" strokeWidth="2.7" strokeLinejoin="round" strokeLinecap="round"/></svg></span>;}
function Preview({brand,preset}:{brand:Brand;preset:Preset}){
 const p=resolvePalette(brand.palette,brand.lighting);
 return <div className="mock-window mwb-site" style={{background:p.background,color:p.foreground,fontFamily:brand.font==='classic'?'Georgia,serif':'system-ui,sans-serif'}}>
   <style>{layoutCss(brand.layout)+lightingCss(brand.lighting)+motionCss(brand.motion)}</style><div className="mock-browser"><i/><i/><i/><span>your website</span></div>
   <div className="mock-nav"><strong>{brand.logo&&<img src={brand.logo} alt="Brand logo preview" style={{width:brand.logoSize,height:brand.logoSize}}/>}{brand.name||'Your brand'}</strong><span>Home &nbsp; About</span></div>
   <div className="mock-hero" style={{background:mix(p.background,p.secondary,.13),...visualStyle('hero',brand.design)}}><small style={{color:p.secondary}}>{preset==='cafe'?'FRESHLY MADE':preset==='portfolio'?'SELECTED WORK':'WELCOME'}</small><h2 style={headingStyle(brand.design)}>{brand.tagline||'Make your vision visible.'}</h2><p>Introduce your business, work or idea with a website that feels like your brand.</p><span className="mock-cta" style={{background:p.accent,color:contrast(p.accent,'#ffffff')>=4.5?'#ffffff':'#000000'}}>Explore more</span></div>
   <div className="mock-body"><strong>{preset==='cafe'?'Our menu':preset==='portfolio'?'Featured projects':preset==='blog'?'Latest articles':'Discover more'}</strong><div className="mock-cards">{[0,1].map(i=><div key={i} style={{borderColor:mix(p.background,p.foreground,.2),...visualStyle('dish',brand.design)}}><span style={{background:mix(p.background,i?p.secondary:p.accent,.23)}}/><b>{preset==='cafe'?['Signature dish','House coffee'][i]:(preset==='blog'?['Welcome article','More stories']:['Highlight one','Highlight two'])[i]}</b><small>Sample content</small></div>)}</div></div>
 </div>;
}
function Setup({preset,onBack,onCreate,existing,localPreset}:{preset:Preset;onBack:()=>void;onCreate:(p:WorkspaceProject)=>void;existing?:WorkspaceProject;localPreset?:LocalPreset}){
 const [brand,setBrand]=useState<Brand>(()=>existing?structuredClone(existing.brand):({...structuredClone(defaultBrand),name:'',tagline:'',font:'modern',palette:suggestName('new brand'),...(localPreset?.theme?{design:structuredClone(localPreset.theme)}:{})}));
 const [source,setSource]=useState<'name'|'logo'|'manual'>(existing?'manual':'name');const [colors,setColors]=useState<[string,string]|null>(null);
 const [replay,setReplay]=useState(0);
 const [sections,setSections]=useState<MixSection[]>(()=>localPreset?[...localPreset.sections]:starterChoices(preset));
 const [featureOptions,setFeatureOptions]=useState<ExportOptions>(()=>localPreset?{...localPreset.options,destination:''}:{...defaultExportOptions});
 const featureDraft=useMemo(()=>starterProject(preset,sections,featureOptions),[preset,sections,featureOptions]);
 const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 const update=(patch:Partial<Brand>)=>setBrand(b=>({...b,...patch}));
 const setPalette=(p:Palette)=>{update({palette:p});setSource('manual');};
 async function upload(file:File|undefined){if(!file)return;setBusy(true);setError('');try{const result=await readLogo(file);setColors(result.colors);setBrand(b=>({...b,logo:result.logo,palette:paletteFrom(...result.colors,b.mode)}));setSource('logo');}catch(e){setError(e instanceof Error?e.message:'Unable to process image');}finally{setBusy(false);}}
 const theme=(mode:Brand['mode'])=>setBrand(b=>({...b,mode,palette:source==='logo'&&colors?paletteFrom(...colors,mode):source==='name'?suggestName(b.name,mode):paletteFrom(b.palette.accent,b.palette.secondary,mode)}));
 function submitBrand(){if(busy||!brand.name.trim())return;setError('');try{if(existing){const next=structuredClone(existing);const data=next.data;data.root={props:{...data.root.props,title:brand.name}};const site=next.site;if(site?.home.title===existing.brand.name)site.home.title=brand.name;for(const d of [data,...(site?[...site.pages.map(p=>p.data),site.layout]:[])])for(const item of walkTrial(d.content)){if(item.type==='Header')for(const logo of item.props.logo){if(logo.type==='Logo'&&logo.props.name===existing.brand.name)logo.props.name=brand.name;}if(item.type==='Hero'){if(item.props.eyebrow===existing.brand.name)item.props.eyebrow=brand.name;if(item.props.title===existing.brand.tagline)item.props.title=brand.tagline;}if(item.type==='Footer'&&item.props.text===existing.brand.name)item.props.text=brand.name;}assertProjectLocks(existing,next);onCreate({...next,brand,data,updated:Date.now()});}else {if(localPreset?.cataloguePin)assertPublishedPin(readCatalogue(localStorage),localPreset.cataloguePin);const p=newProject(preset,brand,sections);onCreate({...p,...(localPreset?.cataloguePin?{cataloguePin:localPreset.cataloguePin}:{}),exportOptions:effectiveStarterOptions(featureOptions,hasVisibleMenu(p))});}}catch(x){setError(x instanceof Error?x.message:'Could not create project');}}
 return <div className="setup"><button className="back" onClick={onBack}>← All templates</button><div className="setup-heading"><div><div className="eyebrow">CREATE PROJECT / {localPreset?.name??presets.find(p=>p.id===preset)?.title}</div><h1>Make it yours.</h1><p>Start with your identity. Adjust every colour and component later.</p></div><span className="pill" {...(localPreset?.cataloguePin?newFeature('0.3.2'):{})}>{localPreset?.cataloguePin?'Catalogue v'+localPreset.cataloguePin.version:'Brand setup'}</span></div>
 <div className="setup-grid"><form className="form-panel" noValidate onSubmit={e=>{e.preventDefault();submitBrand();}}>
  <section><h2>Brand identity</h2><label>Brand or website name<input required maxLength={100} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();submitBrand();}}} value={brand.name} placeholder="e.g. Copperleaf Café" onChange={e=>{const name=e.target.value;setBrand(b=>({...b,name,palette:source==='name'?suggestName(name,b.mode):b.palette}));}}/></label>
  <label>Tagline <small>Optional</small><input maxLength={180} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();submitBrand();}}} value={brand.tagline} placeholder="A short line that describes your brand" onChange={e=>update({tagline:e.target.value})}/></label>
  <label className="upload">{brand.logo?<img src={brand.logo} alt="Uploaded logo"/>:<span className="upload-icon">↥</span>}<span><b>{busy?'Processing logo…':brand.logo?'Replace logo':'Upload your logo'}</b><small>PNG, JPEG or WebP · up to 5 MB</small></span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{void upload(e.target.files?.[0]);e.target.value='';}} disabled={busy}/></label>
  {brand.logo&&<div className="inline-options"><label>Logo size <input aria-label="Logo size" type="range" min={24} max={96} value={brand.logoSize} onChange={e=>update({logoSize:Number(e.target.value)})}/></label><button type="button" className="text-button" onClick={()=>{update({logo:''});setColors(null);setSource('manual');}}>Remove logo</button></div>}
  </section>
  {!existing&&preset!=='blank'&&<section {...newFeature('0.1.0')}><h2>{preset==='mix'?'Choose your starting sections':'Starter content'}</h2>{preset==='blog'?<p className="muted">Home index, shared header/footer and one editable article at /blog/welcome. Add more articles in Pages & layout.</p>:<><p className="muted">{preset==='mix'?'Only checked sections will be created.':'Add optional editable sections to the starter.'}</p><div className="pilot-choices">{(preset==='mix'?mixSections:starterChoices(preset)).map(id=><label key={id} {...newFeature('0.1.0')}><input type="checkbox" checked={sections.includes(id)} onChange={e=>{const next=e.target.checked?[...sections,id]:sections.filter(x=>x!==id);setSections(next);if(preset==='mix'&&id==='menu'&&!e.target.checked)setFeatureOptions({...defaultExportOptions});}}/>{mixLabels[id]}</label>)}</div></>}</section>}
  {!existing&&<section {...newFeature('0.1.1')}><h2>Feature Store</h2><FeatureOptions options={featureOptions} hasMenu={hasVisibleMenu(featureDraft)} onChange={setFeatureOptions}/><FeaturePlan project={featureDraft} options={featureOptions}/><p className="muted">Configure the destination during Review & export. No paid provider is connected.</p></section>}
  <DesignPicker value={brand.design} studio={brand.designStudio} onChange={(design,designStudio)=>update({design,designStudio})} starter={preset} palette={brand.palette} layout={brand.layout} lighting={brand.lighting} motion={brand.motion} onLayout={layout=>update({layout})} onLighting={lighting=>update({lighting})} onMotion={motion=>update({motion})}/>
  <section><div className="section-title"><h2>Layout & lighting</h2><span className="pill">Independent dimensions</span></div><p className="muted">Choose layout and colour independently of your aesthetic. Original brand colours remain available.</p><label>Layout preset<select aria-label="Layout preset" value={brand.layout??''} onChange={e=>update({layout:(e.target.value||undefined) as LayoutId|undefined})}><option value="">Original layout</option>{layoutIds.map((id,i)=><option key={id} value={id}>{layoutNames[i]}</option>)}</select></label><label>Colour & lighting preset<select aria-label="Colour & lighting preset" value={brand.lighting??''} onChange={e=>update({lighting:(e.target.value||undefined) as LightingId|undefined})}><option value="">Original brand palette</option>{lightingIds.map((id,i)=><option key={id} value={id}>{colorNames[i]}</option>)}</select></label><div className="swatches">{Object.entries(resolvePalette(brand.palette,brand.lighting)).map(([key,hex])=><div key={key}><span style={{display:'block',height:28,borderRadius:6,background:hex,border:'1px solid #8885'}}/><small>{key} · {hex}</small></div>)}</div>{brand.lighting&&<p className="muted">The selected colour preset overrides the palette visually; choose Original to return to your brand colours below.</p>}</section>
  <MotionPicker value={brand.motion} onChange={motion=>update({motion})} onReplay={()=>setReplay(n=>n+1)}/>
  <section><div className="section-title"><h2>Colour system</h2><span className="pill">{source==='logo'?'From logo':source==='name'?'From name':'Custom'}</span></div><p className="muted">Suggestions are generated locally. A brand-name palette is a deterministic suggestion, not a logo search.</p><div className="inline-options"><button type="button" className="secondary" onClick={()=>{update({palette:suggestName(brand.name,brand.mode)});setSource('name');}}>Suggest from name</button>{colors&&<button type="button" className="secondary" onClick={()=>{update({palette:paletteFrom(...colors,brand.mode)});setSource('logo');}}>Use logo colours</button>}</div>
  <div className="swatches">{(['accent','secondary','background','foreground'] as const).map(k=><label key={k}><input aria-label={k+' color'} type="color" value={brand.palette[k]} onChange={e=>setPalette({...brand.palette,[k]:e.target.value})}/><b>{k}</b><small>{brand.palette[k]}</small></label>)}</div>
  {contrast(brand.palette.foreground,brand.palette.background)<4.5&&<p className="warning">Text contrast is below 4.5:1. Choose a more readable combination.</p>}
  <div className="inline-options"><label>Appearance<select value={brand.mode} onChange={e=>theme(e.target.value as Brand['mode'])}><option value="light">Light</option><option value="dark">Dark</option></select></label><label>Typography<select value={brand.font} onChange={e=>update({font:e.target.value as Brand['font']})}><option value="modern">Modern sans</option><option value="classic">Classic serif</option></select></label></div></section>
  <ContrastReview palette={resolvePalette(brand.palette,brand.lighting)}/>
  {error&&<p role="alert" className="warning">{error}</p>}<button className="primary full" type="button" onClick={submitBrand} disabled={busy||!brand.name.trim()}>{existing?'Save brand & open editor':'Create & open editor'} <span>→</span></button></form>
  <aside className="preview-panel"><div className="section-title"><h2>Live brand preview</h2><span className="pill">Auto-updated</span></div><Preview key={replay+JSON.stringify(brand.motion)} brand={brand} preset={preset}/><p className="muted">A sample layout to preview your brand. Your chosen starter will open in the editor.</p>{!existing&&<div className="pilot-plan" {...newFeature('0.1.0')}><h3>Actual starting content</h3><ul>{starter(preset,brand,sections).content.map(b=><li key={b.props.id}>{b.type}</li>)}{(preset==='blog'||preset==='mix'&&sections.includes('blog'))&&<li>Home article link + /blog/welcome post</li>}{preset==='blank'&&<li>Empty canvas</li>}{preset==='mix'&&!sections.length&&<li>Empty canvas</li>}</ul><small>All starting content is editable. Optional sections do not install paid services.</small></div>}</aside>
 </div></div>;
}
function Editor({project,onUpdate,onBack,onBrand,saveStatus,onBackup,onRetry,readLibrary,saveLibrary,readSnapshots,editSnapshots}:{project:WorkspaceProject;onUpdate:(p:WorkspaceProject)=>void;saveStatus:SaveState|undefined;onBackup:()=>void;onRetry:()=>void;onBack:()=>void;onBrand:(p:WorkspaceProject)=>void;readLibrary:()=>Promise<ReuseLibrary>;saveLibrary:(next:ReuseLibrary,expected:number)=>Promise<ReuseLibrary>;readSnapshots:(id:string)=>Promise<ProjectSnapshot[]>;editSnapshots:(p:WorkspaceProject,action:{kind:'create';name:string}|{kind:'delete'|'restore';snapshotId:string})=>Promise<{snapshots:ProjectSnapshot[];project?:WorkspaceProject}>}){
 const [workspace,setWorkspace]=useState(()=>validateProject(project));const workspaceRef=useRef(workspace);const [scope,setScope]=useState('home');const scopeRef=useRef('home');const [pagePanel,setPagePanel]=useState(false);const [mediaPanel,setMediaPanel]=useState(false);const [fontPanel,setFontPanel]=useState(false);
 const [placementOpen,setPlacementOpen]=useState(false);const [placementId,setPlacementId]=useState('');const [placementMulti,setPlacementMulti]=useState(false);const [layersOpen,setLayersOpen]=useState(false);const [reuseOpen,setReuseOpen]=useState(false);const [reuseLibrary,setReuseLibrary]=useState<ReuseLibrary>(emptyLibrary);
 const [validationError,setValidationError]=useState('');const [current,setCurrent]=useState(()=>validateTrial(project.data));const currentRef=useRef(current);const modifiedAt=useRef(project.updated);
 const past=useRef<HistoryEntry[]>([]);const future=useRef<HistoryEntry[]>([]);const [epoch,setEpoch]=useState(0);const [mountData,setMountData]=useState(()=>validateTrial(project.data));const [selected,setSelected]=useState('');
 const navKey=JSON.stringify(pageList(workspace).map(({id,path,title,description,surface})=>({id,path,title,description,surface})));
 const navPages=useMemo(()=>JSON.parse(navKey) as ReturnType<typeof pageList>,[navKey]);
 const mediaKey=JSON.stringify(workspace.media??[]);const media=useMemo(()=>JSON.parse(mediaKey) as MediaAsset[],[mediaKey]);
 const fontKey=JSON.stringify(workspace.fonts??[]);const customFonts=useMemo(()=>JSON.parse(fontKey) as FontAsset[],[fontKey]);
 const brandKey=JSON.stringify(workspace.brand);const editorBrand=useMemo(()=>JSON.parse(brandKey) as Brand,[brandKey]);
 const layerRules=layerEntries(current).filter(e=>e.block.props.hidden||e.block.props.locked).map(e=>'.'+nodeClass(e.id)+'{'+(e.block.props.hidden?'opacity:.22!important;outline:1px dashed #888!important;':'')+(e.block.props.locked?'outline:2px dashed #b7791f!important;':'')+'}').join('');
 const config=useMemo(()=>makeConfig(editorBrand,navPages,media,layerRules,undefined,navPages.find(p=>p.id===scope)?.surface,customFonts),[editorBrand,navPages,media,layerRules,scope,customFonts]);
 const [snapshotsOpen,setSnapshotsOpen]=useState(false);const [aiOpen,setAIOpen]=useState(false);const [aiSelection,setAISelection]=useState('');const [aiReceipts,setAIReceipts]=useState<AIReceipt[]>([]);const [aiSession,setAISession]=useState(0);const aiSessionRef=useRef(0);
 function resetAISession(){aiSessionRef.current++;setAISession(aiSessionRef.current);setAIReceipts([]);}
 const [exportOpen,setExportOpen]=useState(false);const [options,setOptions]=useState(()=>validateOptions(project.exportOptions));const optsRef=useRef(options);
 function changeOptions(v:ExportOptions){commit({...workspaceRef.current,exportOptions:validateOptions(v)});}
 function commit(next:WorkspaceProject,record=true,allowLockChange=false){
   const before=workspaceRef.current;
   const normalized=validateProject({...next,updated:before.updated});
   if(JSON.stringify(normalized)===JSON.stringify(before))return false;
   if(record&&!allowLockChange)assertProjectLocks(before,normalized);
   modifiedAt.current=Math.max(Date.now(),modifiedAt.current+1);
   const valid={...normalized,updated:modifiedAt.current};
   onUpdate(valid);
   if(record){pushHistory(past.current,historyEntry(before,scopeRef.current));future.current=[];}
   workspaceRef.current=valid;setWorkspace(valid);optsRef.current=validateOptions(valid.exportOptions);setOptions(optsRef.current);setValidationError('');return true;
 }
 function persist(data:TrialData){try{commit(setPageData(workspaceRef.current,scopeRef.current,data));}catch(e){setValidationError('Change rejected · '+(e instanceof Error?e.message:'invalid data'));setMountData(validateTrial(currentRef.current));setEpoch(n=>n+1);}}
 function openScope(id:string,next=workspaceRef.current){
   if(id==='layout'&&!siteOf(next).layout.content.length||id!=='layout'&&!pageList(next).some(p=>p.id===id))id='home';
   scopeRef.current=id;setScope(id);const data=validateTrial(pageData(next,id));currentRef.current=data;setCurrent(data);setMountData(data);setSelected('');setAISelection('');setEpoch(n=>n+1);
 }
 function applyPages(next:WorkspaceProject,id:string){if(next!==workspaceRef.current)commit(next);openScope(id,workspaceRef.current);}
 function publish(data:TrialData,record=true,remount=false){
   try{const valid=validateTrial(data);if(JSON.stringify(valid)===JSON.stringify(currentRef.current))return;
     commit(setPageData(workspaceRef.current,scopeRef.current,valid),record);currentRef.current=valid;setCurrent(valid);
     if(remount){setMountData(validateTrial(valid));setEpoch(n=>n+1);}
   }catch(e){setValidationError('Change rejected · '+(e instanceof Error?e.message:'invalid data'));setMountData(validateTrial(currentRef.current));setEpoch(n=>n+1);}
 }
 function history(dir:'undo'|'redo'){
   const from=dir==='undo'?past:future,to=dir==='undo'?future:past;const next=from.current.at(-1);if(!next)return;
   try{const previous=historyEntry(workspaceRef.current,scopeRef.current);commit(next.project,false);from.current.pop();pushHistory(to.current,previous);openScope(next.scope,workspaceRef.current);}
   catch(e){setValidationError(storageMessage(e));}
 }
 function applyAISuggestions(raw:string,token:string,approved:number[]){
   if(saveStatus?.kind==='saving'||saveStatus?.kind==='error')throw Error('Wait for the draft to save successfully before applying suggestions.');
   const before=workspaceRef.current;
   const result=prepareSuggestionApplication(before,raw,aiReceipts,token,approved);
   if(!canRecordHistory(before)||!canRecordHistory(result.project))throw Error('This project exceeds the undo history budget. No suggestions were applied.');
   if(!commit(result.project))throw Error('There are no changes to apply.');
   openScope(scopeRef.current,workspaceRef.current);
   return result.count;
 }
 function changeParagraphStyles(styles:import('../../../packages/design/index.ts').NamedParagraphStyle[]){commit({...workspaceRef.current,paragraphStyles:styles});}
 function changeFonts(assets:FontAsset[]){commit({...workspaceRef.current,fonts:assets});}
 function changeMedia(assets:MediaAsset[]){commit({...workspaceRef.current,media:assets});}
 function insertMedia(id:string,assetId:string,alt:string,decorative:boolean){const before=workspaceRef.current;if(!pageList(before).some(p=>p.id===id))throw new Error('Choose an existing regular page.');if(!before.media?.some(a=>a.id===assetId))throw new Error('Image is not in the project media library.');const data=pageData(before,id);const next:TrialData={...data,content:[...data.content,{type:'Image',props:{id:'image-'+crypto.randomUUID(),...defaultImage,assetId,alt,decorative}}]};commit(setPageData(before,id,next));openScope(id,workspaceRef.current);}
 async function openReuse(){try{setReuseLibrary(await readLibrary());setReuseOpen(true);}catch(e){setValidationError(storageMessage(e));}}
 async function saveReuse(next:ReuseLibrary){setReuseLibrary(await saveLibrary(next,reuseLibrary.revision));}
 function applyLayers(data:TrialData,lockToggle=false){commit(setPageData(workspaceRef.current,scopeRef.current,data),true,lockToggle);openScope(scopeRef.current,workspaceRef.current);}
 function applyReuse(next:WorkspaceProject){commit(next);openScope(scopeRef.current,workspaceRef.current);}
 const snapshotLoader=useCallback(()=>readSnapshots(project.id),[readSnapshots,project.id]);
 async function snapshotAction(action:{kind:'create';name:string}|{kind:'delete'|'restore';snapshotId:string}){
   const before=workspaceRef.current,result=await editSnapshots(before,action);
   if(result.project){const next=result.project;pushHistory(past.current,historyEntry(before,scopeRef.current));future.current=[];modifiedAt.current=next.updated;workspaceRef.current=next;setWorkspace(next);optsRef.current=validateOptions(next.exportOptions);setOptions(optsRef.current);setValidationError('');openScope(scopeRef.current,next);setSnapshotsOpen(false);}
   return result.snapshots;
 }
 const choices=moveChoices(current);
 const [clipboard,setClipboard]=useState<ElementClipboard|null>(null);
 const blocked=exportOpen||pagePanel||mediaPanel||reuseOpen||layersOpen||placementOpen||snapshotsOpen||aiOpen;
 const navigation=<> <div className="workspace-nav" aria-label="Workspace navigation" {...newFeature("0.0.24","0.0.34","0.0.38","0.1.0","0.1.2","0.1.3","0.1.4")}><label>Editing <select aria-label="Active page" value={scope} onChange={e=>openScope(e.target.value)}>{pageList(workspace).map(p=><option key={p.id} value={p.id}>{p.title} · {p.path}</option>)}{siteOf(workspace).layout.content.length>0&&<option value="layout">Shared header & footer</option>}</select></label><button className="secondary" {...newFeature("0.0.24","0.0.34","0.1.0","0.1.2")} onClick={()=>setPagePanel(true)}>Pages & layout</button><button className="secondary" {...newFeature("0.0.24","0.1.3")} onClick={()=>setMediaPanel(true)}>Media library</button><button className="secondary" {...newFeature("0.0.38")} onClick={()=>setFontPanel(true)}>Font library</button><button className="secondary" {...newFeature("0.0.24")} onClick={()=>void openReuse()}>Reusable library</button><button className="secondary" {...newFeature("0.0.24")} onClick={()=>setLayersOpen(true)}>Layers & layout</button><button className="secondary" {...newFeature("0.1.4")} onClick={()=>setSnapshotsOpen(true)}>◷ Version history</button><button className="secondary" {...newFeature("0.0.24","0.0.32","0.0.33")} onClick={()=>{setPlacementId('');setPlacementMulti(false);setPlacementOpen(true);}}>Free positioning</button><span className="muted">{scope==='layout'?'Changes apply to all pages':siteOf(workspace).layout.content.length?'Shared layout appears in generated preview':'Page components'}</span></div><div className="workspace-order"><label>Move component <select aria-label="Move component" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a component</option>{choices.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label><button disabled={!selected} onClick={()=>publish(moveSibling(currentRef.current,selected,-1),true,true)}>↑ Move up</button><button disabled={!selected} onClick={()=>publish(moveSibling(currentRef.current,selected,1),true,true)}>↓ Move down</button></div></>;
 return <div className="app-shell"><div inert={blocked||fontPanel}><div className="topline"><button className="editor-back" onClick={onBack}>← Projects</button><button className="editor-back" onClick={()=>onBrand(workspaceRef.current)}>Brand settings</button><div className="brand"><Mark/><div><strong>{projectLabel(workspace)}</strong><span className="subtitle">Visual workspace</span></div></div><div className="editor-history"><button onClick={()=>history('undo')} disabled={!past.current.length}>↶ Undo</button><button onClick={()=>history('redo')} disabled={!future.current.length}>↷ Redo</button></div><button className="secondary" title="Prepare redacted AI context" {...newFeature("0.2.0","0.2.1","0.2.2","0.2.3","0.2.4")} onClick={()=>setAIOpen(true)}>AI context</button><button className="export-button" {...newFeature("0.1.2","0.1.3","0.1.4","0.1.5")} onClick={()=>setExportOpen(true)}>Review & export</button><div role="status" className="status">{validationError||saveStatus?.message||'Draft saved locally'}</div></div>
 {saveStatus?.kind==='error'&&<div className="storage-alert" role="alert"><span>{saveStatus.message} Your current edits are still in this session.</span><button className="secondary" onClick={onRetry}>Retry save</button><button className="secondary" onClick={onBackup}>Download backup</button></div>}

 <ChromeContext.Provider value={{media:workspace.media??[],fonts:customFonts,paragraphStyles:workspace.paragraphStyles??[],changeParagraphStyles,openFonts:()=>setFontPanel(true),navigation,clipboard,setClipboard,setAISelection,blocked,shared:scope==='layout',undo:()=>history('undo'),redo:()=>history('redo'),canUndo:!!past.current.length,canRedo:!!future.current.length,lock:id=>applyLayers(changeLock(currentRef.current,id),true),openPosition:(id,multi=false)=>{setPlacementId(id);setPlacementMulti(multi);setPlacementOpen(true);},scope,save:persist}}><Puck key={epoch} config={config} data={mountData} onChange={d=>publish(d as TrialData)} onPublish={d=>persist(validateTrial(d))} headerTitle={editorBrand.name} headerPath={scope==='layout'?'Shared layout':pageList(workspace).find(p=>p.id===scope)?.path??'/'} height="calc(100vh - 68px)" viewports={[{width:390,height:'auto',label:'Mobile'},{width:768,height:'auto',label:'Tablet'},{width:1440,height:'auto',label:'Desktop'}]} overrides={toolboxOverrides}/></ChromeContext.Provider></div>
 {aiOpen&&<div className="pages-overlay"><AIContextPanel key={aiSession} project={workspace} sessionReset={aiSession>0} onReset={resetAISession} activePage={scope} initialSelection={aiSelection} saved={saveStatus?.kind!=='saving'&&saveStatus?.kind!=='error'} receipts={aiReceipts} onApply={applyAISuggestions} onReceipt={receipt=>{if(aiSessionRef.current===aiSession)setAIReceipts(previous=>rememberAIReceipt(previous,receipt));}} onClose={()=>setAIOpen(false)}/></div>}
 {snapshotsOpen&&<div className="pages-overlay"><SnapshotPanel project={workspace} onLoad={snapshotLoader} onAction={snapshotAction} onClose={()=>setSnapshotsOpen(false)}/></div>}
 {exportOpen&&<ExportPanel project={workspace} options={options} onChange={changeOptions} onClose={()=>setExportOpen(false)}/> }
 {fontPanel&&<div className="pages-overlay"><FontPanel project={workspace} onChange={changeFonts} onClose={()=>setFontPanel(false)}/></div>}
 {mediaPanel&&<div className="pages-overlay"><MediaPanel project={workspace} activePage={scope} onChange={changeMedia} onInsert={insertMedia} onClose={()=>setMediaPanel(false)}/></div>}
 {placementOpen&&<div className="pages-overlay"><PlacementPanel initialId={placementId} initialMulti={placementMulti} onUndo={()=>history('undo')} onRedo={()=>history('redo')} canUndo={!!past.current.length} canRedo={!!future.current.length} project={workspace} data={current} scope={scope} onApply={applyLayers} onClose={()=>setPlacementOpen(false)}/></div>}
 {layersOpen&&<div className="pages-overlay"><LayerPanel data={current} canGroupHere={scope!=='layout'} onApply={applyLayers} onClose={()=>setLayersOpen(false)}/></div>}
 {reuseOpen&&<div className="pages-overlay"><ReusePanel project={workspace} scope={scope} library={reuseLibrary} onSave={saveReuse} onApply={applyReuse} onClose={()=>setReuseOpen(false)}/></div>}
 {pagePanel&&<div className="pages-overlay"><PagePanel project={workspace} onApply={applyPages} onClose={()=>setPagePanel(false)}/></div>}
 </div>;
}
type SaveState={kind:'saving'|'saved'|'error';message:string};
function App(){
 const [projects,setProjects]=useState<WorkspaceProject[]>([]);const projectsRef=useRef<WorkspaceProject[]>([]);
 const [states,setStates]=useState<Record<string,SaveState>>({});const statesRef=useRef<Record<string,SaveState>>({});
 const [ready,setReady]=useState(false);const [storageError,setStorageError]=useState('');const [notice,setNotice]=useState('');const [error,setError]=useState('');
 const storeRef=useRef<WorkspaceStore|null>(null);const versions=useRef(new Map<string,number>());const queue=useRef(Promise.resolve());
 const [working,setWorking]=useState(false);const [active,setActive]=useState<WorkspaceProject|null>(null);const [editingBrand,setEditingBrand]=useState<WorkspaceProject|null>(null);const [preset,setPreset]=useState<Preset|null>(null);const [query,setQuery]=useState('');const [section,setSection]=useState<'overview'|'catalogue'|'admin'|'reference'|'tenant'>('overview');
 const [adminCatalogue,setAdminCatalogue]=useState(loadCatalogue);
 const [localPreset,setLocalPreset]=useState<LocalPreset|undefined>();
 const [confirmDelete,setConfirmDelete]=useState<string|null>(null);const [manage,setManage]=useState<{id:string;kind:'duplicate'|'rename'}|null>(null);const [renameValue,setRenameValue]=useState('');const [showArchived,setShowArchived]=useState(false);
 function setList(next:WorkspaceProject[]){projectsRef.current=next;setProjects(next);}
 function status(id:string,state:SaveState){const next={...statesRef.current,[id]:state};statesRef.current=next;setStates(next);}
 useEffect(()=>{
   let live=true;let opened:WorkspaceStore|undefined;
   void openWorkspace().then(result=>{
     opened=result.store;if(!live){opened.close();return;}
     storeRef.current=opened;versions.current=new Map(result.projects.map(p=>[p.id,p.updated]));setList(result.projects);
     if(result.migrated)setNotice('Migrated '+result.migrated+' existing draft'+(result.migrated===1?'':'s')+' to IndexedDB. Original recovery data is unchanged.');
   }).catch(e=>{if(!live)return;setStorageError(storageMessage(e));try{const legacy=loadProjects();setList(legacy);for(const p of legacy)status(p.id,{kind:'error',message:'Storage unavailable · legacy recovery copy'});}catch{/* raw recovery remains available */}}).finally(()=>{if(live)setReady(true);});
   return ()=>{live=false;opened?.close();};
 },[]);
 useEffect(()=>{const warn=(e:BeforeUnloadEvent)=>{if(Object.values(statesRef.current).some(s=>s.kind!=='saved')){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',warn);return ()=>window.removeEventListener('beforeunload',warn);},[]);
 function enqueue(p:WorkspaceProject){
   status(p.id,{kind:'saving',message:'Saving draft…'});
   queue.current=queue.current.then(async()=>{
     try{
       if(!storeRef.current)throw new Error('IndexedDB unavailable. Download a backup before closing.');
       await storeRef.current.save(p,versions.current.get(p.id)??null);versions.current.set(p.id,p.updated);
       if(projectsRef.current.find(x=>x.id===p.id)?.updated===p.updated)status(p.id,{kind:'saved',message:'Draft saved locally'});
     }catch(e){if(projectsRef.current.find(x=>x.id===p.id)?.updated===p.updated)status(p.id,{kind:'error',message:storageMessage(e)});}
   });
 }
 function save(input:WorkspaceProject){
   const prior=projectsRef.current.find(p=>p.id===input.id);
   const p=validateProject({...input,updated:Math.max(input.updated,(prior?.updated??-1)+1)});
   if(!prior&&projectsRef.current.length>=500)throw new Error('Workspace can hold up to 500 projects.');
   setList([p,...projectsRef.current.filter(x=>x.id!==p.id)]);enqueue(p);return p;
 }
 function create(p:WorkspaceProject){const saved=save(p);setActive(saved);setPreset(null);setLocalPreset(undefined);setEditingBrand(null);setError('');}
 async function importFile(file:File|undefined){if(!file)return;try{if(file.size>12_000_000)throw new Error('Project JSON must be under 12 MB.');create(fromPortable(JSON.parse(await file.text())));}catch(e){setError(e instanceof Error?e.message:'Project import failed');}}
 async function importSource(file:File|undefined){if(!file)return;setError('');try{if(file.size>24_000_000)throw new Error('Source ZIP must be under 24 MB.');const p=await readSourceArchive(new Uint8Array(await file.arrayBuffer()));create({...copyProject(p),archived:false});}catch(e){setError(storageMessage(e));}}
 function backup(only?:WorkspaceProject){try{const payload=JSON.stringify(makeBackup(only?[only]:projectsRef.current));if(new TextEncoder().encode(payload).length>backupLimit)throw new Error('Workspace backup exceeds 50 MB. Download individual project backups instead.');download(only?'mwb-project-backup.json':'mwb-workspace-backup.json',payload,'application/json');setNotice('Workspace backup prepared. Keep it in a safe place.');}catch(e){setError(storageMessage(e));}}
 async function recover(){try{download('mwb-raw-recovery.json',JSON.stringify(await rawRecovery(),null,2),'application/json');}catch(e){setError(storageMessage(e));}}
 async function restore(file:File|undefined){
   if(!file)return;setWorking(true);setError('');
   try{
     if(file.size>backupLimit)throw new Error('Workspace backup must be under 50 MB.');
     const incoming=parseBackup(JSON.parse(await file.text()));
     if(!storeRef.current)throw new Error('IndexedDB unavailable. Keep your backup file and retry after restoring browser storage.');
     await queue.current;
     if(projectsRef.current.length+incoming.length>500)throw new Error('Workspace can hold up to 500 projects.');
     const copies=await storeRef.current.addCopies(incoming);for(const p of copies)versions.current.set(p.id,p.updated);
     setList([...copies,...projectsRef.current]);setNotice('Restored '+copies.length+' project'+(copies.length===1?'':'s')+' as independent copies. Existing drafts were not overwritten.');
   }catch(e){setError(storageMessage(e));}finally{setWorking(false);}
 }
 function duplicate(p:WorkspaceProject,full:boolean){try{save(full?{...copyProject(p),archived:false}:cloneStructure(p));setNotice(full?'Project duplicated as an independent draft.':'Structure-only project cloned. Source identity and private content were excluded.');setManage(null);}catch(e){setError(storageMessage(e));}}
 async function updateMetadata(p:WorkspaceProject,next:WorkspaceProject,message:string){
   setWorking(true);setError('');
   try{await queue.current;if(!storeRef.current)throw new Error('Storage unavailable. Back up this project first.');const version=versions.current.get(p.id);if(version===undefined||version!==p.updated)throw new Error('Save or recover outstanding changes before changing project metadata.');const value=validateProject({...next,updated:Math.max(Date.now(),p.updated+1)});await storeRef.current.save(value,version);versions.current.set(p.id,value.updated);setList(projectsRef.current.map(x=>x.id===p.id?value:x));status(p.id,{kind:'saved',message:'Draft saved locally'});setNotice(message);setManage(null);}
   catch(e){setError(storageMessage(e));}finally{setWorking(false);}
 }
 function archive(p:WorkspaceProject,archived:boolean){void updateMetadata(p,{...p,archived},archived?'Project archived. You can restore it from Archived projects.':'Project restored to active projects.');}
 function rename(p:WorkspaceProject){try{void updateMetadata(p,renameProject(p,renameValue),'Project renamed. Website branding is unchanged.');}catch(e){setError(storageMessage(e));}}
 async function remove(p:WorkspaceProject){
   setWorking(true);setError('');
   try{
     await queue.current;
     const version=versions.current.get(p.id);
     if(version!==undefined){if(!storeRef.current)throw new Error('Storage unavailable');await storeRef.current.remove(p.id,version);versions.current.delete(p.id);}
     setList(projectsRef.current.filter(x=>x.id!==p.id));const next={...statesRef.current};delete next[p.id];statesRef.current=next;setStates(next);setNotice('Project removed.');
   }catch(e){setError(storageMessage(e));}finally{setConfirmDelete(null);setWorking(false);}
 }
 function retry(p:WorkspaceProject){const latest=projectsRef.current.find(x=>x.id===p.id);if(latest)enqueue(latest);}
 function demo(){try{create({...newProject('cafe',defaultBrand),data:validateTrial(sample)});}catch(e){setError(storageMessage(e));}}
 const readSnapshots=useCallback((id:string)=>storeRef.current?storeRef.current.readSnapshots(id):Promise.reject(new Error('Local storage unavailable')) ,[]);
 async function editSnapshots(p:WorkspaceProject,action:{kind:'create';name:string}|{kind:'delete'|'restore';snapshotId:string}){
   await queue.current;const store=storeRef.current;if(!store||versions.current.get(p.id)!==p.updated)throw new Error('Save or recover outstanding changes before using snapshots.');
   const result=await store.editSnapshots(p.id,p.updated,action);
   if(result.project){const value=result.project;versions.current.set(p.id,value.updated);setList(projectsRef.current.map(x=>x.id===p.id?value:x));status(p.id,{kind:'saved',message:'Draft saved locally'});}
   return result;
 }
 async function readCatalogueReferences(){
   await queue.current;const store=storeRef.current;if(!store)throw Error('Workspace storage unavailable. Reference protection is active.');
   const persisted=await store.catalogueReferences(),memory=referencesForProjects(projectsRef.current);
   return [...new Map([...persisted,...memory].map(r=>[r.kind+':'+r.projectId+':'+(r.snapshotId??'')+':'+r.pin.id+':'+r.pin.version,r])).values()];
 }
 async function removeDraft(pin:CataloguePin){
   const refs=await readCatalogueReferences();
   const rows=removeCatalogueDraft(localStorage,adminCatalogue.rows,pin,refs);setAdminCatalogue({rows,error:''});return recordAudit({action:'remove-draft',target:pin.id,version:pin.version});
 }
 async function migrateCatalogue(source:WorkspaceProject,target:CataloguePin,choices:MigrationChoices){
   await queue.current;const store=storeRef.current;if(!store)throw Error('Workspace storage unavailable.');
   const current=projectsRef.current.find(p=>p.id===source.id);
   if(!current||current.updated!==source.updated||versions.current.get(source.id)!==source.updated)throw Error('Project changed or has unsaved edits. Refresh the migration report.');
   const rows=readCatalogue(localStorage);
   if(JSON.stringify(rows)!==JSON.stringify(adminCatalogue.rows))throw Error('Catalogue changed. Reopen administration and review again.');
   const {candidate}=planCatalogueMigration(rows,current,target,choices);
   const copy=await store.addMigrationCopy(source.id,source.updated,{...candidate,projectName:((source.projectName??source.brand.name).slice(0,75)+' · migrated v'+target.version)});
   versions.current.set(copy.id,copy.updated);setList([copy,...projectsRef.current]);status(copy.id,{kind:'saved',message:'Draft saved locally'});return recordAudit({action:'migrate-copy',target:target.id,version:target.version,sourceVersion:source.cataloguePin!.version});
 }
 const visibleProjects=projects.filter(p=>!!p.archived===showArchived);
 if(!ready)return <main className="storage-loading"><Mark/><h1>Opening your workspace…</h1><p>Checking local projects and migrating older drafts.</p></main>;
 if(active)return <Editor key={active.id} project={active} onUpdate={save} saveStatus={states[active.id]} onRetry={()=>retry(active)} onBackup={()=>backup()} onBack={()=>setActive(null)} onBrand={p=>{setEditingBrand(p);setLocalPreset(undefined);setPreset(p.preset);setActive(null);}} readSnapshots={readSnapshots} editSnapshots={editSnapshots} readLibrary={()=>storeRef.current?storeRef.current.readLibrary():Promise.reject(new Error("Local storage unavailable"))} saveLibrary={(next,expected)=>storeRef.current?storeRef.current.saveLibrary(next,expected):Promise.reject(new Error("Local storage unavailable"))}/>;
 return <div className="dashboard"><aside className="sidebar"><div className="side-brand"><Mark/><div><b>Master</b><span>Website Builder</span></div></div><div className="side-workspace">WORKSPACE</div><button className={section==='overview'?'nav active':'nav'} onClick={()=>{setSection('overview');setPreset(null);setLocalPreset(undefined);setEditingBrand(null);}}>▦ <span>Overview</span></button><button className={section==='catalogue'?'nav active':'nav'} {...newFeature('0.3.0','0.3.2')} onClick={()=>{setAdminCatalogue(loadCatalogue());setSection('catalogue');setPreset(null);setLocalPreset(undefined);setEditingBrand(null);}}>▤ <span>Website catalogue</span></button><button className={section==='admin'?'nav active':'nav'} {...newFeature('0.3.0','0.3.1','0.3.2','0.3.3','0.3.4')} onClick={()=>{setAdminCatalogue(loadCatalogue());setSection('admin');setPreset(null);setLocalPreset(undefined);setEditingBrand(null);}}>⚙ <span>Catalogue admin</span></button><button className={section==='reference'?'nav active':'nav'} {...newFeature('0.4.0','0.4.1','0.4.2','0.4.3','0.4.4')} onClick={()=>{setSection('reference');setPreset(null);setLocalPreset(undefined);setEditingBrand(null);}}>⌕ <span>Reference Lab</span></button><button className={section==='tenant'?'nav active':'nav'} {...newFeature('0.5.0')} onClick={()=>{setSection('tenant');setPreset(null);setLocalPreset(undefined);setEditingBrand(null);}}>◈ <span>Tenant access lab</span></button><button className="nav" {...newFeature('0.1.1')} onClick={()=>{setSection('overview');setPreset(null);setLocalPreset(undefined);setEditingBrand(null);setTimeout(()=>document.getElementById('feature-store')?.scrollIntoView({behavior:'smooth'}),0);}}>⊞ <span>Feature Store & presets</span></button><button className="nav" onClick={()=>{setSection('overview');setPreset(null);setLocalPreset(undefined);setEditingBrand(null);setTimeout(()=>document.getElementById('projects')?.scrollIntoView({behavior:'smooth'}),0);}}>▣ <span>My projects</span></button><div className="sidebar-bottom"><span className="online-dot"/> Local workspace<small>v{appVersion} · Drafts stay on this device</small></div></aside>
 <main className="dashboard-main"><header className="dashboard-header"><span>Workspace <b>/ {preset?'New project':section==='catalogue'?'Catalogue':section==='admin'?'Administration':section==='reference'?'Reference Lab':section==='tenant'?'Tenant access lab':'Overview'}</b></span><span className="local-pill"><i/> {storageError?"Memory only":"IndexedDB · Local-first"}</span></header><div className="dashboard-content">
 {storageError&&<div className="storage-alert" role="alert"><span>Storage unavailable: {storageError} New edits remain in memory until backed up.</span><button className="secondary" onClick={()=>void recover()}>Download raw recovery data</button></div>}
 {error&&<p className="warning" role="alert">{error}</p>}
 {notice&&<p className="storage-notice" role="status">{notice}</p>}
 {preset?<Setup key={localPreset?.id??preset} preset={preset} localPreset={localPreset} existing={editingBrand??undefined} onBack={()=>{setPreset(null);setLocalPreset(undefined);setEditingBrand(null);}} onCreate={create}/>:section==='reference'?<ReferenceLab onCreate={create}/>:section==='tenant'?<TenantLab/>:section==='admin'?<AdminCatalogue rows={adminCatalogue.rows} error={adminCatalogue.error} onSave={rows=>setAdminCatalogue({rows,error:''})} impactActions={{projects,readReferences:readCatalogueReferences,removeDraft,migrate:migrateCatalogue}}/>:<>
 <div className="welcome"><div><div className="eyebrow">YOUR WEBSITE STUDIO</div><h1>Build something<br/>worth visiting.</h1><p>Choose a starting point, bring your brand, and make it your own.</p><div className="home-actions"><button className="primary" onClick={()=>setPreset('blank')}>+ New blank project</button><label className="secondary import-button">Import project JSON<input aria-label="Import project JSON" type="file" accept="application/json,.json" onChange={e=>{void importFile(e.target.files?.[0]);e.target.value='';}}/></label><label className="secondary import-button" {...newFeature("0.1.4")}>Import source ZIP<input aria-label="Import source ZIP" type="file" accept=".zip,application/zip" onChange={e=>{void importSource(e.target.files?.[0]);e.target.value='';}}/></label></div></div><div className="hero-art" aria-hidden="true"><div className="art-window"><div className="art-bar"><i/><i/><i/></div><div className="art-content"><div className="art-copy"><i/><b/><b/><span/></div><div className="art-image"><div/><div/></div></div><div className="art-row"><i/><i/><i/></div></div><div className="art-float"><i/><i/><i/><i/></div></div></div>
 {section==='overview'&&<section id="projects" className="home-section"><div className="section-title"><h2>{showArchived?'Archived projects':'Your projects'}</h2><span className="muted">{visibleProjects.length} project{visibleProjects.length===1?'':'s'}</span></div><div className="project-filter"><button className={!showArchived?'primary':'secondary'} aria-pressed={!showArchived} onClick={()=>{setShowArchived(false);setManage(null);setConfirmDelete(null);}}>Active projects</button><button className={showArchived?'primary':'secondary'} aria-pressed={showArchived} onClick={()=>{setShowArchived(true);setManage(null);setConfirmDelete(null);}}>Archived projects</button></div><div className="workspace-tools"><div><strong>Workspace backup</strong><p className="muted">Save all drafts, including brand assets and incomplete export settings. Reusable library has its own backup. Restore creates new copies.</p></div><div className="home-actions"><button className="secondary" onClick={()=>backup()} disabled={!projects.length||working}>Download workspace backup</button><label className="secondary import-button">Restore workspace backup<input aria-label="Restore workspace backup" type="file" accept="application/json,.json" disabled={working} onChange={e=>{void restore(e.target.files?.[0]);e.target.value='';}}/></label></div></div>{visibleProjects.length?<div className="project-grid">{visibleProjects.map(p=><div key={p.id} className="project-tile"><button className="project-card" disabled={working||!!p.archived} onClick={()=>setActive(p)}><span className="project-cover" style={{background:p.brand.palette.background,color:p.brand.palette.accent}}>{p.brand.logo?<img src={p.brand.logo} alt=""/>:<strong>{p.brand.name.slice(0,2).toUpperCase()}</strong>}</span><span><b>{projectLabel(p)}</b><small>{presets.find(x=>x.id===p.preset)?.title} · {p.archived?'Archived':'Local draft'}</small>{p.cataloguePin&&<small {...newFeature('0.3.2')}>Catalogue revision v{p.cataloguePin.version}</small>}<small className={states[p.id]?.kind==='error'?'unsaved':''}>{states[p.id]?.message||'Saved on device'}</small>{versions.current.has(p.id)&&<small title={'Saved revision '+versions.current.get(p.id)}>Last saved {new Date(versions.current.get(p.id)!).toLocaleString()}</small>}</span><span>→</span></button><div className="project-actions">{!p.archived&&<><button disabled={working} onClick={()=>{setManage({id:p.id,kind:'duplicate'});setConfirmDelete(null);}} aria-label={'Duplicate '+projectLabel(p)}>Duplicate</button><button disabled={working} onClick={()=>{setManage({id:p.id,kind:'rename'});setRenameValue(projectLabel(p));setConfirmDelete(null);}} aria-label={'Rename '+projectLabel(p)}>Rename</button></>}<button disabled={working} onClick={()=>backup(p)} aria-label={'Backup '+projectLabel(p)}>Backup</button>{states[p.id]?.kind==='error'&&<button disabled={working} onClick={()=>retry(p)}>Retry save</button>}<button disabled={working} onClick={()=>archive(p,!p.archived)} aria-label={(p.archived?'Restore ':'Archive ')+projectLabel(p)}>{p.archived?'Restore':'Archive'}</button><button disabled={working} onClick={()=>{setConfirmDelete(p.id);setManage(null);}} aria-label={'Delete '+projectLabel(p)}>Delete</button></div>{manage?.id===p.id&&<div className="delete-confirm">{manage.kind==='duplicate'?<><p>Clone structure and visual style without source text, identity, images or contact data. Full duplication includes private content.</p><button className="primary" onClick={()=>duplicate(p,false)} disabled={working}>Clone structure only</button><button className="secondary" onClick={()=>duplicate(p,true)} disabled={working}>Confirm full copy</button></>:<><label>Project name<input aria-label="Project name" value={renameValue} maxLength={100} onChange={e=>setRenameValue(e.target.value)}/></label><button className="primary" disabled={working||!renameValue.trim()} onClick={()=>rename(p)}>Save project name</button></>}<button className="secondary" onClick={()=>setManage(null)} disabled={working}>Cancel</button></div>}{confirmDelete===p.id&&<div className="delete-confirm"><p>Permanently remove this draft? Archive instead if you may need it later. Download a backup first if needed.</p><button className="secondary" onClick={()=>setConfirmDelete(null)}>Cancel</button><button className="danger" disabled={working} onClick={()=>void remove(p)}>Confirm delete</button></div>}</div>)}</div>:<div className="empty"><div><b>{showArchived?'No archived projects':'No projects yet'}</b><p>{showArchived?'Archived projects will appear here.':'Try the editable café sample or create a project below.'}</p></div>{!showArchived&&<button className="secondary" onClick={demo}>Open sample project</button>}</div>}</section>}
 <section className="home-section" {...newFeature("0.1.0")}><div className="section-title"><div><h2>Choose a starting point</h2><p className="muted">Available visual starters</p></div><input className="search" aria-label="Search website types" placeholder="Search website types…" value={query} onChange={e=>setQuery(e.target.value)}/></div>
 <div className="template-grid">{presets.filter(p=>(p.title+' '+p.desc+' '+p.tags.join(' ')).toLowerCase().includes(query.toLowerCase())).map(p=><button key={p.id} className="template-card" {...newFeature("0.1.0")} onClick={()=>setPreset(p.id)}><div className={'template-art '+p.symbol}><span/><span/><span/><i/></div><div className="template-body"><div className="section-title"><b>{p.title}</b><span>↗</span></div><p>{p.desc}</p><div className="tags">{p.tags.map(t=><span key={t}>{t}</span>)}</div></div></button>)}</div>
 </section> <LocalPresetStore onUse={p=>{setLocalPreset(p);setPreset('mix');}}/>
 <CatalogueStarters rows={adminCatalogue.rows} query={query} onUse={p=>{setLocalPreset(p);setPreset('mix');}}/><section className="home-section"><div className="section-title catalogue-heading"><h2>Full catalogue</h2><span className="muted">Categories without a local starter are planned</span></div><div className="catalogue-grid">{catalogueCategories(adminCatalogue.rows).filter(c=>c.toLowerCase().includes(query.toLowerCase())).map(c=><div key={c} className="catalogue-item">{c}<span>{publishedCatalogue(adminCatalogue.rows).some(r=>r.category===c)?'Local starter available':'Planned'}</span></div>)}</div></section></>}
 </div></main></div>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
