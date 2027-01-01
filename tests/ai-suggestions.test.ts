import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {buildAIContext,type ContextOptions} from '../apps/studio/src/aiContext.ts';
import {createAIReceipt,parseSuggestions,rememberAIReceipt,validateSuggestions,reviewSuggestions,prepareSuggestionApplication,type AISuggestions} from '../apps/studio/src/aiSuggestions.ts';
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

test('review exposes exact local before and normalized after values; approved subset is atomic and input stays unchanged',()=>{
 const {p,receipt,patch}=setup(),raw=JSON.stringify(patch),original=JSON.stringify(p);
 const review=reviewSuggestions(p,raw,[receipt]);
 const hero=walkTrial(p.data.content).find(b=>b.type==='Hero')!;
 assert.equal(review.rows[0]?.before,hero.props.title);assert.equal(review.rows[0]?.after,'New breakfast menu');
 assert.equal(review.rows[1]?.after,24);assert.equal(JSON.stringify(p),original);
 const result=prepareSuggestionApplication(p,raw,[receipt],review.token,[0]);
 assert.equal(result.count,1);
 const next=walkTrial(result.project.data.content).find(b=>b.type==='Hero')!;
 assert.equal(next.props.title,'New breakfast menu');assert.deepEqual(next.props.design,hero.props.design);
 assert.equal(JSON.stringify(p),original);
 const both=prepareSuggestionApplication(p,raw,[receipt],review.token,[0,1]);
 assert.equal(walkTrial(both.project.data.content).find(b=>b.type==='Hero')!.props.design?.padding,24);
});
test('application revalidates original response and rejects stale, changed, unreviewed, duplicate or no-op approvals',()=>{
 const {p,receipt,patch}=setup(),raw=JSON.stringify(patch),review=reviewSuggestions(p,raw,[receipt]),original=JSON.stringify(p);
 for(const selected of [[],[0,0],[2],[-1],[0.5]])assert.throws(()=>prepareSuggestionApplication(p,raw,[receipt],review.token,selected),/Choose/);
 assert.throws(()=>prepareSuggestionApplication({...p,updated:p.updated+1},raw,[receipt],review.token,[0]),/Stale/);
 assert.throws(()=>prepareSuggestionApplication(p,raw,[],review.token,[0]),/Unknown/);
 assert.throws(()=>prepareSuggestionApplication(p,raw,[receipt],'wrong token',[0]),/no longer match/);
 const modified=JSON.stringify({...patch,changes:[patch.changes[0],{...patch.changes[1],value:30}]});
 assert.throws(()=>prepareSuggestionApplication(p,modified,[receipt],review.token,[0]),/no longer match/);
 const invalid=JSON.stringify({...patch,changes:[patch.changes[0],{...patch.changes[1],value:999}]});
 assert.throws(()=>prepareSuggestionApplication(p,invalid,[receipt],review.token,[0]),/Style value/);
 const noop=JSON.stringify({...patch,changes:[{...patch.changes[0],value:review.rows[0]!.before}]});
 const noReview=reviewSuggestions(p,noop,[receipt]);assert.equal(noReview.rows[0]?.before,noReview.rows[0]?.after);
 assert.throws(()=>prepareSuggestionApplication(p,noop,[receipt],noReview.token,[0]),/Choose/);
 assert.equal(JSON.stringify(p),original);
});
test('one approved cross-page and shared-layout transaction preserves rejected fields and original project',()=>{
 const {p}=setup();
 p.site={home:{id:'home',title:'Home',path:'/',description:''},pages:[{id:'second',title:'Second',path:'/second',description:'',data:{root:{props:{title:'Second'}},content:[{type:'Hero',props:{id:'hero',eyebrow:'Second',title:'Second title',description:'Second description'}}]}}],layout:{root:{props:{title:'Layout'}},content:[{type:'Footer',props:{id:'footer',text:'Old footer'}}]}};
 const context=buildAIContext(p,{...opts,scope:'project'}),receipt=createAIReceipt(p,context);
 const home=receipt.targets.find(t=>t.pageId==='home'&&t.nodeId==='hero')!,second=receipt.targets.find(t=>t.pageId==='second'&&t.nodeId==='hero')!,footer=receipt.targets.find(t=>t.pageId==='layout'&&t.nodeId==='footer')!;
 const raw=JSON.stringify({schema:'mwb-ai-suggestions',version:1,contextId:receipt.contextId,baseRevision:p.updated,changes:[{op:'setText',node:home.alias,field:'title',value:'Rejected home'},{op:'setText',node:second.alias,field:'title',value:'New second'},{op:'setText',node:footer.alias,field:'text',value:'New footer'}]});
 const original=JSON.stringify(p),review=reviewSuggestions(p,raw,[receipt]),result=prepareSuggestionApplication(p,raw,[receipt],review.token,[1,2]);
 assert.equal(review.rows[1]?.before,'Second title');assert.equal(review.rows[2]?.before,'Old footer');
 assert.equal(result.count,2);assert.equal(JSON.stringify(p),original);
 assert.deepEqual(result.project.data,p.data);
 assert.equal((result.project.site!.pages[0]!.data.content[0]!.props as {title:string}).title,'New second');
 assert.equal((result.project.site!.layout.content[0]!.props as {text:string}).text,'New footer');
});
