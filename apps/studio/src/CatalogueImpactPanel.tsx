import {useState} from 'react';
import {catalogueImpact,planCatalogueMigration,type CatalogueReference,type MigrationChoices} from './catalogueImpact.ts';
import type {CatalogueRevision} from './adminCatalogue.ts';
import type {CataloguePin} from './cataloguePin.ts';
import {mixLabels,type WorkspaceProject} from './projects.ts';
import {newFeature} from './releasePreview.ts';
const mark=()=>newFeature('0.3.3');
export type CatalogueImpactActions={
 projects:WorkspaceProject[];
 readReferences:()=>Promise<CatalogueReference[]>;
 removeDraft:(pin:CataloguePin)=>Promise<string>;
 migrate:(source:WorkspaceProject,target:CataloguePin,choices:MigrationChoices)=>Promise<string>;
};
export function CatalogueImpactPanel({rows,actions}:{rows:CatalogueRevision[];actions:CatalogueImpactActions}){
 const [selected,setSelected]=useState(''),[refs,setRefs]=useState<CatalogueReference[]|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[sourceId,setSourceId]=useState(''),[choices,setChoices]=useState<MigrationChoices>({theme:false,features:false}),[review,setReview]=useState<{source:WorkspaceProject;target:CataloguePin;choices:MigrationChoices;report:ReturnType<typeof planCatalogueMigration>}|null>(null),[confirm,setConfirm]=useState(false);
 const row=rows.find(r=>r.id+':'+r.version===selected);
 const pin=row?{id:row.id,version:row.version}:undefined;
 const impact=pin&&refs?catalogueImpact(rows,pin,refs):undefined;
 const candidates=impact?.target&&impact.target.version!==row?.version?actions.projects.filter(p=>!p.archived&&p.cataloguePin?.id===row?.id&&p.cataloguePin?.version===row?.version):[];
 function clear(){setRefs(null);setReview(null);setConfirm(false);setError('');setNotice('');setSourceId('');}
 async function refresh(){setBusy(true);setError('');setNotice('');setReview(null);setConfirm(false);try{setRefs(await actions.readReferences());}catch(e){setRefs(null);setError(e instanceof Error?e.message:'References unavailable');}finally{setBusy(false);}}
 function plan(){if(!impact?.target)return;try{const source=actions.projects.find(p=>p.id===sourceId);if(!source)throw Error('Choose a project.');const target={id:impact.target.id,version:impact.target.version};setReview({source,target,choices:{...choices},report:planCatalogueMigration(rows,source,target,choices)});setError('');}catch(e){setReview(null);setError(e instanceof Error?e.message:'Migration blocked');}}
 async function migrate(){if(!review)return;setBusy(true);setError('');try{const warning=await actions.migrate(review.source,review.target,review.choices);setNotice('Migrated copy created. Original project is unchanged.'+warning);setReview(null);setRefs(await actions.readReferences());}catch(e){setError(e instanceof Error?e.message:'Migration failed');}finally{setBusy(false);}}
 async function remove(){if(!pin||!confirm)return;setBusy(true);setError('');try{const warning=await actions.removeDraft(pin);setSelected('');clear();setNotice('Unused draft removed.'+warning);}catch(e){setError(e instanceof Error?e.message:'Removal blocked');}finally{setBusy(false);setConfirm(false);}}
 return <details className="plugin-registry" {...mark()}><summary>Catalogue impact & migration</summary>
 <p className="muted">Inspect local projects and snapshots before changing a release. Migrate as an independent copy, never overwrite the original.</p>
 <div className="preset-form"><label>Analyse revision<select value={selected} disabled={busy} onChange={e=>{setSelected(e.target.value);clear();}}><option value="">Choose revision</option>{rows.map(r=><option key={r.id+':'+r.version} value={r.id+':'+r.version}>{r.subtype} · v{r.version} · {r.status}</option>)}</select></label>
 <button className="secondary" disabled={!row||busy} onClick={()=>void refresh()}>Generate impact report</button>
 {impact&&<div className="feature-row" {...mark()}><strong>{impact.projects.length} pinned project(s) · {impact.snapshots.length} snapshot(s)</strong><small>{impact.projects.filter(p=>p.archived).length} archived project(s) · {impact.unresolved.length} unresolved reference(s) in workspace</small>
 {impact.exact.map(r=><small key={r.kind+':'+r.projectId+':'+(r.snapshotId??'')}>{r.projectName} · {r.kind}{r.archived?' · archived':''}</small>)}
 {impact.removeReason?<p className="muted">Removal blocked: {impact.removeReason}</p>:<><button className="secondary" disabled={busy} onClick={()=>setConfirm(true)}>Remove unused draft</button>{confirm&&<div className="delete-confirm"><p>Remove this never-published draft? References will be checked again.</p><button className="danger" disabled={busy} onClick={()=>void remove()}>Confirm draft removal</button><button className="secondary" onClick={()=>setConfirm(false)}>Cancel</button></div>}</>}
 {impact.target&&impact.target.version!==row?.version&&<div className="feature-row"><strong>Migration target: v{impact.target.version}</strong><label>Project to migrate<select value={sourceId} disabled={busy} onChange={e=>{setSourceId(e.target.value);setReview(null);}}><option value="">Choose project</option>{candidates.map(p=><option key={p.id} value={p.id}>{p.projectName??p.brand.name}</option>)}</select></label>
 <label><input type="checkbox" checked={choices.theme} onChange={e=>{setChoices(c=>({...c,theme:e.target.checked}));setReview(null);}}/> Apply target theme</label><label><input type="checkbox" checked={choices.features} onChange={e=>{setChoices(c=>({...c,features:e.target.checked}));setReview(null);}}/> Apply target ordering features</label><button className="secondary" disabled={!sourceId||busy} onClick={plan}>Review migration</button>
 {review&&<div className="feature-row"><strong>Copy migration review</strong><small>Added starter sections: {review.report.added.map(x=>mixLabels[x]).join(', ')||'None'}</small><small>Removed starter sections: {review.report.removed.map(x=>mixLabels[x]).join(', ')||'None'}</small><small>Section changes are manual. All original content is preserved.</small><small>Theme: {review.choices.theme?'Apply target':'Keep project'} · Ordering: {review.choices.features?'Apply target':'Keep project'}</small><small>Resolved features: {review.report.selected.join(', ')}</small>{review.report.needsDestination&&<small>Set enquiry destination in the copy before export.</small>}<button className="primary" disabled={busy} onClick={()=>void migrate()}>Create migrated copy</button></div>}</div>}
 </div>}
 {notice&&<p role="status">{notice}</p>}{error&&<p role="alert" className="warning">{error}</p>}</div></details>;
}
