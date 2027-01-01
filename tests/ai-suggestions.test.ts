import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {buildAIContext,type ContextOptions} from '../apps/studio/src/aiContext.ts';
import {createAIReceipt,parseSuggestions,rememberAIReceipt,validateSuggestions,type AISuggestions} from '../apps/studio/src/aiSuggestions.ts';
import {walkTrial} from '../apps/studio/src/trial.ts';
const opts:ContextOptions={scope:'selection',activePage:'home',selection:'hero',goal:'improve-layout',includeCopy:false,contextId:'ctx-12345678-1234-4234-8234-123456789abc'};
function setup(){
 const p=newProject('cafe',defaultBrand);
 const context=buildAIContext(p,opts),receipt=createAIReceipt(p,context),node=context.envelope.selectedComponent!;
 const patch:AISuggestions={schema:'mwb-ai-suggestions',version:1,contextId:opts.contextId,baseRevision:p.updated,changes:[{op:'setText',node,field:'title',value:'New breakfast menu'},{op:'setStyle',node,field:'padding',value:24}]};
 return {p,receipt,patch,node};
}
test('scoped approved suggestion validation accepts typed changes, uses local component aliases and leaves the draft unchanged',()=>{
 const {p,receipt,patch,node}=setup(),before=JSON.stringify(p);
 const result=validateSuggestions(p,JSON.stringify(patch),[receipt]);
 assert.equal(result.resolved.length,2);assert.equal(result.resolved[0]?.target.nodeId,'hero');assert.equal(result.resolved[0]?.target.alias,node);
 assert.equal(JSON.stringify(p),before);
 assert.equal(result.patch.changes[1]?.value,24);
 assert.equal(rememberAIReceipt([receipt],receipt).length,1);
});
test('AI suggestions reject unissued, wrong project and stale context, scope expansion and duplicate field changes',()=>{
 const {p,receipt,patch,node}=setup();
 assert.throws(()=>validateSuggestions(p,JSON.stringify(patch),[]),/Unknown context/);
 assert.throws(()=>validateSuggestions({...p,id:'other-project'},JSON.stringify(patch),[receipt]),/different project/);
 assert.throws(()=>validateSuggestions({...p,updated:p.updated+1},JSON.stringify(patch),[receipt]),/Stale/);
 assert.throws(()=>validateSuggestions(p,JSON.stringify({...patch,baseRevision:p.updated+1}),[receipt]),/Stale/);
 assert.throws(()=>validateSuggestions(p,JSON.stringify({...patch,changes:[{...patch.changes[0],node:'page-1/node-999'}]}),[receipt]),/outside/);
 assert.throws(()=>validateSuggestions(p,JSON.stringify({...patch,changes:[{op:'setText',node,field:'title',value:'First'},{op:'setText',node,field:'title',value:'Second'}]}),[receipt]),/Duplicate change/);
 const context=buildAIContext(p,opts);assert.throws(()=>createAIReceipt({...p,id:'wrong'},context),/no longer current/);
});
test('strict response parser refuses extra keys, unsafe text, unknown operations, invalid style values, ambiguous keys and over-limit payloads',()=>{
 const {p,receipt,patch,node}=setup();
 for(const raw of ['```json\n'+JSON.stringify(patch)+'\n```','{"__proto__":{}}','{"schema":"mwb-ai-suggestions","schema":"mwb-ai-suggestions"}',JSON.stringify({...patch,deploy:true}),JSON.stringify({...patch,changes:[{op:'runShell',node,field:'title',value:'echo bad'}]}),JSON.stringify({...patch,changes:[{op:'setText',node,field:'title',value:'<script>alert(1)</script>'}]}),JSON.stringify({...patch,changes:[{op:'setText',node,field:'title',value:'hello',target:'other'}]}),' '.repeat(64001)])assert.throws(()=>parseSuggestions(raw));
 assert.throws(()=>validateSuggestions(p,JSON.stringify({...patch,changes:[{op:'setStyle',node,field:'background',value:'url(unsafe)'}]}),[receipt]),/Style value/);
 assert.throws(()=>validateSuggestions(p,JSON.stringify({...patch,changes:[{op:'setStyle',node,field:'padding',value:999}]}),[receipt]),/Style value/);
 assert.throws(()=>validateSuggestions(p,JSON.stringify({...patch,changes:[{op:'setText',node,field:'price',value:'1'}]}),[receipt]),/Unsupported/);
 assert.throws(()=>validateSuggestions(p,JSON.stringify({...patch,changes:[{op:'setText',node,field:'name',value:'Unsupported field'}]}),[receipt]),/not permitted/);
});
test('locked and hidden component protections remain enforced even when the incoming context is known',()=>{
 const {p,receipt,patch}=setup();
 const hero=walkTrial(p.data.content).find(n=>n.type==='Hero')!;hero.props.locked=true;
 assert.throws(()=>validateSuggestions(p,JSON.stringify(patch),[receipt]),/Hidden or locked/);
 delete hero.props.locked;hero.props.hidden=true;
 assert.throws(()=>validateSuggestions(p,JSON.stringify(patch),[receipt]),/Hidden or locked/);
 const locked={...p};delete hero.props.hidden;hero.props.locked=true;
 const c=buildAIContext(locked,opts);assert.deepEqual(c.envelope.pages[0]?.nodes[0]?.permitted,{setText:[],setStyle:[]});
 assert.throws(()=>validateSuggestions(locked,JSON.stringify(patch),[createAIReceipt(locked,c)]),/Hidden or locked/);
});
