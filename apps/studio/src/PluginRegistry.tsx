import {recordAudit} from './adminAudit.ts';
import {useState} from 'react';
import {presets} from '../../../packages/design/index.ts';
import {mixLabels} from './projects.ts';
import {composeManifest,parseManifest,readRegistry,registerManifest,registeredConfiguration,type PluginManifest} from './pluginRegistry.ts';
import type {CatalogueDraft} from './adminCatalogue.ts';
import {newFeature} from './releasePreview.ts';
const mark=()=>newFeature('0.3.1');
const example:PluginManifest={schemaVersion:1,id:'bakery-starter',version:'1.0.0',name:'Bakery starter',blocks:['header','hero','menu','footer'],theme:{version:1,aesthetic:'cozy',intensity:100},features:['basket'],requires:[],conflicts:[],permissions:['local-basket']};
type Configuration=Pick<CatalogueDraft,'sections'|'theme'|'options'>;
export function PluginRegistry({onUse}:{onUse:(configuration:Configuration)=>void}){
 const [initial]=useState(()=>{try{return {rows:readRegistry(localStorage),error:''};}catch(e){return {rows:[] as PluginManifest[],error:e instanceof Error?e.message:'Storage unavailable'};}});
 const [rows,setRows]=useState(initial.rows),[source,setSource]=useState(''),[review,setReview]=useState<{manifest:PluginManifest;configuration:Configuration}|null>(null),[approval,setApproval]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 function change(value:string){setSource(value);setReview(null);setApproval(false);setError('');setNotice('');}
 function inspect(){try{const manifest=parseManifest(source);const configuration=composeManifest(manifest,rows);setReview({manifest,configuration});setApproval(false);setError('');setNotice('');}catch(e){setReview(null);setApproval(false);setError(e instanceof Error?e.message:'Invalid manifest');}}
 function register(){if(!review||!approval)return;try{setRows(registerManifest(localStorage,rows,review.manifest));const warning=recordAudit({action:'register-manifest',target:review.manifest.id,version:review.manifest.version});change('');setNotice('Manifest reviewed and registered locally.'+warning);}catch(e){setError(e instanceof Error?e.message:'Registration failed');setReview(null);setApproval(false);}}
 return <details className="plugin-registry" {...mark()}><summary>Plugin & capability registry</summary>
 <p className="muted">Register declarative bundles of supported blocks, themes and features. Nothing executes, downloads or installs external code.</p>
 {initial.error?<p role="alert" className="warning">Registry unavailable: {initial.error}. Stored data is unchanged.</p>:<div className="preset-store-grid">
 <div className="preset-form" {...mark()}><h2>Review manifest</h2><button className="secondary" onClick={()=>change(JSON.stringify(example,null,2))}>Load example manifest</button>
 <label>Plugin manifest JSON<textarea rows={12} maxLength={16000} value={source} onChange={e=>change(e.target.value)} spellCheck={false}/></label>
 <button className="secondary" disabled={!source.trim()} onClick={inspect}>Validate manifest</button>
 {review&&<article className="feature-row" {...mark()}><strong>{review.manifest.name} · {review.manifest.version}</strong><small>ID: {review.manifest.id}</small><small>Blocks: {review.configuration.sections.map(s=>mixLabels[s]).join(', ')||'None'}</small><small>Theme: {review.configuration.theme?presets[review.configuration.theme.aesthetic].name:'None'}</small><small>Features: {review.configuration.options.message?'Basket + message enquiry':review.configuration.options.basket?'Basket':'None'}</small><small>Dependencies: {review.manifest.requires.map(r=>r.id+' @ '+r.version).join(', ')||'None'}</small><small>Conflicts: {review.manifest.conflicts.join(', ')||'None'}</small><small>Permissions: {review.manifest.permissions.join(', ')||'None'}</small><label><input type="checkbox" checked={approval} onChange={e=>setApproval(e.target.checked)}/> Approve this exact manifest</label><button className="primary" disabled={!approval} onClick={register}>Register reviewed manifest</button></article>}
 {notice&&<p role="status">{notice}</p>}{error&&<p role="alert" className="warning">{error}</p>}</div>
 <div className="preset-list"><h2>Registered capabilities</h2>{!rows.length&&<p className="muted">No registered manifests.</p>}{rows.map(m=>{const c=registeredConfiguration(m,rows);return <article className="feature-row" key={m.id} {...mark()}><strong>{m.name} · {m.version}</strong><small>{m.id} · {c.sections.length} blocks · {c.theme?presets[c.theme.aesthetic].name:'No theme'}</small><button className="secondary" onClick={()=>{onUse(c);setNotice('Configuration copied to the catalogue form. Review before saving.');}}>Use {m.name} configuration</button><details><summary>Registered manifest</summary><pre>{JSON.stringify(m,null,2)}</pre></details></article>;})}</div>
 </div>}</details>;
}
