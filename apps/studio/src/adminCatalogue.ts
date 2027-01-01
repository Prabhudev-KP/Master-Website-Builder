import {z} from 'zod';
import {DesignSelectionSchema} from '../../../packages/design/index.ts';
import {catalogue} from './catalogue.ts';
import {mixSections,newProject} from './projects.ts';
import {defaultBrand} from './branding.ts';
import {toPortable,previewHTML} from './portable.ts';
import {renderStatic} from '../../../packages/export-static/render.ts';
import type {CataloguePin} from './cataloguePin.ts';
import type {LocalPreset} from './featureStore.ts';

export const adminCatalogueKey='mwb-admin-catalogue-v1';
const label=z.string().trim().min(1).max(80);
const id=z.string().regex(/^[a-zA-Z0-9-]{1,80}$/);
const states=['draft','tested','approved','published','superseded','retired','disabled'] as const;
const revisionSchema=z.strictObject({
 id,version:z.number().int().min(1).max(100),category:label,subtype:label,preset:label,
 sections:z.array(z.enum(mixSections)).max(mixSections.length),
 theme:DesignSelectionSchema.optional(),
 status:z.enum(states).optional(),
 options:z.strictObject({basket:z.boolean(),message:z.boolean()})
}).superRefine((v,ctx)=>{
 if(new Set(v.sections).size!==v.sections.length||v.options.message&&!v.options.basket||v.options.basket&&!v.sections.includes('menu'))ctx.addIssue({code:'custom',message:'Invalid sections or ordering dependencies'});
});
export type CatalogueRevision=z.infer<typeof revisionSchema>;
export type CatalogueDraft=Omit<CatalogueRevision,'id'|'version'|'status'>;
export function validateCatalogue(raw:unknown):CatalogueRevision[]{
 const rows=z.array(revisionSchema).max(200).parse(raw);
 const latest=new Map<string,CatalogueRevision>();
 for(const row of rows){
  const previous=latest.get(row.id);
  if(row.version!==(previous?.version??0)+1)throw Error('Invalid catalogue revision sequence');
  latest.set(row.id,row);
 }
 // v0.3.0/0.3.1 exposed the latest revision immediately. Preserve that behavior
 // on upgrade; the old store is not rewritten until an explicit mutation.
 const legacyLatest=new Map<string,number>();
 for(const row of rows)if(!row.status)legacyLatest.set(row.id,row.version);
 const normalized=rows.map(row=>({...row,status:row.status??(legacyLatest.get(row.id)===row.version?'published':'superseded') as NonNullable<CatalogueRevision['status']>}));
 const publishedIds=new Set<string>(),publishedNames=new Set<string>();
 for(const row of normalized.filter(r=>r.status==='published')){
  const name=JSON.stringify([row.category.toLowerCase(),row.subtype.toLowerCase()]);
  if(publishedIds.has(row.id)||publishedNames.has(name))throw Error('Duplicate published catalogue entry');
  publishedIds.add(row.id);publishedNames.add(name);
 }
 const names=new Set<string>();
 for(const row of latest.values()){
  const key=JSON.stringify([row.category.toLowerCase(),row.subtype.toLowerCase()]);
  if(names.has(key))throw Error('Duplicate subtype in this category');
  names.add(key);
 }
 return normalized;
}
export function currentCatalogue(rows:CatalogueRevision[]):CatalogueRevision[]{
 return [...new Map(rows.map(row=>[row.id,row])).values()];
}
export function catalogueCategories(rows:CatalogueRevision[]):string[]{
 return [...new Map([...catalogue,...currentCatalogue(rows).map(r=>r.category)].map(name=>[name.toLowerCase(),name])).values()];
}
export function readCatalogue(storage:Pick<Storage,'getItem'>):CatalogueRevision[]{
 const raw=storage.getItem(adminCatalogueKey);return raw===null?[]:validateCatalogue(JSON.parse(raw));
}
export function saveCatalogueRevision(storage:Pick<Storage,'getItem'|'setItem'>,expected:CatalogueRevision[],draft:CatalogueDraft,entryId:string):CatalogueRevision[]{
 if(JSON.stringify(readCatalogue(storage))!==JSON.stringify(expected))throw Error('Catalogue changed in another tab. Reload before editing.');
 const old=currentCatalogue(expected).find(r=>r.id===entryId);
 const category=catalogueCategories(expected).find(c=>c.toLowerCase()===draft.category.trim().toLowerCase())??draft.category;
 const next=validateCatalogue([...expected,{...draft,category,id:entryId,version:(old?.version??0)+1,status:'draft'}]);
 storage.setItem(adminCatalogueKey,JSON.stringify(next));return next;
}
export function cataloguePreset(row:CatalogueRevision):LocalPreset{
 const v=revisionSchema.parse(row);
 return {id:v.id+'-v'+v.version,name:v.preset,cataloguePin:{id:v.id,version:v.version},sections:[...v.sections],options:{...v.options},...(v.theme?{theme:structuredClone(v.theme)}:{})};
}

