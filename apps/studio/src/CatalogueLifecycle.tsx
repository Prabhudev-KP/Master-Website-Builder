import {recordAudit} from './adminAudit.ts';
import {useState} from 'react';
import {testCatalogueRevision,transitionCatalogue,type CatalogueRevision,type LifecycleAction} from './adminCatalogue.ts';
import {newFeature} from './releasePreview.ts';
import {mixLabels} from './projects.ts';
const mark=()=>newFeature('0.3.2','0.3.3');
export function CatalogueLifecycle({rows,row,onSave}:{rows:CatalogueRevision[];row:CatalogueRevision;onSave:(rows:CatalogueRevision[])=>void}){
 const [preview,setPreview]=useState<ReturnType<typeof testCatalogueRevision>|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[confirm,setConfirm]=useState<LifecycleAction|null>(null);
 const pin={id:row.id,version:row.version};
 function action(kind:LifecycleAction){try{
  const next=transitionCatalogue(localStorage,rows,pin,kind);const warning=recordAudit({action:kind,target:row.id,version:row.version});onSave(next);setError('');setConfirm(null);setNotice((kind==='preview-test'?'Synthetic build test passed.':kind==='approve'?'Revision approved.':kind==='publish'?'Revision published.':kind==='retire'?'Revision retired.':kind==='emergency-disable'?'Revision disabled for new projects.':kind==='recover'?'Revision recovered to retired status.':'Previous revision restored.')+warning);
 }catch(e){setError(e instanceof Error?e.message:'Unable to change release');setConfirm(null);}}
 function inspect(){try{setPreview(testCatalogueRevision(row));setError('');}catch(e){setError(e instanceof Error?e.message:'Preview failed');}}
 const destructive=row.status==='published'?'retire':row.status==='superseded'||row.status==='retired'?'rollback':null;
 return <div className="catalogue-release" {...mark()} aria-label={'Release v'+row.version+' '+row.subtype}>
 <div className="section-title"><b>Release v{row.version}</b><span className="pill">{row.status}</span></div>
 <small>{row.sections.map(s=>mixLabels[s]).join(' · ')||'Empty canvas'}</small>
 <div className="home-actions"><button className="secondary" onClick={inspect}>Preview v{row.version}</button>
 {row.status==='draft'&&<button className="secondary" disabled={!preview} onClick={()=>action('preview-test')}>Test v{row.version}</button>}
 {row.status==='tested'&&<button className="primary" disabled={!preview} onClick={()=>action('approve')}>Approve v{row.version}</button>}
 {row.status==='approved'&&<button className="primary" onClick={()=>setConfirm('publish')}>Publish v{row.version}</button>}
 {(row.status==='published'||row.status==='superseded'||row.status==='retired')&&<button className="danger" {...newFeature('0.3.3')} onClick={()=>setConfirm('emergency-disable')}>Emergency disable v{row.version}</button>}{row.status==='disabled'&&<button className="secondary" {...newFeature('0.3.3')} onClick={()=>setConfirm('recover')}>Recover disabled v{row.version}</button>}
 {destructive&&<button className="secondary" onClick={()=>setConfirm(destructive)}>{destructive==='retire'?'Retire':'Rollback to'} v{row.version}</button>}</div>
 {preview&&<div className="catalogue-release-preview"><small>Synthetic, non-interactive preview · {preview.pages} page(s) · {preview.files} generated files</small><small>Resolved features: {preview.features.join(', ')}</small><iframe title={'Catalogue preview v'+row.version} sandbox="" tabIndex={-1} srcDoc={preview.html}/><button className="secondary" onClick={()=>setPreview(null)}>Close preview</button></div>}
 {confirm&&<div className="delete-confirm"><p>{confirm==='emergency-disable'?'Disable this version immediately for new projects and rollback? Existing projects are unchanged.':confirm==='recover'?'Re-test this disabled revision and return it to retired status? A separate rollback is required to publish it.':confirm==='retire'?'Hide this starter from new projects? Existing projects are unchanged.':confirm==='rollback'?'Make this tested historical version available again? Existing projects retain their versions.':'Make this approved version available for new projects? Existing projects retain their versions.'}</p><button className="primary" onClick={()=>action(confirm)}>Confirm {confirm} v{row.version}</button><button className="secondary" onClick={()=>setConfirm(null)}>Cancel</button></div>}
 {notice&&<p role="status">{notice}</p>}{error&&<p role="alert" className="warning">{error}</p>}
 </div>;
}
