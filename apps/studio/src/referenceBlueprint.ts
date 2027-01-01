import type {ReferenceReport} from '../../../packages/reference/index.ts';
import type {URLReferenceReport} from '../../../packages/reference/url.ts';
import {timestamp,type VideoReport} from '../../../packages/reference/video.ts';
import {newProject,mixLabels,type MixSection} from './projects.ts';
import {paletteFrom,validateBrand,type Brand} from './branding.ts';

export type BlueprintReport=ReferenceReport|URLReferenceReport|VideoReport;
export const blueprintSections=['header','hero','intro','feature','faq','cta','footer'] as const satisfies readonly MixSection[];
export type BlueprintSection=typeof blueprintSections[number];
export type Evidence={location:string;confidence:'Source marker'|'Inferred proposal'|'User-observed';pattern:string};
export type BlueprintCandidate={section:BlueprintSection;label:string;evidence:Evidence[]};
const mapping:Readonly<Record<string,BlueprintSection>>={
 'Header / navigation':'header',Navigation:'header',Hero:'hero','Main content':'intro','Content section':'intro',Heading:'intro',About:'intro','Suggested section':'intro',
 'Article or card':'feature','Features / services':'feature','Repeated cards':'feature','Repeated Articles':'feature','Repeated Card/grid hints':'feature',Gallery:'feature',Pricing:'feature',Testimonials:'feature',
 FAQ:'faq','Contact / action':'cta',Form:'cta',Footer:'footer'
};
export function blueprintCandidates(report:BlueprintReport):BlueprintCandidate[]{
 const found=new Map<BlueprintSection,Evidence[]>();
 function add(section:BlueprintSection,evidence:Evidence){const rows=found.get(section)??[];rows.push(evidence);found.set(section,rows);}
 if('frames' in report){
  for(const f of report.frames){const r=f.review;if(r?.confidence==='observed'&&r.note.trim()&&r.pattern!=='unknown'&&blueprintSections.includes(r.pattern))add(r.pattern,{location:timestamp(f.timeMs),confidence:'User-observed',pattern:mixLabels[r.pattern]});}
 }else{
  for(const row of report.observations){const section=Object.hasOwn(mapping,row.pattern)?mapping[row.pattern]:undefined;if(section&&!row.evidence.includes('(hidden marker present)'))add(section,{location:'Line '+row.line,confidence:row.confidence==='observed'?'Source marker':'Inferred proposal',pattern:row.pattern});}
 }
 return blueprintSections.flatMap(section=>{const evidence=found.get(section);return evidence?[{section,label:mixLabels[section],evidence}]:[];});
}
export const blueprintThemes={
 coastal:{label:'Coastal · light',primary:'#18756d',secondary:'#385fa3',mode:'light',font:'modern'},
 editorial:{label:'Editorial · light',primary:'#9b4233',secondary:'#596f44',mode:'light',font:'classic'},
 midnight:{label:'Midnight · dark',primary:'#66c4bb',secondary:'#bda1ef',mode:'dark',font:'modern'}
} as const;
export type BlueprintTheme=keyof typeof blueprintThemes;
export type BlueprintChoices={selected:readonly BlueprintSection[];name:string;tagline:string;theme:BlueprintTheme};
export function blueprintBrand(choices:BlueprintChoices):Brand{
 if(!Object.hasOwn(blueprintThemes,choices.theme))throw Error('Choose an available original theme.');
 const theme=blueprintThemes[choices.theme];
 return validateBrand({name:choices.name.trim(),tagline:choices.tagline.trim(),logo:'',logoSize:42,palette:paletteFrom(theme.primary,theme.secondary,theme.mode),font:theme.font,mode:theme.mode});
}
function validateSelection(report:BlueprintReport,choices:BlueprintChoices){
 const available=new Set(blueprintCandidates(report).map(c=>c.section));
 if(!choices.selected.length||new Set(choices.selected).size!==choices.selected.length||choices.selected.some(s=>!available.has(s)))throw Error('Choose at least one supported blueprint section from the current evidence.');
 return blueprintSections.filter(s=>choices.selected.includes(s));
}
// Session-only approval receipt. Changes to evidence, brand or selection invalidate it.
// No report excerpts, URLs, pixels or review notes are passed to the project factory.
export function blueprintApprovalKey(report:BlueprintReport,choices:BlueprintChoices){
 const selected=validateSelection(report,choices);const brand=blueprintBrand(choices);
 return JSON.stringify({report,selected,brand});
}
export function createReferenceDraft(report:BlueprintReport,choices:BlueprintChoices,approval:string|null){
 if(!approval||approval!==blueprintApprovalKey(report,choices))throw Error('Review and approve the current selection and original brand before creating a draft.');
 return newProject('mix',blueprintBrand(choices),validateSelection(report,choices));
}