export function publishedCatalogue(rows:CatalogueRevision[]):CatalogueRevision[]{return validateCatalogue(rows).filter(r=>r.status==='published');}
export function assertPublishedPin(rows:CatalogueRevision[],pin:CataloguePin){
 if(!publishedCatalogue(rows).some(r=>r.id===pin.id&&r.version===pin.version))throw Error('This starter is no longer published. Return to the catalogue and select the current revision.');
}
export function testCatalogueRevision(row:CatalogueRevision){
 const v=revisionSchema.parse(row);
 const project=newProject('mix',{...structuredClone(defaultBrand),name:'Catalogue test site',tagline:'Synthetic starter preview',...(v.theme?{design:v.theme}:{})},v.sections);
 // Synthetic destination exists only in the isolated build; never stored or sent.
 const portable=toPortable(project,{...v.options,destination:v.options.message?'10000000000':''});
 const rendered=renderStatic(portable);
 const html=previewHTML(portable,'home','',rendered).replace(/<script[\s\S]*?<\/script>/gi,'').replace(/ href="[^"]*"/g,'');
 return {html,pages:portable.pages.length,files:rendered.files.size+rendered.binaryFiles.size,features:rendered.features.map(f=>f.id)};
}
export type LifecycleAction='preview-test'|'approve'|'publish'|'retire'|'rollback'|'emergency-disable'|'recover';
export function transitionCatalogue(storage:Pick<Storage,'getItem'|'setItem'>,expected:CatalogueRevision[],pin:CataloguePin,action:LifecycleAction):CatalogueRevision[]{
 const rows=readCatalogue(storage);
 if(JSON.stringify(rows)!==JSON.stringify(expected))throw Error('Catalogue changed in another tab. Reload before editing.');
 const row=rows.find(r=>r.id===pin.id&&r.version===pin.version);
 if(!row)throw Error('Catalogue revision not found');
 const required:Record<LifecycleAction,NonNullable<CatalogueRevision['status']>[]>={
  'preview-test':['draft'],approve:['tested'],publish:['approved'],retire:['published'],rollback:['superseded','retired'],'emergency-disable':['published','superseded','retired'],recover:['disabled']
 };
 if(!required[action].includes(row.status!))throw Error('Invalid catalogue lifecycle transition');
 if(action==='preview-test'||action==='publish'||action==='rollback'||action==='recover')testCatalogueRevision(row);
 const target:Record<LifecycleAction,NonNullable<CatalogueRevision['status']>>={'preview-test':'tested',approve:'approved',publish:'published',retire:'retired',rollback:'published','emergency-disable':'disabled',recover:'retired'};
 const next=validateCatalogue(rows.map(r=>r.id!==pin.id?r:r.version===pin.version?{...r,status:target[action]}:(action==='publish'||action==='rollback')&&r.status==='published'?{...r,status:'superseded'}:r));
 storage.setItem(adminCatalogueKey,JSON.stringify(next));return next;
}
