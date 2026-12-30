import {defaultImageEdit} from '../../../packages/media/index.ts';
import {TablePanel} from './TablePanel.tsx';
import {ShapePanel} from './ShapePanel.tsx';
import {PhotoAdjustPanel} from './PhotoAdjustPanel.tsx';
import {ImageEditPanel} from './ImageEditPanel.tsx';
import {ChromeContext} from './WorkspaceChrome.tsx';
import {TextEffectsPanel} from './TextEffectsPanel.tsx';
import {newFeature} from './releasePreview.ts';
import {createUsePuck,type Config} from '@puckeditor/core';
import {useContext,useState,useEffect,useRef,type ReactNode} from 'react';
import {TransformControls} from './TransformControls.tsx';
import {updateBox,layerEntries,supportsFloat} from './layers.ts';
import {applyShape,applyImageEdit,applyTextEffect,applyToolbox,applyTextRange,applyParagraphFormat,findReplaceText,replaceText,resetTextStyle,isNewTypography,commandIds,commandInfo,compatible,editable,selectionValue,type CommandId} from './toolbox.ts';
import type {TrialData,TrialProps} from './trial.ts';
import {textRoles,type ParagraphFormat,type RangeStyle,type Breakpoint} from '../../../packages/design/index.ts';
const useEditor=createUsePuck<Config<TrialProps>>();
function useToolbox(){
 const data=useEditor(s=>s.appState.data) as TrialData;
 const selectedId=useEditor(s=>s.selectedItem?.props.id??'');
 const dispatch=useEditor(s=>s.dispatch);
 const rows=layerEntries(data),selected=rows.find(r=>r.id===selectedId);
 const [error,setError]=useState('');
 function apply(ids:string[],id:CommandId,value:string|number|boolean|undefined,breakpoint:Breakpoint='desktop'){
  try{const next=applyToolbox(data,ids,id,value,breakpoint);dispatch({type:'setData',data:()=>next});setError('');}catch(e){setError(e instanceof Error?e.message:'Command failed');}
 }
 return {rows,selected,selectedId,apply,error,dispatch,data,commit:(fn:(d:TrialData)=>TrialData)=>{try{const next=fn(data);dispatch({type:'setData',data:()=>next});setError('');}catch(e){setError(e instanceof Error?e.message:'Text edit rejected');}},applyBox:(b:Breakpoint,v:import('../../../packages/design/index.ts').Box|undefined)=>{try{const next=updateBox(data,selectedId,b,v);dispatch({type:'setData',data:()=>next});setError('');}catch(e){setError(e instanceof Error?e.message:'Transform failed');}}};
}
export function ToolboxToolbar(){
 const {selected,selectedId,apply,error,dispatch}=useToolbox();
 const available=selected?editable(selected):false;
 const quick:CommandId|undefined=selected?.block.type==='Image'?'fit':selected?.block.type==='Group'?'layout':selected&&compatible('align',selected)?'align':undefined;
 return <div className="toolbox-toolbar" role="group" aria-label="Contextual editing toolbar"><span className="toolbox-type">{selected?selected.block.type:'No element selected'}</span>
 {quick&&selected&&commandInfo(quick).options?.slice(0,3).map(value=><button type="button" key={value} disabled={!available} aria-label={'Quick '+commandInfo(quick).label+': '+value} aria-pressed={selectionValue(quick,[selected],'desktop').value===value} onClick={()=>apply([selectedId],quick,value)}>{value}</button>)}
 <button type="button" disabled={!selected} onClick={()=>dispatch({type:'setUi',ui:{rightSideBarVisible:true,mobilePanelExpanded:true}})}>Properties</button>{error&&<span role="alert">{error}</span>}</div>;
}
function EditValue({id,value,mixed,disabled,apply}:{id:CommandId;value:string|number|boolean|undefined;mixed:boolean;disabled:boolean;apply:(v:string|number|undefined)=>void}){
 const spec=commandInfo(id),label='Toolbox '+spec.label;
 const initial=mixed||value===undefined?'':String(value);
 const [draft,setDraft]=useState(initial);
 useEffect(()=>setDraft(initial),[initial,id]);
 if(spec.kind==='select')return <select aria-label={label} disabled={disabled} value={mixed||value===undefined?'':id==='decorative'?value?'decorative':'informative':String(value)} onChange={e=>apply(e.target.value||undefined)}><option value="">{mixed?'Mixed values':'Inherit / default'}</option>{spec.options?.map(v=><option key={v} value={v}>{v}</option>)}</select>;
 if(spec.kind==='color')return <input aria-label={label} type="color" disabled={disabled} value={typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value)?value:'#808080'} onChange={e=>apply(e.target.value)}/>;
 function commit(){if(draft===initial)return;if(spec.kind==='number'){if(draft==='')apply(undefined);else apply(Number(draft));}else apply(draft);}
 return <input aria-label={label} type={spec.kind==='number'?'number':'text'} disabled={disabled} value={draft} min={spec.min} max={spec.max} step={spec.kind==='number'?1:undefined} maxLength={spec.kind==='text'?240:undefined} placeholder={mixed?'Mixed':value===undefined?'Inherit':undefined} onChange={e=>setDraft(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}else if(e.key==='Escape'){setDraft(initial);}}}/>;
}
export function ToolboxInspector({children}:{children:ReactNode}){
 const {rows,selected,selectedId,apply,error,applyBox,data,commit}=useToolbox();const media=useContext(ChromeContext)?.media??[];
 const [additional,setAdditional]=useState<string[]>([]),[breakpoint,setBreakpoint]=useState<Breakpoint>('desktop'),[tableOpen,setTableOpen]=useState(false);
 useEffect(()=>{setAdditional([]);setTableOpen(false);},[selectedId]);
 if(!selected)return <>{children}</>;
 const selectedRows=[selected,...rows.filter(r=>r.id!==selectedId&&additional.includes(r.id))],ids=selectedRows.map(r=>r.id),locked=selectedRows.some(r=>!editable(r));
 const visible=commandIds.filter(id=>selectedRows.every(row=>compatible(id,row)));
 return <div className="toolbox-inspector" {...newFeature("0.0.25","0.0.26","0.0.27","0.0.28","0.0.29","0.0.30","0.0.31","0.0.35")} role="region" aria-label="Advanced properties inspector">
 <div className="toolbox-heading"><strong>{selected.block.type} properties</strong><small>{selectedRows.length===1?'Selected element':selectedRows.length+' selected elements'}</small></div>
 {selectedRows.length===1&&selected.block.type==='Table'&&<details className="toolbox-section" open {...newFeature('0.0.35')}><summary {...newFeature('0.0.35')}>Table properties</summary><button type="button" {...newFeature('0.0.35')} disabled={locked} onClick={()=>setTableOpen(true)}>Edit table data</button>{tableOpen&&<TablePanel key={selectedId} table={selected.block.props.table} onClose={()=>setTableOpen(false)} onSave={table=>commit(d=>{const next=structuredClone(d),r=layerEntries(next).find(r=>r.id===selectedId);if(!r||r.block.type!=='Table'||!editable(r))throw Error('Choose an unlocked table');r.block.props.table=table;return next;})}/>}</details>}
 {selectedRows.length===1&&selected.block.type==='Shape'&&<ShapePanel key={selectedId} shape={selected.block.props.shape} disabled={locked} targets={supportsFloat(rows,selected)?rows.filter(r=>r.parent===selected.parent&&r.id!==selected.id&&!r.ancestorHidden&&!r.block.props.hidden&&r.block.props.design?.placement?.mode==='free'&&!(r.block.type==='Shape'&&r.block.props.shape.kind==='connector')).map(r=>({id:r.id,label:r.block.type+' · '+r.id})):[]} onChange={shape=>commit(d=>applyShape(d,selectedId,shape))}/>}
 {selectedRows.length===1&&selected.block.type==='Image'&&<PhotoAdjustPanel key={selectedId+'-photo'} image={selected.block.props} media={media} disabled={locked} onChange={photo=>commit(d=>{const row=layerEntries(d).find(r=>r.id===selectedId);if(row?.block.type!=='Image')throw Error('Choose an image.');return applyImageEdit(d,selectedId,{imageEdit:{...defaultImageEdit,...row.block.props.imageEdit,photo}},media);})}/>}
 {selectedRows.length===1&&selected.block.type==='Image'&&<ImageEditPanel key={selectedId} props={selected.block.props} media={media} disabled={locked} onChange={imageEdit=>commit(d=>applyImageEdit(d,selectedId,{imageEdit},media))} onReplace={assetId=>commit(d=>applyImageEdit(d,selectedId,{assetId},media))} onOriginal={()=>{const b=selected.block;if(b.type!=='Image')return;const a=media.find(a=>a.id===b.props.assetId);if(a)applyBox('desktop',{...b.props.design?.box,width:a.width+'px',height:'auto'});}}/>}
 {selectedRows.length===1&&compatible('fontWeight',selected)&&<TextEffectsPanel effect={selected.block.props.design?.textEffect} disabled={locked} curveText={selected.block.type==='Paragraph'?selected.block.props.text:undefined} rich={selected.block.type==='Paragraph'?selected.block.props.rich:undefined} role={selected.block.props.design?.textRole} onChange={effect=>commit(d=>applyTextEffect(d,selectedId,effect))}/>}
 {selectedRows.length===1&&(selected.block.type==='Paragraph'||selected.block.type==='Footer')&&<RangeEditor key={selectedId} id={selectedId} text={selected.block.props.text} disabled={locked} data={data} commit={commit}/>}
 <details className="toolbox-section"><summary>Selection & batch edit</summary><p>Choose additional unlocked elements. Only shared properties appear.</p><div className="toolbox-selection">{rows.filter(r=>r.id!==selectedId).map(row=><label key={row.id}><input type="checkbox" aria-label={'Batch select '+row.id} disabled={!editable(row)||!editable(selected)} checked={additional.includes(row.id)} onChange={e=>setAdditional(v=>e.target.checked?[...v,row.id]:v.filter(x=>x!==row.id))}/>{row.block.type} · {row.id}</label>)}</div>{additional.length>0&&<button type="button" onClick={()=>setAdditional([])}>Clear extra selections</button>}</details>
 {locked&&<p className="toolbox-note" role="status">Protected layer or descendant. Unlock it in Layers & layout to edit.</p>}
 <label className="toolbox-breakpoint">Style breakpoint<select aria-label="Toolbox breakpoint" value={breakpoint} onChange={e=>setBreakpoint(e.target.value as Breakpoint)}><option value="desktop">Desktop / base</option><option value="tablet">Tablet</option><option value="mobile">Mobile</option></select></label>
 {(['Typography','Appearance','Layout','Image','Accessibility'] as const).map(group=>{const items=visible.filter(id=>commandInfo(id).group===group);return items.length>0&&<details className="toolbox-section" key={group} open={group==='Appearance'||group==='Typography'||group==='Image'}><summary {...(group==='Typography'?newFeature("0.0.25"):{})}>{group}</summary>{items.map(id=>{const spec=commandInfo(id),v=selectionValue(id,selectedRows,breakpoint);return <div className="toolbox-field" key={id} {...(isNewTypography(id)?newFeature("0.0.25"):{})}><label>{spec.label}{(spec.target!=='design'||id==='textRole')&&breakpoint!=='desktop'?<small>All breakpoints</small>:null}<EditValue id={id} disabled={locked} value={v.value} mixed={v.mixed} apply={value=>apply(ids,id,value,breakpoint)}/></label><button type="button" disabled={locked} aria-label={'Reset '+spec.label} title="Reset this property" onClick={()=>apply(ids,id,undefined,breakpoint)}>↺</button>{v.mixed&&<small className="toolbox-mixed">Mixed values</small>}</div>;})}{group==='Typography'&&<button {...newFeature("0.0.25")} disabled={locked} onClick={()=>commit(d=>resetTextStyle(d,ids,breakpoint))}>Clear text formatting</button>}</details>;})}
 <details className="toolbox-section" {...newFeature("0.0.23")}><summary {...newFeature("0.0.23")}>Size & transform</summary><TransformControls design={selected.block.props.design} breakpoint={breakpoint} disabled={locked||additional.length>0} text={['Paragraph','NavItem','Logo','Footer'].includes(selected.block.type)} onChange={v=>applyBox(breakpoint,v)}/></details>
 {error&&<p className="toolbox-note" role="alert">{error}</p>}
 <details className="toolbox-section" open><summary>Component fields</summary>{children}</details></div>;
}

