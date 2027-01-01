import {z} from 'zod';
import {DesignSelectionSchema} from '../../../packages/design/index.ts';
import {catalogue} from './catalogue.ts';
import {mixSections} from './projects.ts';
import type {LocalPreset} from './featureStore.ts';

export const adminCatalogueKey='mwb-admin-catalogue-v1';
const label=z.string().trim().min(1).max(80);
const id=z.string().regex(/^[a-zA-Z0-9-]{1,80}$/);
const revisionSchema=z.strictObject({
 id,version:z.number().int().min(1).max(100),category:label,subtype:label,preset:label,
 sections:z.array(z.enum(mixSections)).max(mixSections.length),
 theme:DesignSelectionSchema.optional(),
 options:z.strictObject({basket:z.boolean(),message:z.boolean()})
}).superRefine((v,ctx)=>{
 if(new Set(v.sections).size!==v.sections.length||v.options.message&&!v.options.basket||v.options.basket&&!v.sections.includes('menu'))ctx.addIssue({code:'custom',message:'Invalid sections or ordering dependencies'});
});
export type CatalogueRevision=z.infer<typeof revisionSchema>;
export type CatalogueDraft=Omit<CatalogueRevision,'id'|'version'>;
export function validateCatalogue(raw:unknown):CatalogueRevision[]{
 const rows=z.array(revisionSchema).max(200).parse(raw);
 const latest=new Map<string,CatalogueRevision>();
 for(const row of rows){
  const previous=latest.get(row.id);
  if(row.version!==(previous?.version??0)+1)throw Error('Invalid catalogue revision sequence');
  latest.set(row.id,row);
 }
 const names=new Set<string>();
 for(const row of latest.values()){
  const key=JSON.stringify([row.category.toLowerCase(),row.subtype.toLowerCase()]);
  if(names.has(key))throw Error('Duplicate subtype in this category');
  names.add(key);
 }
 return rows;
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
 const next=validateCatalogue([...expected,{...draft,category,id:entryId,version:(old?.version??0)+1}]);
 storage.setItem(adminCatalogueKey,JSON.stringify(next));return next;
}
export function cataloguePreset(row:CatalogueRevision):LocalPreset{
 const v=revisionSchema.parse(row);
 return {id:v.id+'-v'+v.version,name:v.preset,sections:[...v.sections],options:{...v.options},...(v.theme?{theme:structuredClone(v.theme)}:{})};
}
