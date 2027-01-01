import {useState} from 'react';
import {blueprintApprovalKey,blueprintBrand,blueprintCandidates,blueprintThemes,createReferenceDraft,type BlueprintReport,type BlueprintSection,type BlueprintTheme} from './referenceBlueprint.ts';
import type {WorkspaceProject} from './projects.ts';
import {newFeature} from './releasePreview.ts';
const mark=()=>newFeature('0.4.3');
export function ReferenceBlueprintPanel({report,onCreate}:{report:BlueprintReport;onCreate:(project:WorkspaceProject)=>void}){
 const [selected,setSelected]=useState<BlueprintSection[]>([]),[name,setName]=useState(''),[tagline,setTagline]=useState(''),[theme,setTheme]=useState<BlueprintTheme>('coastal'),[approval,setApproval]=useState<string|null>(null),[error,setError]=useState('');
 const candidates=blueprintCandidates(report),active=candidates.filter(c=>selected.includes(c.section)),choices={selected:active.map(c=>c.section),name,tagline,theme};
 let approvalKey:string|null=null;let brand:ReturnType<typeof blueprintBrand>|null=null;
 try{brand=blueprintBrand(choices);approvalKey=blueprintApprovalKey(report,choices);}catch{/* Invalid or incomplete inputs leave approval disabled. */}
 const approved=!!approvalKey&&approval===approvalKey;
 function resetApproval(){setApproval(null);setError('');}
 function toggle(section:BlueprintSection,checked:boolean){resetApproval();setSelected(value=>checked?[...value,section]:value.filter(s=>s!==section));}
 function create(){try{onCreate(createReferenceDraft(report,choices,approval));}catch(e){setError(e instanceof Error?e.message:'Draft creation failed.');}}
 return <section className="reference-card reference-blueprint" aria-label="Selective component blueprint" {...mark()}>
 <div className="blueprint-heading"><div><h2>Selective component blueprint</h2><p className="muted">Choose only the structural ideas you need. Build fresh editable blocks with your own brand, not a copy of the reference.</p></div><span className="pill">{active.length} selected</span></div>
 <div className="blueprint-grid">
 <div className="blueprint-candidates"><h3>Choose components</h3>
 {candidates.length===0?<p className="reference-empty">No eligible components yet. For video, save a visible, user-observed section with an evidence note. Uncertain and unreviewed frames cannot become candidates.</p>:candidates.map(c=><div className="blueprint-candidate" key={c.section} {...mark()}>
 <label className="reference-permission"><input type="checkbox" checked={selected.includes(c.section)} onChange={e=>toggle(c.section,e.target.checked)} aria-label={'Select '+c.label}/><strong>{c.label}</strong></label>
 <ul>{c.evidence.slice(0,4).map((e,i)=><li key={i}>{e.location} · {e.confidence} · {e.pattern}</li>)}</ul>{c.evidence.length>4&&<small>{c.evidence.length-4} additional matching observations</small>}
 </div>)}
 <small className="muted">HTML markers are not proof of visual visibility. Inferred proposals require your review. Unsupported patterns are not imported; form markers offer only a generic call to action.</small></div>
 <div className="blueprint-settings" {...mark()}><h3>Original brand & theme</h3>
 <label>New brand name<input aria-label="Blueprint brand name" maxLength={100} value={name} onChange={e=>{resetApproval();setName(e.target.value);}} placeholder="Your brand"/></label>
 <label>New tagline (optional)<input aria-label="Blueprint tagline" maxLength={180} value={tagline} onChange={e=>{resetApproval();setTagline(e.target.value);}} placeholder="Your own message"/></label>
 <label>Original theme<select aria-label="Blueprint original theme" value={theme} onChange={e=>{resetApproval();setTheme(e.target.value as BlueprintTheme);}}>{Object.entries(blueprintThemes).map(([id,t])=><option key={id} value={id}>{t.label}</option>)}</select></label>
 {brand&&<div className="blueprint-swatches" aria-label="Original theme palette">{Object.entries(brand.palette).map(([key,color])=><div key={key} title={key+' '+color}><span style={{backgroundColor:color}}/><small>{key}</small></div>)}</div>}
 <div className="blueprint-order"><strong>New draft order</strong>{active.length? <ol>{active.map(c=><li key={c.section}>{c.label}</li>)}</ol>:<small className="muted">No components selected.</small>}<small>Builder starter order. Rearrange components in the editor.</small></div>
 <p className="muted">No reference text, images, logos, links, scripts, styling, code or review notes will be copied. The source and existing projects remain unchanged.</p>
 <label className="reference-permission" {...mark()}><input type="checkbox" aria-label="Approve selected blueprint" disabled={!approvalKey} checked={approved} onChange={e=>{setApproval(e.target.checked?approvalKey:null);setError('');}}/>I approve these components and this original brand for a new independent draft.</label>
 <button className="primary" {...mark()} disabled={!approved} onClick={create}>Create approved new draft</button>
 {error&&<p className="warning" role="alert">{error}</p>}</div>
 </div></section>;
}