function RangeEditor({id,text,disabled,data,commit}:{id:string;text:string;disabled:boolean;data:TrialData;commit:(fn:(d:TrialData)=>TrialData)=>void}){
 const input=useRef<HTMLTextAreaElement>(null),findInput=useRef<HTMLInputElement>(null),[selection,setSelection]=useState({start:0,end:0}),[draft,setDraft]=useState(text),[query,setQuery]=useState(''),[replacement,setReplacement]=useState(''),[link,setLink]=useState(''),[status,setStatus]=useState('');
 useEffect(()=>{setDraft(text);setSelection({start:0,end:0});},[text]);
 const row=layerEntries(data).find(r=>r.id===id),rich=row?.block.type==='Paragraph'||row?.block.type==='Footer'?row.block.props.rich:undefined;
 const startLine=text.slice(0,selection.start).split('\n').length-1,endLine=text.slice(0,Math.max(selection.start,selection.end-1)).split('\n').length-1;
 const role=row?.block.type==='Paragraph'?row.block.props.design?.textRole??'paragraph':'paragraph';
 const format=rich?.paragraphs?.find(p=>p.line===startLine)??{line:startLine,role};
 const canStructure=!disabled&&draft===text&&row?.block.type==='Paragraph';
 function paragraph(patch:Partial<Omit<ParagraphFormat,'line'>>|null){if(!canStructure)return;commit(d=>{let next=d;for(let l=startLine;l<=endLine;l++)next=applyParagraphFormat(next,id,l,patch);return next;});}
 function locate(){if(!query){setStatus('Enter text to find.');return;}let i=draft.indexOf(query,selection.end);if(i<0)i=draft.indexOf(query);if(i<0){setStatus('No matches.');return;}input.current?.focus();input.current?.setSelectionRange(i,i+query.length);setSelection({start:i,end:i+query.length});setStatus('Match at character '+(i+1));}
 function replace(all:boolean){if(disabled||draft!==text||!query)return;if(!text.includes(query)){setStatus('No matches.');return;}const start=all?0:text.slice(selection.start,selection.end)===query?selection.start:Math.max(0,text.indexOf(query,selection.end));commit(d=>findReplaceText(d,id,query,replacement,all,start));setStatus(all?'Replaced all matching text.':'Replaced next matching text.');}
 function insertTab(){if(disabled||!input.current)return;const a=input.current.selectionStart,b=input.current.selectionEnd,next=draft.slice(0,a)+'\t'+draft.slice(b);if(next.length>4000)return;setDraft(next);requestAnimationFrame(()=>{input.current?.focus();input.current?.setSelectionRange(a+1,a+1);setSelection({start:a+1,end:a+1});});}
 const sync=()=>{if(input.current)setSelection({start:input.current.selectionStart,end:input.current.selectionEnd});};
 const ready=!disabled&&draft===text&&selection.end>selection.start;
 function range(p:RangeStyle|null){if(!ready)return;commit(d=>applyTextRange(d,id,selection.start,selection.end,p));input.current?.focus();input.current?.setSelectionRange(selection.start,selection.end);}
 const active=rich?.source===text?rich.runs.find(r=>r.start<=selection.start&&r.end>=selection.end)?.style:undefined;
 const actions:[string,RangeStyle][]=[['Bold',{bold:active?.bold==='yes'?'no':'yes'}],['Italic',{italic:active?.italic==='yes'?'no':'yes'}],['Underline',{underline:active?.underline==='yes'?'no':'yes'}],['Strike',{strike:active?.strike==='yes'?'no':'yes'}],['Subscript',{script:'sub'}],['Superscript',{script:'super'}]];
 return <details className="toolbox-section" {...newFeature("0.0.25","0.0.26")}><summary {...newFeature("0.0.25","0.0.26")}>Selected text formatting</summary><p>Select characters in this text box, then apply formatting. The canvas previews the formatted result. Edits preserve unaffected styles. Apply changes to update the canvas.</p>
 <textarea aria-label="Range text editor" {...newFeature("0.0.25","0.0.26")} ref={input} value={draft} disabled={disabled} maxLength={4000} onSelect={sync} onClick={sync} onKeyUp={sync} onChange={e=>{setDraft(e.target.value);setSelection({start:0,end:0});}} onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();const details=findInput.current?.closest('details');if(details)details.open=true;findInput.current?.focus();return;}if((e.ctrlKey||e.metaKey)&&!e.altKey&&['b','i','u'].includes(e.key.toLowerCase())&&ready){e.preventDefault();range(actions[e.key.toLowerCase()==='b'?0:e.key.toLowerCase()==='i'?1:2]![1]);}}}/>
 <button type="button" {...newFeature("0.0.26")} disabled={disabled||draft===text} onClick={()=>commit(d=>replaceText(d,id,draft))}>Apply text changes</button><button type="button" {...newFeature("0.0.26")} disabled={disabled} onClick={insertTab}>Insert tab</button>
 <small>{selection.end-selection.start} characters selected</small><div className="text-range-actions">{actions.map(([label,patch])=><button key={label} type="button" {...newFeature("0.0.25")} disabled={!ready} onMouseDown={e=>e.preventDefault()} onClick={()=>range(patch)} aria-label={'Range '+label}>{label}</button>)}
 <label>Text colour<input type="color" aria-label="Range text colour" {...newFeature("0.0.25")} disabled={!ready} defaultValue="#17253b" onChange={e=>range({color:e.target.value})}/></label><label>Highlight<input type="color" aria-label="Range highlight" {...newFeature("0.0.25")} disabled={!ready} defaultValue="#ffff00" onChange={e=>range({highlight:e.target.value})}/></label>
 <button {...newFeature("0.0.25")} type="button" disabled={!ready} onMouseDown={e=>e.preventDefault()} onClick={()=>range(null)}>Clear selected formatting</button></div>
 <details className="toolbox-section" {...newFeature("0.0.26")}><summary {...newFeature("0.0.26")}>Find & replace</summary><label>Find<input ref={findInput} aria-label="Find text" value={query} onChange={e=>setQuery(e.target.value)}/></label><label>Replace with<input aria-label="Replace with" value={replacement} onChange={e=>setReplacement(e.target.value)}/></label><div className="text-range-actions"><button {...newFeature("0.0.26")} onClick={locate} disabled={!query}>Find next</button><button {...newFeature("0.0.26")} onClick={()=>replace(false)} disabled={disabled||draft!==text||!query}>Replace next</button><button {...newFeature("0.0.26")} onClick={()=>replace(true)} disabled={disabled||draft!==text||!query}>Replace all</button></div><small role="status">{status}</small></details>
 <details className="toolbox-section" {...newFeature("0.0.26")}><summary {...newFeature("0.0.26")}>Selected text link</summary><label>HTTPS or #anchor<input aria-label="Text link destination" placeholder="https://example.com" value={link} onChange={e=>setLink(e.target.value)}/></label><div className="text-range-actions"><button {...newFeature("0.0.26")} disabled={!ready||!link} onMouseDown={e=>e.preventDefault()} onClick={()=>range({link})}>Apply link</button><button {...newFeature("0.0.26")} disabled={!ready} onMouseDown={e=>e.preventDefault()} onClick={()=>range({link:null})}>Remove link</button></div></details>
 {row?.block.type==='Paragraph'&&<details className="toolbox-section" {...newFeature("0.0.26")}><summary {...newFeature("0.0.26")}>Paragraph structure</summary><small>Current line {startLine+1}{endLine>startLine?'–'+(endLine+1):''}. Select multiple lines to edit them together.</small>
 <label>Paragraph role<select aria-label="Paragraph role" {...newFeature("0.0.26")} disabled={!canStructure} value={format.role} onChange={e=>paragraph({role:e.target.value as ParagraphFormat['role'],depth:0})}>{textRoles.map(v=><option key={v} value={v}>{v}</option>)}</select></label>
 <label>Paragraph alignment<select aria-label="Paragraph alignment" {...newFeature("0.0.26")} disabled={!canStructure} value={format.align??'left'} onChange={e=>paragraph({align:e.target.value as ParagraphFormat['align']})}>{['left','center','right','justify'].map(v=><option key={v}>{v}</option>)}</select></label>
 <div className="text-range-actions"><button {...newFeature("0.0.26")} disabled={!canStructure||!['bullet','number'].includes(format.role)||(format.depth??0)>=4} onClick={()=>paragraph({depth:(format.depth??0)+1})}>Indent list level</button><button {...newFeature("0.0.26")} disabled={!canStructure||!(format.depth??0)} onClick={()=>paragraph({depth:Math.max(0,(format.depth??0)-1)})}>Outdent list level</button></div>
 {(['before','after','indent','tabSize'] as const).map(key=><label key={key}>{({before:'Spacing before (px)',after:'Spacing after (px)',indent:'Paragraph indentation (px)',tabSize:'Tab width (spaces)'})[key]}<input aria-label={'Paragraph '+key} {...newFeature("0.0.26")} type="number" disabled={!canStructure} min={key==='tabSize'?2:0} max={key==='tabSize'?8:96} key={startLine+':'+String(format[key])} defaultValue={format[key]??(key==='tabSize'?4:0)} onBlur={e=>{const v=Number(e.target.value);if(Number.isInteger(v)&&v>=(key==='tabSize'?2:0)&&v<=(key==='tabSize'?8:96))paragraph({[key]:v});}}/></label>)}
 <button {...newFeature("0.0.26")} disabled={!canStructure} onClick={()=>paragraph(null)}>Reset paragraph structure</button></details>}
 </details>;
}
