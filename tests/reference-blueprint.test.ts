import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyzeReference} from '../packages/reference/index.ts';
import {offlineURLExample} from '../packages/reference/url.ts';
import {buildVideoReport,reviewVideoFrame,removeVideoReview,videoLimits} from '../packages/reference/video.ts';
import {blueprintCandidates,blueprintApprovalKey,createReferenceDraft,type BlueprintChoices} from '../apps/studio/src/referenceBlueprint.ts';
import {toPortable} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';

const privateReference='<header><nav>PRIVATE_NAME</nav></header>\n<main class="hero"><h1>PRIVATE_TITLE</h1></main>\n<section class="faq">PRIVATE_QUESTION</section>\n<form action="https://private.invalid/submit"></form>\n<footer>PRIVATE_FOOTER</footer>';
const html=()=>analyzeReference('html',privateReference,'private-reference.html');
const choices:BlueprintChoices={selected:['header'],name:'Original Studio',tagline:'Independent creative work',theme:'coastal'};
test('reference blueprint consolidates HTML markers, preserves evidence type and excludes explicit hidden markers',()=>{
 const report=html();const found=blueprintCandidates(report);assert.deepEqual(found.map(c=>c.section),['header','hero','intro','faq','cta','footer']);assert.equal(found[0]!.evidence.length,2);assert.equal(found[0]!.evidence[0]!.confidence,'Source marker');assert.equal(found[1]!.evidence[0]!.confidence,'Inferred proposal');
 assert.deepEqual(blueprintCandidates(analyzeReference('html','<header hidden>Hidden</header>')).map(c=>c.section),[]);
 assert.doesNotMatch(JSON.stringify(found),/PRIVATE_|private\.invalid/);
});
test('prose and isolated URL evidence supply generic candidates without treating prose as observed',()=>{
 const prose=analyzeReference('prose','Header\nHero\nFrequently asked questions\nContact');
 assert.deepEqual(blueprintCandidates(prose).map(c=>c.section),['header','hero','faq','cta']);assert.ok(blueprintCandidates(prose).every(c=>c.evidence.every(e=>e.confidence==='Inferred proposal')));
 assert.ok(blueprintCandidates(offlineURLExample()).some(c=>c.section==='header'));
});
test('video blueprint excludes uncertain and unreviewed frames; corrections invalidate approval',()=>{
 const pixels=new Uint8ClampedArray(videoLimits.metricWidth*videoLimits.metricHeight*4);
 let r=buildVideoReport({kind:'video',name:'private.webm',intake:'file',bytes:5,durationMs:2000,width:320,height:180},[{timeMs:0,metric:pixels},{timeMs:1000,metric:pixels}]);
 assert.deepEqual(blueprintCandidates(r),[]);
 r=reviewVideoFrame(r,'frame-1','hero','uncertain','Maybe a hero');assert.deepEqual(blueprintCandidates(r),[]);
 r=reviewVideoFrame(r,'frame-0','header','observed','PRIVATE_VIDEO_NOTE');assert.deepEqual(blueprintCandidates(r).map(c=>c.section),['header']);assert.equal(blueprintCandidates(r)[0]!.evidence[0]!.location,'00:00.000');
 const approval=blueprintApprovalKey(r,choices),draft=createReferenceDraft(r,choices,approval);assert.doesNotMatch(JSON.stringify(draft),/PRIVATE_VIDEO_NOTE|private\.webm/);
 assert.throws(()=>createReferenceDraft(removeVideoReview(r,'frame-0'),choices,approval));
});
test('approval is required and bound to selection, report, original brand and theme',()=>{
 const r=html(),approval=blueprintApprovalKey(r,choices);
 assert.throws(()=>createReferenceDraft(r,choices,null),/approve/);
 for(const other of [{...choices,name:'New name'},{...choices,tagline:'Changed'},{...choices,theme:'midnight' as const},{...choices,selected:['hero'] as const}])assert.throws(()=>createReferenceDraft(r,other,approval),/approve/);
 assert.throws(()=>blueprintApprovalKey(r,{...choices,selected:[]}));
 assert.throws(()=>blueprintApprovalKey(r,{...choices,selected:['feature']}));
 assert.throws(()=>blueprintApprovalKey(r,{...choices,selected:['header','header']}));
 assert.throws(()=>createReferenceDraft({...r,source:{...r.source,name:'Different'}},choices,approval));
});
test('approved header-only draft is independent, uses fresh brand and exports no source material or unselected blocks',()=>{
 const existing=newProject('cafe',defaultBrand),before=JSON.stringify(existing),r=html(),sourceBefore=JSON.stringify(r),approval=blueprintApprovalKey(r,choices);
 const draft=createReferenceDraft(r,choices,approval),other=createReferenceDraft(r,choices,approval);
 assert.notEqual(draft.id,other.id);assert.notEqual(draft.id,existing.id);assert.equal(JSON.stringify(existing),before);assert.equal(JSON.stringify(r),sourceBefore);
 assert.deepEqual(draft.data.content.map(c=>c.type),['Header']);assert.equal(draft.brand.name,choices.name);assert.equal(draft.brand.logo,'');assert.deepEqual(draft.exportOptions,{basket:false,message:false,destination:''});
 const portable=toPortable(draft);assert.deepEqual(Object.values(portable.nodes).map(n=>n.type).sort(),['header','logo','navItem']);assert.doesNotMatch(JSON.stringify(portable),/PRIVATE_|private-reference|private\.invalid/);
 const rendered=renderStatic(portable);assert.doesNotMatch([...rendered.files.values()].join('\n'),/PRIVATE_|private-reference|private\.invalid/);assert.equal(rendered.binaryFiles.size,0);
 const mixed={...choices,selected:['footer','hero','header'] as const,theme:'midnight' as const};
 const newDraft=createReferenceDraft(r,mixed,blueprintApprovalKey(r,mixed));assert.deepEqual(newDraft.data.content.map(c=>c.type),['Header','Hero','Footer']);assert.equal(newDraft.brand.mode,'dark');
});
