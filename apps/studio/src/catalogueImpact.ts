import {readCatalogue,validateCatalogue,adminCatalogueKey,publishedCatalogue,type CatalogueRevision} from './adminCatalogue.ts';
import type {CataloguePin} from './cataloguePin.ts';
import {validateProject,validateOptions,type WorkspaceProject} from './projects.ts';
import {hasVisibleMenu} from './featureStore.ts';
import {toPortable} from './portable.ts';
import {resolveFeatures} from '../../../packages/resolver/index.ts';
import type {ProjectSnapshot} from './snapshots.ts';
export type CatalogueReference={kind:'project'|'snapshot';projectId:string;projectName:string;archived:boolean;pin:CataloguePin;snapshotId?:string};
export function referencesForProjects(projects:WorkspaceProject[],snapshots:ProjectSnapshot[]=[]):CatalogueReference[]{
 const refs:CatalogueReference[]=[];
 for(const p of projects)if(p.cataloguePin)refs.push({kind:'project',projectId:p.id,projectName:p.projectName??p.brand.name,archived:!!p.archived,pin:p.cataloguePin});
 for(const s of snapshots){const p=s.project;if(p.cataloguePin)refs.push({kind:'snapshot',projectId:p.id,projectName:p.projectName??p.brand.name,archived:!!projects.find(x=>x.id===p.id)?.archived,pin:p.cataloguePin,snapshotId:s.id});}
 return refs;
}
export function catalogueImpact(rows:CatalogueRevision[],pin:CataloguePin,refs:CatalogueReference[]){
 const row=rows.find(r=>r.id===pin.id&&r.version===pin.version);
 if(!row)throw Error('Catalogue revision is missing');
 const exact=refs.filter(r=>r.pin.id===pin.id&&r.pin.version===pin.version);
 const target=publishedCatalogue(rows).find(r=>r.id===pin.id);
 const latest=rows.filter(r=>r.id===pin.id).at(-1);
 const removeReason=row.status!=='draft'?'Only never-published drafts may be removed.':latest?.version!==row.version?'Only the latest draft may be removed.':exact.length?'This revision is referenced by a project or snapshot.':'';
 return {row,exact,target,removeReason,unresolved:refs.filter(r=>!rows.some(v=>v.id===r.pin.id&&v.version===r.pin.version)),projects:exact.filter(r=>r.kind==='project'),snapshots:exact.filter(r=>r.kind==='snapshot')};
}
export function removeCatalogueDraft(storage:Pick<Storage,'getItem'|'setItem'>,expected:CatalogueRevision[],pin:CataloguePin,refs:CatalogueReference[]){
 const rows=readCatalogue(storage);
 if(JSON.stringify(rows)!==JSON.stringify(expected))throw Error('Catalogue changed in another tab. Reload before editing.');
 const impact=catalogueImpact(rows,pin,refs);if(impact.removeReason)throw Error(impact.removeReason);
 const next=validateCatalogue(rows.filter(r=>!(r.id===pin.id&&r.version===pin.version)));
 storage.setItem(adminCatalogueKey,JSON.stringify(next));return next;
}
export type MigrationChoices={theme:boolean;features:boolean};
export function planCatalogueMigration(rows:CatalogueRevision[],source:WorkspaceProject,targetPin:CataloguePin,choices:MigrationChoices){
 const p=validateProject(source),pin=p.cataloguePin;
 if(!pin||p.archived)throw Error('Select an active pinned project.');
 if(pin.id!==targetPin.id||pin.version===targetPin.version)throw Error('Choose a different published revision of the same subtype.');
 const origin=rows.find(r=>r.id===pin.id&&r.version===pin.version),target=publishedCatalogue(rows).find(r=>r.id===targetPin.id&&r.version===targetPin.version);
 if(!origin||!target)throw Error('Source revision is unavailable or target is not published.');
 const added=target.sections.filter(s=>!origin.sections.includes(s)),removed=origin.sections.filter(s=>!target.sections.includes(s));
 if(choices.theme&&p.brand.designStudio?.locked)throw Error('The project aesthetic is locked. Keep its existing theme or unlock it first.');
 if(choices.features&&target.options.basket&&!hasVisibleMenu(p))throw Error('The target requires a menu. Add a visible menu in the editor before applying ordering features.');
 const opts=validateOptions(p.exportOptions);
 const candidate=validateProject({...p,cataloguePin:targetPin,
  brand:choices.theme?{...p.brand,design:target.theme?structuredClone(target.theme):undefined}:p.brand,
  exportOptions:choices.features?{...target.options,destination:target.options.message&&opts.message?opts.destination:''}:opts});
 const selected=resolveFeatures(toPortable(candidate)).selected;
 return {candidate,added,removed,selected,needsDestination:!!candidate.exportOptions?.message&&!candidate.exportOptions.destination};
}
