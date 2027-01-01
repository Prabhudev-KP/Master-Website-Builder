import {z} from 'zod';
import {ComponentStyleSchema} from '../../../packages/design/index.ts';
import {type buildAIContext,contextMaxBytes,permittedStyleFields,permittedTextFields,suggestionStyleFields,type ContextTarget} from './aiContext.ts';
import {validateProject,type WorkspaceProject} from './projects.ts';
import {pageList,siteOf,pageData} from './pages.ts';
import {assertProjectLocks,layerEntries} from './layers.ts';
const alias=z.string().regex(/^(?:page-[1-9][0-9]?|shared-layout)\/node-[1-9][0-9]{0,3}$/);
const contextId=z.string().regex(/^ctx-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/);
const plainText=z.string().max(1000).refine(s=>!!s.trim()&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]|<\/?[a-z][^>]*>|(?:javascript|vbscript|data|file):/i.test(s),'Use plain text, not markup, scripts or executable URLs.');
const reason=plainText.refine(s=>s.length<=240,'Reason is too long.').optional();
const textChange=z.strictObject({op:z.literal('setText'),node:alias,field:z.enum(['label','eyebrow','title','description','name','text','quote','question','answer','alt','caption']),value:plainText,reason});
const styleChange=z.strictObject({op:z.literal('setStyle'),node:alias,field:z.enum(suggestionStyleFields),value:z.union([z.number(),z.string().max(20)]),reason});
export const SuggestionSchema=z.strictObject({schema:z.literal('mwb-ai-suggestions'),version:z.literal(1),contextId,baseRevision:z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),changes:z.array(z.discriminatedUnion('op',[textChange,styleChange])).min(1).max(25)});
export type AISuggestions=z.infer<typeof SuggestionSchema>;
export type AIReceipt={contextId:string;projectId:string;baseRevision:number;targets:ContextTarget[]};
export const receiptLimit=12;
export function createAIReceipt(project:WorkspaceProject,context:ReturnType<typeof buildAIContext>):AIReceipt{
 if(context.sourceProjectId!==project.id||context.envelope.baseRevision!==project.updated)throw Error('Context revision is no longer current.');
 return {contextId:context.envelope.contextId,projectId:project.id,baseRevision:project.updated,targets:context.targets.map(t=>({...t}))};
}
export function rememberAIReceipt(previous:readonly AIReceipt[],receipt:AIReceipt):AIReceipt[]{
 return [...previous.filter(r=>r.contextId!==receipt.contextId),receipt].slice(-receiptLimit);
}
// Parse untrusted input strictly, without evaluating it or accepting arbitrary paths.
export function parseSuggestions(raw:string):AISuggestions{
 if(!raw.trim())throw Error('Paste or upload a JSON suggestion object.');
 if(new TextEncoder().encode(raw).byteLength>contextMaxBytes)throw Error('Suggestion file exceeds 64 KB.');
 let data:unknown;try{data=JSON.parse(raw);}catch{throw Error('Invalid JSON. Supply only the JSON object, without Markdown fences or commentary.');}
 // Reject prototype-sensitive keys even if a library parser would ignore them.
 const stack:unknown[]=[data];while(stack.length){const value=stack.pop();if(value&&typeof value==='object'){for(const key of Object.keys(value)){if(['__proto__','prototype','constructor'].includes(key))throw Error('Forbidden object key.');stack.push((value as Record<string,unknown>)[key]);}}}
 // JSON.parse accepts duplicate keys; reject the ambiguity before schema validation.
 const tokens=raw.match(/"(?:\\.|[^"\\])*"|[{}\[\]:,]|[^\s{}\[\]:,"]+/g)??[];
 const frames:(Set<string>|null)[]=[];
 for(let i=0;i<tokens.length;i++){const token=tokens[i]!;if(token==='{')frames.push(new Set());else if(token==='[')frames.push(null);else if(token==='}'||token===']')frames.pop();else if(token.startsWith('"')&&tokens[i+1]===':'){const keys=frames.at(-1);if(keys){const key=JSON.parse(token) as string;if(keys.has(key))throw Error('Duplicate JSON object key.');keys.add(key);}}}
 const parsed=SuggestionSchema.safeParse(data);
 if(!parsed.success){const issue=parsed.error.issues[0];throw Error('Unsupported suggestion format at '+(issue?.path.join('.')||'response')+'. Allowed operations: setText and setStyle only.');}
 return parsed.data;
}
export type ValidatedSuggestion={change:AISuggestions['changes'][number];target:ContextTarget;before:string|number|null;after:string|number|null};
function fieldValue(block:ReturnType<typeof layerEntries>[number]['block'],change:AISuggestions['changes'][number]){
 const value=change.op==='setText'?(block.props as Record<string,unknown>)[change.field]:block.props.design?.[change.field];
 return typeof value==='string'||typeof value==='number'?value:null;
}
// Full validation on a private clone only. No project mutation, persistence or application here.
export function validateSuggestions(input:WorkspaceProject,raw:string,receipts:readonly AIReceipt[]){
 const patch=parseSuggestions(raw),receipt=receipts.find(r=>r.contextId===patch.contextId);
 if(!receipt)throw Error('Unknown context. Export an approved context in this editor session first.');
 if(receipt.projectId!==input.id)throw Error('The context belongs to a different project.');
 if(patch.baseRevision!==receipt.baseRevision||input.updated!==receipt.baseRevision)throw Error('Stale project revision. Export a fresh context and request new suggestions.');
 const project=validateProject(input),prospective=structuredClone(project),resolved:ValidatedSuggestion[]=[],seen=new Set<string>();
 for(const change of patch.changes){
  const target=receipt.targets.find(t=>t.alias===change.node);
  if(!target)throw Error('Component is outside the approved context scope.');
  if(!pageList(prospective).some(p=>p.id===target.pageId)&&!(target.pageId==='layout'&&siteOf(prospective).layout.content.length))throw Error('Context page no longer exists.');
  const row=layerEntries(pageData(prospective,target.pageId)).find(e=>e.id===target.nodeId);
  if(!row||row.block.type!==target.type)throw Error('Context component no longer exists.');
  if(target.locked||row.ancestorLocked||row.block.props.locked||row.ancestorHidden||row.block.props.hidden)throw Error('Hidden or locked components cannot be modified.');
  const key=change.node+'/'+change.op+'/'+change.field;if(seen.has(key))throw Error('Duplicate change to the same field.');seen.add(key);
  const before=fieldValue(row.block,change);
  if(change.op==='setText'){
   if(!permittedTextFields(row.block).includes(change.field))throw Error('Text field is not permitted for this component.');
   (row.block.props as Record<string,unknown>)[change.field]=change.value;
  }else{
   if(!(permittedStyleFields(row.block) as readonly string[]).includes(change.field))throw Error('Style field is not permitted for this component.');
   const result=ComponentStyleSchema.safeParse({...row.block.props.design,[change.field]:change.value});
   if(!result.success)throw Error('Style value is outside the supported property limits.');
   row.block.props.design=result.data;
  }
  resolved.push({change,target:{...target},before,after:fieldValue(row.block,change)});
 }
 // Verify supported document constraints and protected layers using the same editor validators.
 const valid=validateProject(prospective);assertProjectLocks(project,valid);
 // Compare with the normalized document rather than displaying untrusted raw values.
 for(const row of resolved){const node=layerEntries(pageData(valid,row.target.pageId)).find(e=>e.id===row.target.nodeId)!;row.after=fieldValue(node.block,row.change);}
 return {patch,resolved,prospective:valid};
}

