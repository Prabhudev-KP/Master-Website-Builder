import {useState} from 'react';
import {defaultPageAppearance,pageAppearance,pageSurfaceCss,resolvePalette,type PageAppearance,type PageSurface,type Breakpoint} from '../../../packages/design/index.ts';
import type {WorkspaceProject} from './projects.ts';
import {newFeature} from './releasePreview.ts';
const mark=newFeature('0.0.34');
export function PageSurfacePanel({project,value,onChange}:{project:WorkspaceProject;value?:PageSurface;onChange:(s:PageSurface|undefined)=>void}){
 const [viewport,setViewport]=useState<Breakpoint>('desktop'),[orientation,setOrientation]=useState('landscape');
 const s=value??{base:defaultPageAppearance},a=pageAppearance(s,viewport),key=viewport==='desktop'?'base':viewport;
 const inherited=viewport!=='desktop'&&!s[key];
 const palette=resolvePalette(project.brand.palette,project.brand.lighting);
 function patch<K extends keyof PageAppearance>(k:K,v:PageAppearance[K]){onChange({...s,[key]:{...a,[k]:v}});}
 function select<K extends keyof PageAppearance>(label:string,k:K,options:readonly string[]){return <label {...mark}>{label}<select aria-label={label} disabled={inherited} value={String(a[k])} onChange={e=>patch(k,e.target.value as PageAppearance[K])}>{options.map(o=><option key={o} value={o}>{o}</option>)}</select></label>;}
 function number<K extends keyof PageAppearance>(label:string,k:K,min:number,max:number){return <label {...mark}>{label}<input aria-label={label} type="number" min={min} max={max} disabled={inherited} value={Number(a[k])} onChange={e=>patch(k,Math.max(min,Math.min(max,Math.round(Number(e.target.value)||0))) as PageAppearance[K])}/></label>;}
 function color(label:string,k:'color'|'color2'|'overlay'){return <label {...mark}>{label}<input aria-label={label} type="color" disabled={inherited} value={a[k]} onChange={e=>patch(k,e.target.value)}/></label>;}
 return <details className="page-surface-settings" {...mark}><summary {...mark}>Page background & web layout</summary>
 <label className="page-surface-check" {...mark}><input type="checkbox" checked={!!value} onChange={e=>onChange(e.target.checked?{base:{...defaultPageAppearance}}:undefined)}/> Enable individual page styling</label>
 {value&&<><div className="page-surface-fields"><label {...mark}>Style viewport<select aria-label="Style viewport" value={viewport} onChange={e=>setViewport(e.target.value as Breakpoint)}><option value="desktop">Desktop / base</option><option value="tablet">Tablet</option><option value="mobile">Mobile</option></select></label>
 {viewport!=='desktop'&&<label className="page-surface-check" {...mark}><input type="checkbox" checked={!inherited} onChange={e=>onChange({...s,[key]:e.target.checked?{...a}:undefined})}/> Override this viewport</label>}
 {select('Background mode','mode',['inherit','solid','gradient','image','pattern'])}
 {a.mode!=='inherit'&&color('Background color','color')}
 {(a.mode==='gradient'||a.mode==='pattern')&&color('Secondary background color','color2')}
 {a.mode==='gradient'&&number('Gradient angle','angle',0,360)}
 {a.mode==='pattern'&&<>{select('Pattern type','pattern',['grid','dots','stripes'])}{number('Pattern scale (px)','scale',8,96)}</>}
 {a.mode==='image'&&<><label {...mark}>Background image<select aria-label="Background image" disabled={inherited} value={a.assetId} onChange={e=>patch('assetId',e.target.value)}><option value="">Choose project image</option>{(project.media??[]).map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>{select('Background image size','size',['cover','contain','auto'])}{number('Background X (%)','x',0,100)}{number('Background Y (%)','y',0,100)}{select('Background repeat','repeat',['no-repeat','repeat','repeat-x','repeat-y'])}{color('Image overlay color','overlay')}{number('Image overlay opacity (%)','opacity',0,100)}</>}
 {number('Page vertical margin (px)','margin',0,96)}{number('Page padding (px)','padding',0,96)}{number('Page width (%)','width',25,100)}{number('Page max width (px, 0 = fluid)','maxWidth',0,2400)}{number('Page columns','columns',1,4)}{number('Page column gap (px)','gap',0,64)}
 <label {...mark}>Preview orientation<select aria-label="Preview orientation" value={orientation} onChange={e=>setOrientation(e.target.value)}><option value="landscape">Landscape</option><option value="portrait">Portrait</option></select></label></div>
 <div className={'page-surface-preview '+orientation} {...mark}><style>{pageSurfaceCss('.page-surface-example',s,id=>project.media?.find(m=>m.id===id)?.data,palette.background,viewport)}</style><div className="page-surface-example" style={{color:palette.foreground}}><div>Sample heading</div><div>Page content</div></div></div>
 <small>Applies to this page body, not the shared header or footer. On mobile, columns default to one unless overridden. Floated text wrapping keeps its flow layout.</small>
 <button type="button" className="secondary" {...mark} onClick={()=>{onChange(undefined);setViewport('desktop');}}>Reset all page styling</button></>}
 </details>;
}
