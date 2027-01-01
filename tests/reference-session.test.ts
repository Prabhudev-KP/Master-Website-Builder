import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ReferenceSessionFence,readReferenceText} from '../apps/studio/src/referenceSession.ts';
import {analyzeReference} from '../packages/reference/index.ts';
import {offlineURLExample} from '../packages/reference/url.ts';
import {buildVideoReport,reviewVideoFrame,videoLimits} from '../packages/reference/video.ts';
import {blueprintApprovalKey,createReferenceDraft,type BlueprintChoices,type BlueprintReport} from '../apps/studio/src/referenceBlueprint.ts';
import {toPortable} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';

test('a cleared reference generation cannot accept late callbacks even after a subsequent intake',()=>{
 const f=new ReferenceSessionFence();const first=f.current();assert.equal(f.accepts(first),true);
 const second=f.invalidate();assert.equal(f.accepts(first),false);assert.equal(f.accepts(second),true);
 const third=f.invalidate();assert.equal(f.accepts(first),false);assert.equal(f.accepts(second),false);assert.equal(f.accepts(third),true);
});
test('reference file reading aborts promptly and discards a delayed result',async()=>{
 const native=globalThis.FileReader;let aborted=0;let finishLate:(()=>void)|undefined;
 class HeldReader extends EventTarget{
  static LOADING=1;readyState=0;result:ArrayBuffer|null=null;
  readAsArrayBuffer(){finishLate=()=>this.finish();this.readyState=1;}
  abort(){aborted++;this.readyState=2;this.dispatchEvent(new Event('abort'));}
  finish(){this.readyState=2;this.result=new TextEncoder().encode('M6_PRIVATE_LATE').buffer;this.dispatchEvent(new Event('load'));}
 }
 globalThis.FileReader=HeldReader as unknown as typeof FileReader;
 try{const controller=new AbortController(),pending=readReferenceText(new File(['fixture'],'test.html'),controller.signal);controller.abort();assert.equal(aborted,1);finishLate!();await assert.rejects(pending,/cancelled/);}
 finally{if(native===undefined)Reflect.deleteProperty(globalThis,'FileReader');else globalThis.FileReader=native;}
});
test('all four supported reference report types generate a selected header-only portable and actual static export without source material',()=>{
 const metric=new Uint8ClampedArray(videoLimits.metricWidth*videoLimits.metricHeight*4);
 const video=reviewVideoFrame(buildVideoReport({kind:'video',name:'M6_PRIVATE_VIDEO.webm',intake:'file',bytes:15,durationMs:1000,width:320,height:180},[{timeMs:0,metric},{timeMs:500,metric}]),'frame-0','header','observed','M6_PRIVATE_NOTE');
 const reports:BlueprintReport[]=[analyzeReference('html','<header><nav>M6_PRIVATE_HTML</nav></header><main class="hero"><h1>M6_PRIVATE_TITLE</h1></main><footer>M6_PRIVATE_FOOTER</footer>','M6_PRIVATE_FILE.html'),analyzeReference('prose','Header M6_PRIVATE_PROSE\nHero\nFooter'),offlineURLExample(),video];
 for(const [i,report] of reports.entries()){
  const before=JSON.stringify(report),choices:BlueprintChoices={selected:['header'],name:'Original '+i,tagline:'',theme:'midnight'};
  const draft=createReferenceDraft(report,choices,blueprintApprovalKey(report,choices));const p=toPortable(draft),build=renderStatic(p),html=build.files.get('index.html')!;
  assert.equal(JSON.stringify(report),before);assert.deepEqual(Object.values(p.nodes).map(n=>n.type).sort(),['header','logo','navItem']);assert.match(html,/<header\b/);assert.doesNotMatch(html,/<footer\b|M6_PRIVATE_|sample\.example/);
  assert.doesNotMatch([...build.files.values()].join('\n'),/M6_PRIVATE_|sample\.example|Synthetic website walkthrough/);assert.doesNotMatch(JSON.stringify(draft),/M6_PRIVATE_|sample\.example/);assert.equal(build.binaryFiles.size,0);
 }
});