// Local review token binds the exact validated response and its before/after values.
// It is not a signature or provider authentication and is never exported.
export function reviewSuggestions(input:WorkspaceProject,raw:string,receipts:readonly AIReceipt[]){
 const {patch,resolved}=validateSuggestions(input,raw,receipts);
 const token=JSON.stringify({projectId:input.id,revision:input.updated,patch,resolved});
 return {rows:resolved,token};
}
export function prepareSuggestionApplication(input:WorkspaceProject,raw:string,receipts:readonly AIReceipt[],token:string,approved:readonly number[]){
 // Revalidate the whole original response against the live draft, including rejected rows.
 const review=reviewSuggestions(input,raw,receipts);
 if(review.token!==token)throw Error('The reviewed changes no longer match the current draft. Validate again.');
 if(!approved.length||new Set(approved).size!==approved.length||approved.some(i=>!Number.isInteger(i)||i<0||i>=review.rows.length||review.rows[i]!.before===review.rows[i]!.after))throw Error('Choose at least one distinct changed suggestion to apply.');
 const patch=parseSuggestions(raw);
 const selected=patch.changes.filter((_,i)=>approved.includes(i));
 const result=validateSuggestions(input,JSON.stringify({...patch,changes:selected}),receipts);
 return {project:result.prospective,count:selected.length};
}
