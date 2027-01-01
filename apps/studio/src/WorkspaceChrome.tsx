import {defaultImage,defaultImageEdit,makeMask,maskClip,maskKinds,maskNames,type MaskKind} from '../../../packages/media/index.ts';
import {createContext,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {DrawingPanel} from './DrawingPanel.tsx';
import {TextBoxPanel} from './TextBoxPanel.tsx';
import {addTextBox,type TextBoxOptions} from './textBox.ts';
import {makeDrawing,type DrawingSettings} from '../../../packages/design/index.ts';
import {ChartPanel} from './ChartPanel.tsx';
import {ToolIcon} from './ToolIcon.tsx';
import {makeChart,chartKinds,chartNames,shapeSvg,type ChartKind,type ChartSettings} from '../../../packages/design/index.ts';
import {TablePanel} from './TablePanel.tsx';
import {createPortal} from 'react-dom';
import {createUsePuck,useGetPuck,type Config} from '@puckeditor/core';
import {layerEntries,groupSelection,ungroup,placementStack,updatePlacement,toggleLayer,assertLocked,supportsFloat} from './layers.ts';
import {moveSibling} from './projects.ts';
import {editable,compatible,applyToolbox,commandInfo,commandIds,commandValue,resetTextStyle,type CommandId} from './toolbox.ts';
import {copyElements,deleteElements,duplicateElements,pasteElements,pasteAppearance,groupCandidates,textClipboard,type ElementClipboard} from './editorCommands.ts';
import {makeTable,makeShape,basicShapeKinds,advancedShapeKinds,isLineShape,shapeNames,type ShapeKind,defaultPlacement,withWrap,wrapModes,wrapLabels,type WrapMode} from '../../../packages/design/index.ts';
import {isReleasePreview,newFeature} from './releasePreview.ts';
import {validateTrial,type TrialData,type TrialProps} from './trial.ts';
const useEditor=createUsePuck<Config<TrialProps>>();
type Chrome={paragraphStyles:import('../../../packages/design/index.ts').NamedParagraphStyle[];changeParagraphStyles:(styles:import('../../../packages/design/index.ts').NamedParagraphStyle[])=>void;fonts:import('../../../packages/design/index.ts').FontAsset[];openFonts:()=>void;media:import('../../../packages/media/index.ts').MediaAsset[];navigation:ReactNode;clipboard:ElementClipboard|null;setClipboard:(c:ElementClipboard)=>void;setAISelection:(id:string)=>void;blocked:boolean;shared:boolean;undo:()=>void;redo:()=>void;canUndo:boolean;canRedo:boolean;lock:(id:string)=>void;openPosition:(id:string,multi?:boolean)=>void;scope:string;save:(d:TrialData)=>void};
export const ChromeContext=createContext<Chrome|null>(null);
function useChrome(){const c=useContext(ChromeContext);if(!c)throw Error('Editor navigation unavailable');return c;}
export function WorkspaceDrawer({children}:{children:ReactNode}){const {navigation}=useChrome();const plugin=useEditor(s=>s.appState.ui.plugin.current);return <>{(!plugin||plugin==='blocks')&&navigation}{children}</>;}
export function WorkspaceOutline({children}:{children:ReactNode}){const {navigation}=useChrome();const plugin=useEditor(s=>s.appState.ui.plugin.current);return <>{plugin==='outline'&&navigation}{children}</>;}
type ContextRequest={id:string|null;x:number;y:number};
const contextEvent='mwb-editor-context',keyEvent='mwb-editor-key';
const editableTarget=(target:EventTarget|null)=>!!(target as Element|null)?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]');
function componentId(target:EventTarget|null){
 const el=(target as Element|null)?.closest?.('[data-puck-component]');return el?.getAttribute('data-puck-component')??null;
}
function requestFromFrame(doc:Document,target:EventTarget|null,x:number,y:number){
 const r=doc.defaultView?.frameElement?.getBoundingClientRect();window.dispatchEvent(new CustomEvent<ContextRequest>(contextEvent,{detail:{id:componentId(target),x:x+(r?.left??0),y:y+(r?.top??0)}}));
}
export function CanvasContextBridge({children,document:doc}:{children:ReactNode;document?:Document}){
 const {blocked}=useChrome();
 useEffect(()=>{
  if(!doc||blocked)return;
  let timer:ReturnType<typeof setTimeout>|undefined;let start:{x:number;y:number}|undefined;
  const cancel=()=>{if(timer)clearTimeout(timer);timer=undefined;start=undefined;};
  const context=(e:MouseEvent)=>{if(editableTarget(e.target)||doc.getSelection()?.toString())return;e.preventDefault();e.stopImmediatePropagation();requestFromFrame(doc,e.target,e.clientX,e.clientY);};
  const key=(e:KeyboardEvent)=>{if(editableTarget(e.target)||doc.getSelection()?.toString())return;const handled=!window.dispatchEvent(new CustomEvent(keyEvent,{detail:e,cancelable:true}));if(handled){e.preventDefault();e.stopImmediatePropagation();}};
  const down=(e:PointerEvent)=>{if(e.pointerType!=='touch'||editableTarget(e.target))return;cancel();start={x:e.clientX,y:e.clientY};timer=setTimeout(()=>{requestFromFrame(doc,e.target,e.clientX,e.clientY);cancel();},600);};
  const move=(e:PointerEvent)=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)cancel();};
  doc.addEventListener('contextmenu',context,true);doc.addEventListener('keydown',key,true);doc.addEventListener('pointerdown',down,true);doc.addEventListener('pointermove',move,true);doc.addEventListener('pointerup',cancel,true);doc.addEventListener('pointercancel',cancel,true);
  return ()=>{cancel();doc.removeEventListener('contextmenu',context,true);doc.removeEventListener('keydown',key,true);doc.removeEventListener('pointerdown',down,true);doc.removeEventListener('pointermove',move,true);doc.removeEventListener('pointerup',cancel,true);doc.removeEventListener('pointercancel',cancel,true);};
 },[doc,blocked]);
 return <>{children}</>;
}
type ActionId='cut'|'copy'|'paste'|'pastePlain'|'pasteFormat'|'duplicate'|'delete'|'group'|'ungroup'|'lock'|'front'|'forward'|'backward'|'back'|'free'|'selectAll'|'selectSibling'|'clear'|'undo'|'redo'|'position'|'properties'|'shortcuts';
const actions:{id:ActionId;label:string;key?:string;icon:string;group:'Clipboard'|'Selection'|'Arrange'|'History'|'Tools'}[]=[
 {id:'cut',label:'Cut',key:'Ctrl+X',icon:'✂',group:'Clipboard'},{id:'copy',label:'Copy',key:'Ctrl+C',icon:'▣',group:'Clipboard'},{id:'paste',label:'Paste',key:'Ctrl+V',icon:'▤',group:'Clipboard'},{id:'pastePlain',label:'Paste without formatting',key:'Ctrl+Shift+V',icon:'T',group:'Clipboard'},{id:'pasteFormat',label:'Paste formatting',icon:'◩',group:'Clipboard'},
 {id:'duplicate',label:'Duplicate',key:'Ctrl+D',icon:'⊞',group:'Selection'},{id:'delete',label:'Delete',key:'Delete',icon:'×',group:'Selection'},{id:'selectAll',label:'Select all',key:'Ctrl+A',icon:'▧',group:'Selection'},{id:'selectSibling',label:'Add next sibling to selection',icon:'⊕',group:'Selection'},{id:'clear',label:'Clear selection',key:'Esc',icon:'○',group:'Selection'},
 {id:'group',label:'Group',key:'Ctrl+G',icon:'▦',group:'Arrange'},{id:'ungroup',label:'Ungroup',key:'Ctrl+Shift+G',icon:'▫',group:'Arrange'},{id:'lock',label:'Lock / unlock',key:'Alt+L',icon:'▣',group:'Arrange'},{id:'front',label:'Bring to front',icon:'⇈',group:'Arrange'},{id:'forward',label:'Bring forward',key:'Alt+↑',icon:'↑',group:'Arrange'},{id:'backward',label:'Send backward',key:'Alt+↓',icon:'↓',group:'Arrange'},{id:'back',label:'Send to back',icon:'⇊',group:'Arrange'},{id:'free',label:'Toggle free positioning',icon:'↔',group:'Arrange'},
 {id:'undo',label:'Undo',key:'Ctrl+Z',icon:'↶',group:'History'},{id:'redo',label:'Redo',key:'Ctrl+Shift+Z',icon:'↷',group:'History'},{id:'position',label:'Composition canvas',icon:'⌗',group:'Tools'},{id:'properties',label:'Properties',icon:'≡',group:'Tools'},{id:'shortcuts',label:'Shortcut help',icon:'?',group:'Tools'}
];
const actionMap=Object.fromEntries(actions.map(a=>[a.id,a])) as Record<ActionId,typeof actions[number]>;
const tabs=['Edit','Insert','Text','Appearance','Arrange','View'] as const;
type Tab=typeof tabs[number];
export function EditorRibbon(){
 const c=useChrome(),get=useGetPuck(),data=useEditor(s=>s.appState.data) as TrialData,selectedId=useEditor(s=>s.selectedItem?.props.id??'');
 const dispatch=useEditor(s=>s.dispatch),[tab,setTab]=useState<Tab>('Edit'),[multi,setMulti]=useState<string[]>([]),[menu,setMenu]=useState<ContextRequest|null>(null),[query,setQuery]=useState(''),[help,setHelp]=useState(false),[notice,setNotice]=useState(''),[marks,setMarks]=useState(true),[tableId,setTableId]=useState(''),[chartId,setChartId]=useState(''),[drawingId,setDrawingId]=useState(''),[textBoxOpen,setTextBoxOpen]=useState(false);
 const menuRef=useRef<HTMLDivElement>(null),prior=useRef<HTMLElement|null>(null);
 const rows=layerEntries(data),selected=rows.find(r=>r.id===selectedId),ids=multi.length?multi:[...(selectedId?[selectedId]:[])],chosen=rows.filter(r=>ids.includes(r.id)),one=chosen.length===1?chosen[0]:undefined,valid=chosen.length>0&&chosen.length===ids.length&&chosen.every(r=>editable(r)&&r.parent===chosen[0]!.parent);
 useEffect(()=>setMulti([]),[selectedId,c.scope]);
 useEffect(()=>c.setAISelection(selectedId),[selectedId,c.setAISelection]);
 useEffect(()=>{if(c.blocked){setMenu(null);setHelp(false);}},[c.blocked]);
 useEffect(()=>{if(isReleasePreview){document.documentElement.classList.toggle('mwb-hide-release-marks',!marks);return ()=>document.documentElement.classList.remove('mwb-hide-release-marks');}},[marks]);
 const select=(id:string|null)=>{const s=id?get().getSelectorForId(id):null;dispatch({type:'setUi',ui:{itemSelector:s??null}});};
 const closeMenu=(restore=true)=>{setMenu(null);setQuery('');if(restore)prior.current?.focus();};
 function openMenu(req:ContextRequest){if(c.blocked||help)return;prior.current=document.activeElement as HTMLElement;setMulti([]);select(req.id);setQuery('');setMenu(req);}
 useLayoutEffect(()=>{if(!menu||!menuRef.current)return;const e=menuRef.current,r=e.getBoundingClientRect();e.style.left=Math.max(6,Math.min(menu.x,window.innerWidth-r.width-6))+'px';e.style.top=Math.max(6,Math.min(menu.y,window.innerHeight-r.height-6))+'px';e.querySelector('input')?.focus();},[menu]);
 const commit=(next:TrialData)=>{assertLocked(get().appState.data as TrialData,next);dispatch({type:'setData',data:()=>next});};
 const tableRow=rows.find(r=>r.id===tableId&&r.block.type==='Table');
 const insertTable=()=>{if(c.shared||c.blocked)return;try{const d=validateTrial(get().appState.data),id='table-'+crypto.randomUUID();d.content.push({type:'Table',props:{id,table:makeTable()}});commit(validateTrial(d));setTableId(id);setNotice('Table inserted.');}catch(e){setNotice(String(e));}};
 const saveTable=(table:import('../../../packages/design/index.ts').TableSettings)=>{const d=validateTrial(get().appState.data),r=layerEntries(d).find(r=>r.id===tableId);if(!r||r.block.type!=='Table'||!editable(r)||c.blocked)throw Error('Choose an unlocked table');r.block.props.table=table;commit(validateTrial(d));};
 const chartRow=rows.find(r=>r.id===chartId&&r.block.type==='Chart');
 const insertChart=(kind:ChartKind)=>{if(c.shared||c.blocked)return;try{const d=validateTrial(get().appState.data),id='chart-'+crypto.randomUUID();d.content.push({type:'Chart',props:{id,chart:makeChart(kind)}});commit(validateTrial(d));setChartId(id);setNotice(chartNames[kind]+' inserted.');}catch(e){setNotice(String(e));}};
 const saveChart=(chart:ChartSettings)=>{const d=validateTrial(get().appState.data),r=layerEntries(d).find(r=>r.id===chartId);if(!r||r.block.type!=='Chart'||!editable(r)||c.blocked)throw Error('Choose an unlocked chart');r.block.props.chart=chart;commit(validateTrial(d));};
 const drawingRow=rows.find(r=>r.id===drawingId&&r.block.type==='Drawing');
 const insertFrame=(kind:MaskKind)=>{if(c.shared||c.blocked)return;try{const d=validateTrial(get().appState.data);d.content.push({type:'Image',props:{id:'frame-'+crypto.randomUUID(),...defaultImage,fit:'cover',ratio:'1x1',imageEdit:{...defaultImageEdit,mask:makeMask(kind)}}});commit(validateTrial(d));setNotice(maskNames[kind]+' frame inserted. Select it and choose a library image.');}catch(e){setNotice(String(e));}};
 const insertDrawing=()=>{if(c.shared||c.blocked)return;setDrawingId('new');};
 const saveDrawing=(drawing:DrawingSettings)=>{const d=validateTrial(get().appState.data);if(drawingId==='new'){if(c.shared||c.blocked)throw Error('Choose a regular page');d.content.push({type:'Drawing',props:{id:'drawing-'+crypto.randomUUID(),drawing}});}else{const r=layerEntries(d).find(r=>r.id===drawingId);if(!r||r.block.type!=='Drawing'||!editable(r)||c.blocked)throw Error('Choose an unlocked drawing');r.block.props.drawing=drawing;}commit(validateTrial(d));};
 const groups=rows.filter(r=>r.block.type==='Group'&&!r.ancestorLocked&&!r.block.props.locked).map(r=>({id:r.id,label:'Layout · '+r.id}));
 const textTarget=selected?.block.type==='Group'?selected.id:groups.find(g=>selected?.parent===g.id+':children')?.id??'';
 const saveTextBox=(o:TextBoxOptions)=>{if(c.shared||c.blocked)throw Error('Choose a regular page');const id='text-'+crypto.randomUUID();commit(addTextBox(get().appState.data as TrialData,o,id));setNotice('Text box inserted. Select it to move, resize or format.');};
 const insertShape=(kind:ShapeKind)=>{if(c.shared||c.blocked)return;try{const d=validateTrial(get().appState.data),shape=makeShape(kind),line=isLineShape(shape);d.content.push({type:'Shape',props:{id:'shape-'+crypto.randomUUID(),shape,design:{box:{width:'240px',height:line?'56px':'144px'},...(kind==='connector'?{placement:{...defaultPlacement,width:40,height:80}}:{})}}});commit(validateTrial(d));setNotice(shapeNames[kind]+' inserted. Select it on the canvas to edit.');}catch(e){setNotice(String(e));}};
 function disabled(id:ActionId){
  switch(id){
   case 'undo':return !c.canUndo;case 'redo':return !c.canRedo;case 'shortcuts':return false;
   case 'selectAll':return !data.content.length;case 'clear':return !ids.length;
   case 'selectSibling':return !valid||chosen.at(-1)!.index>=chosen.at(-1)!.count-1;
   case 'paste':case 'pastePlain':return !!selected&&!editable(selected)||c.shared&&(!selected||selected.depth===0)||!c.clipboard&&!navigator.clipboard?.readText;
   case 'pasteFormat':return !valid||c.clipboard?.blocks.length!==1;
   case 'group':return c.shared||!groupCandidates(data,ids);
   case 'ungroup':return !valid||one?.block.type!=='Group';
   case 'lock':return !one||one.ancestorLocked;
   case 'free':return !valid||!one||c.shared&&one.depth===0;
   case 'position':return !one;case 'properties':return !one;
   case 'front':case 'forward':case 'backward':case 'back':return !valid||!one||!!one.block.props.design?.placement?.wrap&&one.block.props.design.placement.mode!=='free';
   case 'cut':case 'delete':case 'duplicate':return !valid||c.shared&&chosen.some(r=>r.depth===0);
   default:return !valid;
  }
 }
 async function run(id:ActionId){
  if(c.blocked||disabled(id))return;closeMenu(false);setNotice('');
  try{
   const d=get().appState.data as TrialData;
   if(id==='copy'||id==='cut'){const clip=copyElements(d,ids);if(id==='cut'){commit(deleteElements(d,ids));setMulti([]);select(null);}c.setClipboard(clip);setNotice(id==='copy'?'Copied elements':'Cut elements');}
   else if(id==='paste'||id==='pastePlain'){const clip=c.clipboard??textClipboard(await navigator.clipboard.readText());const result=pasteElements(d,clip,one?.id,id==='pastePlain',c.shared);commit(result.data);setMulti([]);setNotice('Pasted '+result.ids.length+' element(s)');}
   else if(id==='pasteFormat'){commit(pasteAppearance(d,ids,c.clipboard!));setNotice('Formatting applied');}
   else if(id==='duplicate'){commit(duplicateElements(d,ids,c.shared).data);setNotice('Duplicated elements');}
   else if(id==='delete'){commit(deleteElements(d,ids));setMulti([]);select(null);}
   else if(id==='selectAll'){const siblings=selected?rows.filter(r=>r.parent===selected.parent):rows.filter(r=>r.depth===0);setMulti(siblings.map(r=>r.id));setNotice(siblings.length+' selected');}
   else if(id==='selectSibling'){const last=chosen.at(-1)!;const next=rows.find(r=>r.parent===last.parent&&r.index===last.index+1);if(next)setMulti([...ids,next.id]);}
   else if(id==='clear'){setMulti([]);select(null);}
   else if(id==='group'){commit(groupSelection(d,ids));setMulti([]);select(null);}
   else if(id==='ungroup'){commit(ungroup(d,one!.id));setMulti([]);select(null);}
   else if(id==='lock'){c.lock(one!.id);}
   else if(id==='undo')c.undo();else if(id==='redo')c.redo();
   else if(id==='position')c.openPosition(one!.id);
   else if(id==='properties'){dispatch({type:'setUi',ui:{rightSideBarVisible:true,...(window.innerWidth<900?{mobilePanelExpanded:true}:{})}});}
   else if(id==='shortcuts')setHelp(true);
   else if(id==='free'){const p=one!.block.props.design?.placement??defaultPlacement;commit(updatePlacement(d,one!.id,{...p,mode:one!.block.props.design?.placement?.mode==='free'?'flow':'free',wrap:undefined}));}
   else if(one){const p=one.block.props.design?.placement;if(p?.mode==='free')commit(placementStack(d,one.id,id));else{let next=d;const dir=id==='front'||id==='forward'?1:-1;const count=id==='front'?one.count-1-one.index:id==='back'?one.index:1;for(let i=0;i<count;i++)next=moveSibling(next,one.id,dir);commit(next);}}
  }catch(e){setNotice(e instanceof Error?e.message:'Command failed');}
 }
 function key(e:KeyboardEvent,fromCanvas=false){
  if(c.blocked||document.querySelector('.mwb-table-panel,.mwb-chart-panel,.mwb-drawing-panel,.mwb-textbox-panel,.mwb-font-panel')||editableTarget(e.target)||e.isComposing||e.defaultPrevented)return false;
  if(menu||help)return false;
  const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(k==='contextmenu'||e.shiftKey&&k==='f10'){openMenu({id:selectedId||null,x:window.innerWidth/2,y:120});return true;}
  if(!fromCanvas&&!(e.target as Element|null)?.closest?.('.mwb-ribbon,[data-puck-preview]')&&e.target!==document.body)return false;
  let a:ActionId|undefined;
  if(mod&&!e.altKey&&valid&&chosen.every(r=>compatible('fontWeight',r))){
   const fmt:CommandId|undefined=k==='b'?'fontWeight':k==='i'?'fontStyle':k==='u'?'underline':undefined;
   if(fmt){toggleFormat(fmt);return true;}
   if(e.shiftKey&&['l','e','r','j'].includes(k)){apply('align',({l:'left',e:'center',r:'right',j:'justify'} as Record<string,string>)[k]);return true;}
  }
  if(mod&&!e.altKey){a=k==='c'?'copy':k==='x'?'cut':k==='v'?e.shiftKey?'pastePlain':'paste':k==='d'?'duplicate':k==='a'?'selectAll':k==='z'?e.shiftKey?'redo':'undo':k==='y'?'redo':k==='g'?e.shiftKey?'ungroup':'group':undefined;}
  else if(e.altKey&&!mod)a=k==='l'?'lock':k==='arrowup'?'forward':k==='arrowdown'?'backward':undefined;
  else if(!mod&&!e.altKey)a=k==='delete'?'delete':k==='escape'?'clear':undefined;
  if(!a)return false;if(!disabled(a))void run(a);return true;
 }
 useEffect(()=>{
  const context=(e:Event)=>openMenu((e as CustomEvent<ContextRequest>).detail);
  const frameKey=(e:Event)=>{if(key((e as CustomEvent<KeyboardEvent>).detail,true))e.preventDefault();};
  const hostKey=(e:KeyboardEvent)=>{if(key(e)){e.preventDefault();e.stopImmediatePropagation();}};
  const outside=(e:PointerEvent)=>{if(menu&&!menuRef.current?.contains(e.target as Node))closeMenu(false);};
  window.addEventListener(contextEvent,context);window.addEventListener(keyEvent,frameKey);window.addEventListener('keydown',hostKey,true);window.addEventListener('pointerdown',outside,true);
  return()=>{window.removeEventListener(contextEvent,context);window.removeEventListener(keyEvent,frameKey);window.removeEventListener('keydown',hostKey,true);window.removeEventListener('pointerdown',outside,true);};
 });
 function apply(id:CommandId,value:string|number|undefined){try{commit(applyToolbox(get().appState.data as TrialData,ids,id,value));setNotice('');}catch(e){setNotice(e instanceof Error?e.message:'Property rejected');}}
 function toggleFormat(id:CommandId){const v=id==='fontWeight'?700:id==='fontStyle'?'italic':'yes',off=id==='fontWeight'?400:id==='fontStyle'?'normal':'no';apply(id,chosen.every(r=>commandValue(id,r.block,'desktop')===v)?off:v);}
 const textQuick=(context=false)=><>{(['fontWeight','fontStyle','underline','strike'] as const).map((id,i)=><button key={id} type="button" {...newFeature("0.0.25")} aria-label={(context?'Context ':'Quick ')+['Bold','Italic','Underline','Strikethrough'][i]} aria-pressed={chosen.length>0&&chosen.every(r=>commandValue(id,r.block,'desktop')===(id==='fontWeight'?700:id==='fontStyle'?'italic':'yes'))} disabled={!valid||!chosen.every(r=>compatible(id,r))} onClick={()=>{toggleFormat(id);if(context)closeMenu();}}>{['B','I','U','S'][i]}</button>)}</>;
 const actionButton=(id:ActionId,context=false)=>{const a=actionMap[id];return <button key={id} type="button" {...newFeature("0.0.24","0.0.36",...(id==='shortcuts'||id==='properties'?['0.0.25',...(id==='properties'?['0.0.26']:[])]:[]))} disabled={disabled(id)} className={context?undefined:'mwb-icon-tool'} aria-label={context?'Context '+a.label:a.label} onClick={()=>void run(id)} title={a.label+(a.key?' ('+a.key+')':'')}><ToolIcon name={id}/>{context&&a.label}{context&&a.key&&<kbd>{a.key}</kbd>}</button>;};
 const quick=selected?.block.type==='Image'?'fit':selected?.block.type==='Group'?'layout':selected&&compatible('align',selected)?'align':undefined;
 const propsFor=(group:string)=>commandIds.filter(id=>commandInfo(id).group===group&&chosen.length&&chosen.every(r=>compatible(id,r)));
 function property(id:CommandId){const spec=commandInfo(id),v=one?commandValue(id,one.block,'desktop'):undefined;return <label key={id} {...newFeature("0.0.24",...(id==="fontFamily"?["0.0.38"]:[]),...(spec.group==='Typography'?['0.0.25']:[]))}>{spec.label}{spec.kind==='select'?<select aria-label={'Ribbon '+spec.label} disabled={!valid} value={v===undefined?'':String(v)} onChange={e=>apply(id,e.target.value||undefined)}><option value="">Default</option>{spec.options?.map(opt=><option key={opt}>{opt}</option>)}{id==='fontFamily'&&c.fonts.map(a=><option key={a.id} value={a.id}>{a.name} (custom)</option>)}</select>:spec.kind==='color'?<input aria-label={'Ribbon '+spec.label} type="color" disabled={!valid} value={typeof v==='string'?v:'#808080'} onChange={e=>apply(id,e.target.value)}/>:spec.kind==='number'?<input key={String(v)} aria-label={'Ribbon '+spec.label} type="number" min={spec.min} max={spec.max} disabled={!valid} defaultValue={v as number|undefined} onBlur={e=>apply(id,e.target.value===''?undefined:Number(e.target.value))}/>:null}</label>;}
 const group=(title:string,children:ReactNode,mark=false)=><section className="ribbon-group" {...newFeature("0.0.24",...(mark?['0.0.25',...(title==='Formatting'?['0.0.26','0.0.27','0.0.40']:[])]:[]),...(title==='Image'?['0.0.28','0.0.29','0.0.39']:title==='Image frames'?['0.0.39']:title==='Shapes & lines'?['0.0.30','0.0.36']:title==='Shape library & connectors'?['0.0.31','0.0.36']:title==='Multi-element editing'?['0.0.32']:title==='Canvas guides'?['0.0.33']:title==='Tables'?['0.0.35','0.0.36']:title==='Font'?['0.0.38']:title==='Text box'?['0.0.37','0.0.38']:title==='Drawing'?['0.0.37']:['Charts','Clipboard','Selection','History','Layers','Shape library & connectors','Shapes & lines','Inspector','Workspace'].includes(title)?['0.0.36']:[]))}><div>{children}</div><small>{title}</small></section>;
 return <div className="mwb-ribbon" aria-label="Main editing toolbox" {...newFeature("0.0.24","0.0.25","0.0.26","0.0.27","0.0.28","0.0.29","0.0.30","0.0.31","0.0.32","0.0.33","0.0.34","0.0.35","0.0.36","0.0.37","0.0.38","0.0.39","0.0.40")}>
  {textBoxOpen&&<TextBoxPanel customFonts={c.fonts} groups={groups} target={groups.some(g=>g.id===textTarget)?textTarget:''} initial={selected?.block.props.design?.placement?.mode==='free'?selected.block.props.design.placement:undefined} onSave={saveTextBox} onClose={()=>setTextBoxOpen(false)}/>}
  {(drawingId==='new'||drawingRow?.block.type==='Drawing')&&<DrawingPanel key={drawingId} drawing={drawingRow?.block.type==='Drawing'?drawingRow.block.props.drawing:makeDrawing()} onSave={saveDrawing} onClose={()=>setDrawingId('')}/>}
  {chartRow?.block.type==='Chart'&&<ChartPanel key={chartId} chart={chartRow.block.props.chart} onSave={saveChart} onClose={()=>setChartId('')}/>}
  {tableRow?.block.type==='Table'&&<TablePanel key={tableId} table={tableRow.block.props.table} onSave={saveTable} onClose={()=>setTableId('')}/>}<div className="ribbon-top"><div role="tablist" aria-label="Toolbox sections">{tabs.map(t=><button key={t} {...newFeature("0.0.24",...(['Text','Appearance','View'].includes(t)?['0.0.25',...(t==='Text'?['0.0.26','0.0.27','0.0.37','0.0.38','0.0.40']:t==='Appearance'?['0.0.28','0.0.29','0.0.30','0.0.31','0.0.36','0.0.39']:t==='View'?['0.0.33','0.0.36']:[])]:t==='Insert'?['0.0.30','0.0.31','0.0.35','0.0.36','0.0.37','0.0.38','0.0.39']:t==='Arrange'?['0.0.32','0.0.36']:t==='Edit'?['0.0.36']:[]))} type="button" role="tab" aria-selected={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div><span className="ribbon-selection">{multi.length?multi.length+' elements selected':selected?.block.type??'No element selected'}</span><button type="button" {...newFeature("0.0.24","0.0.25","0.0.26","0.0.27","0.0.28","0.0.29","0.0.30","0.0.31","0.0.32","0.0.33")} onClick={()=>openMenu({id:selectedId||null,x:Math.max(8,window.innerWidth-360),y:100})}>Context menu</button>{isReleasePreview&&<label className="release-legend"><input type="checkbox" checked={marks} onChange={e=>setMarks(e.target.checked)}/> Show red/blue release rings</label>}</div>
  <div className="ribbon-body" role="tabpanel" aria-label={tab}>
   {tab==='Edit'&&<>{group('Clipboard',(['cut','copy','paste','pastePlain','pasteFormat'] as const).map(id=>actionButton(id)))}{group('Selection',(['duplicate','delete','selectAll','selectSibling','clear'] as const).map(id=>actionButton(id)))}{group('History',(['undo','redo'] as const).map(id=>actionButton(id)))}</>}
   {tab==='Insert'&&<>{group('Image frames',maskKinds.map(k=><button type="button" key={k} className="mwb-icon-tool mwb-frame-icon" aria-label={'Insert '+maskNames[k]+' image frame'} title={'Insert '+maskNames[k]+' image frame'} {...newFeature('0.0.39')} disabled={c.shared||c.blocked} onClick={()=>insertFrame(k)}><span aria-hidden="true" style={{clipPath:maskClip(makeMask(k))}}/></button>))}{group('Text box',<button type="button" className="mwb-icon-tool" aria-label="Insert text box" title="Insert text box" {...newFeature('0.0.37','0.0.38')} disabled={c.shared||c.blocked} onClick={()=>setTextBoxOpen(true)}><ToolIcon name="textbox"/></button>)}{group('Drawing',<><button type="button" className="mwb-icon-tool" aria-label="Insert drawing" title="Insert drawing" {...newFeature('0.0.37')} disabled={c.shared||c.blocked} onClick={insertDrawing}><ToolIcon name="draw"/></button><button {...newFeature('0.0.37')} disabled={!valid||one?.block.type!=='Drawing'} onClick={()=>setDrawingId(one!.id)}>Edit selected drawing</button></>)}{group('Tables',<><button type="button" {...newFeature('0.0.35','0.0.36')} disabled={c.shared||c.blocked} onClick={insertTable}><ToolIcon name="table"/>Insert table</button><button type="button" {...newFeature('0.0.35')} disabled={!valid||one?.block.type!=='Table'} onClick={()=>setTableId(one!.id)}>Edit selected table</button></>)}{group('Charts',<>{chartKinds.map(k=><button key={k} type="button" className="mwb-icon-tool" aria-label={chartNames[k]} title={chartNames[k]} {...newFeature('0.0.36')} disabled={c.shared||c.blocked} onClick={()=>insertChart(k)}><ToolIcon name={k}/></button>)}<button {...newFeature('0.0.36')} disabled={!valid||one?.block.type!=='Chart'} onClick={()=>setChartId(one!.id)}>Edit selected chart</button></>)}{group('Shapes & lines',basicShapeKinds.map(k=><button type="button" key={k} className="mwb-icon-tool" aria-label={shapeNames[k]} title={shapeNames[k]} {...newFeature('0.0.30','0.0.36')} disabled={c.shared||c.blocked} onClick={()=>insertShape(k)}><span className="mwb-shape-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:shapeSvg(makeShape(k),'ribbon-'+k)}}/></button>))}{group('Shape library & connectors',advancedShapeKinds.map(k=><button type="button" key={k} className="mwb-icon-tool" aria-label={shapeNames[k]} title={shapeNames[k]} {...newFeature('0.0.31','0.0.36')} disabled={c.shared||c.blocked} onClick={()=>insertShape(k)}><span className="mwb-shape-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:shapeSvg(makeShape(k),'ribbon-'+k)}}/></button>))}</>}
   {tab==='Text'&&<>{group('Text box',<button type="button" className="mwb-icon-tool" aria-label="Insert text box" title="Insert text box" {...newFeature('0.0.37','0.0.38')} disabled={c.shared||c.blocked} onClick={()=>setTextBoxOpen(true)}><ToolIcon name="textbox"/></button>)}{group('Font',<><button type="button" className="mwb-icon-tool" aria-label="Manage custom fonts" title="Manage custom fonts" {...newFeature('0.0.38')} disabled={c.blocked} onClick={c.openFonts}><ToolIcon name="fontupload"/></button>{textQuick()}{propsFor('Typography').filter(id=>['fontFamily','textSize','fontWeight','foreground','highlight','script','textCase','decorationStyle'].includes(id)).map(property)}</>,true)}{group('Paragraph',propsFor('Typography').filter(id=>['align','letterSpacing','lineSpacing','paragraphSpacing','textRole','listIndent'].includes(id)).map(property),true)}{group('Formatting',<><button type="button" {...newFeature('0.0.40')} disabled={!valid||!(one?.block.type==='Paragraph'||one?.block.type==='Footer')||c.blocked} onClick={()=>window.dispatchEvent(new CustomEvent('mwb-canvas-text-edit',{detail:one!.id}))}><ToolIcon name="textbox"/>Edit text on canvas</button><button {...newFeature("0.0.25")} disabled={!valid||!chosen.every(r=>compatible('fontWeight',r))} onClick={()=>{try{commit(resetTextStyle(data,ids));}catch(e){setNotice(String(e));}}}>Clear text formatting</button><button {...newFeature("0.0.25","0.0.26")} disabled={!one} onClick={()=>void run('properties')}>Text range & properties</button><button {...newFeature("0.0.27")} disabled={!one||!compatible('fontWeight',one)} onClick={()=>void run('properties')}>Text effects & properties</button></>,true)}</>}
   {tab==='Appearance'&&<>{group('Typography',<><button {...newFeature("0.0.25")} onClick={()=>setTab('Text')}>Open text toolbox</button>{propsFor('Typography').filter(id=>['align','foreground'].includes(id)).map(property)}</>,true)}{group('Appearance',propsFor('Appearance').map(property))}{group('Image',<>{propsFor('Image').map(property)}<button {...newFeature('0.0.28')} disabled={one?.block.type!=='Image'} onClick={()=>void run('properties')}>Image crop & transform</button><button {...newFeature('0.0.29')} disabled={one?.block.type!=='Image'} onClick={()=>void run('properties')}>Photo adjustments</button><button {...newFeature('0.0.39')} disabled={one?.block.type!=='Image'} aria-label="Image masks and frames" title="Image masks and frames" onClick={()=>void run('properties')}><ToolIcon name="mask"/>Masks & frames</button></>)}{group('Inspector',<>{actionButton('properties')}<button {...newFeature('0.0.30','0.0.31')} disabled={one?.block.type!=='Shape'} onClick={()=>void run('properties')}>Shape properties</button></>)}</>}
   {tab==='Arrange'&&<>{group('Multi-element editing',<button {...newFeature('0.0.32')} onClick={()=>c.openPosition(selectedId,true)}>Multi-select & arrange</button>)}{group('Layers',(['group','ungroup','lock','front','forward','backward','back','free'] as const).map(id=>actionButton(id)))}{group('Size & transform',<><button {...newFeature("0.0.24")} disabled={!one} onClick={()=>void run('position')}>Resize & rotate on canvas</button>{propsFor('Layout').map(property)}{one&&<label>Text wrap<select aria-label="Ribbon text wrap" disabled={!valid} value={one.block.props.design?.placement?.wrap?.mode??''} onChange={e=>{try{const p=one.block.props.design?.placement??defaultPlacement;commit(updatePlacement(data,one.id,e.target.value?withWrap(p,{mode:e.target.value as WrapMode,side:'left',gap:8}):{...p,wrap:undefined}));}catch(err){setNotice(String(err));}}}><option value="">Normal / custom</option>{wrapModes.filter(m=>['inline','behind','front','top-bottom','square'].includes(m)).map(m=><option disabled={(['top-bottom','square'].includes(m)&&!supportsFloat(rows,one))||(['behind','front'].includes(m)&&c.shared&&one.depth===0)} key={m} value={m}>{wrapLabels[m]}</option>)}</select></label>}</> )}</>}
   {tab==='View'&&<>{group('Canvas guides',<button {...newFeature('0.0.33')} onClick={()=>c.openPosition(selectedId)}>Rulers, guides & views</button>)}{group('Workspace',<><button onClick={()=>dispatch({type:'setUi',ui:u=>({leftSideBarVisible:!u.leftSideBarVisible})})}>Toggle left panel</button><button onClick={()=>dispatch({type:'setUi',ui:u=>({rightSideBarVisible:!u.rightSideBarVisible})})}>Toggle properties</button>{actionButton('shortcuts')}</>)}{group('Viewport',<>{[390,768,1440].map((w,i)=><button key={w} onClick={()=>dispatch({type:'setUi',ui:u=>({viewports:{...u.viewports,current:{width:w,height:'auto'}}})})}>{['Mobile','Tablet','Desktop'][i]}</button>)}</>)}</>}
   <div className="toolbox-toolbar ribbon-quick" role="group" aria-label="Contextual editing toolbar">{quick&&selected&&commandInfo(quick).options?.slice(0,3).map(v=><button key={v} disabled={!valid} aria-label={'Quick '+commandInfo(quick).label+': '+v} onClick={()=>apply(quick,v)}>{v}</button>)}{tab!=='Text'&&selected&&compatible('fontWeight',selected)&&textQuick()}<button {...newFeature("0.0.25","0.0.26")} disabled={!one} onClick={()=>void run('properties')}>Properties</button></div>
  </div>{notice&&<div role="status" className="ribbon-notice">{notice}</div>}
  {menu&&createPortal(<div className="mwb-context-menu" ref={menuRef} role="dialog" aria-label="Element context menu" {...newFeature("0.0.24","0.0.25","0.0.26","0.0.27")} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();closeMenu();}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const items=Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')??[]);const i=items.indexOf(document.activeElement as HTMLButtonElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:e.key==='ArrowDown'?(i+1)%items.length:(i<=0?items.length-1:i-1)]?.focus();}}}><div className="context-top"><strong>{menu.id?selected?.block.type??'Element':'Canvas'}</strong><button aria-label="Close context menu" onClick={()=>closeMenu()}>×</button></div><input aria-label="Search context commands" placeholder="Find a command" value={query} onChange={e=>setQuery(e.target.value)}/>
  {selected&&compatible('fontWeight',selected)&&<div className="context-mini" {...newFeature("0.0.25")}>{textQuick(true)}</div>}{quick&&selected&&<div className="context-mini" {...newFeature("0.0.24")}>{commandInfo(quick).options?.slice(0,3).map(v=><button key={v} disabled={!valid} onClick={()=>{apply(quick,v);closeMenu();}}>{v}</button>)}</div>}
  <div className="context-scroll">{(['Clipboard','Selection','Arrange','History','Tools'] as const).map(g=>{const list=actions.filter(a=>a.group===g&&a.label.toLowerCase().includes(query.toLowerCase()));return list.length>0&&<section key={g}><small>{g}</small>{list.map(a=>actionButton(a.id,true))}</section>;})}</div></div>,document.body)}
  {help&&createPortal(<div className="mwb-shortcut-overlay"><div role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" className="mwb-shortcut-help" {...newFeature("0.0.24")} onKeyDown={e=>{if(e.key==='Escape')setHelp(false);}}><div className="context-top"><h2>Keyboard shortcuts</h2><button autoFocus onClick={()=>setHelp(false)}>Close</button></div><p>Use Ctrl or Command on Mac. Text fields retain standard typing and clipboard behavior.</p>{actions.filter(a=>a.key).map(a=><div key={a.id}><span>{a.label}</span><kbd>{a.key}</kbd></div>)}<div><span>Open context menu</span><kbd>Shift+F10</kbd></div><div {...newFeature("0.0.25")}><span>Bold / italic / underline</span><kbd>Ctrl+B / I / U</kbd></div><div {...newFeature("0.0.25")}><span>Align left / centre / right / justify</span><kbd>Ctrl+Shift+L / E / R / J</kbd></div><div><span>Browser zoom</span><kbd>Ctrl + / −</kbd></div></div></div>,document.body)}
 </div>;
}
export function WorkspaceHeader({children}:{children:ReactNode}){return <>{children}<EditorRibbon/></>;}
export function WorkspaceSave(){const c=useChrome(),get=useGetPuck();return <button className="save" onClick={()=>c.save(get().appState.data as TrialData)}>Save draft</button>;}
export function changeLock(data:TrialData,id:string){return toggleLayer(data,id,'locked');}
