import {test} from 'node:test';
import assert from 'node:assert/strict';
import {addManualVideoFrame,buildVideoReport,frameDifference,removeVideoReview,reviewVideoFrame,sampleVideoTimes,timestamp,validateVideoMetadata,videoHeaderAllowed,videoLimits,type VideoReport} from '../packages/reference/video.ts';
import {syntheticVideo} from './fixtures/video-fixture.ts';
const n=videoLimits.metricWidth*videoLimits.metricHeight*4;
const pixels=(value:number)=>new Uint8ClampedArray(n).fill(value);
const source:VideoReport['source']={kind:'video',name:'synthetic.webm',intake:'file',bytes:syntheticVideo.length,durationMs:10000,width:320,height:180};
const make=()=>buildVideoReport(source,[{timeMs:0,metric:pixels(0)},{timeMs:3000,metric:pixels(5)},{timeMs:6000,metric:pixels(240)}]);
test('video metadata and keyframe schedule are bounded and ordered before the media end',()=>{
 for(const duration of [500,1000,10000,300000]){const times=sampleVideoTimes(duration);assert.ok(times.length>=2&&times.length<=24);assert.equal(times[0],0);assert.ok(times.at(-1)!<duration);assert.ok(times.every((t,i)=>i===0||t>times[i-1]!));}
 for(const duration of [Infinity,NaN,0,499,300001])assert.throws(()=>validateVideoMetadata(duration,320,180));
 assert.throws(()=>validateVideoMetadata(1000,9000,9000),/dimensions/);assert.throws(()=>validateVideoMetadata(1000,0,180),/dimensions/);
});
test('container signatures permit known local media and reject unrelated input',()=>{
 assert.equal(videoHeaderAllowed(syntheticVideo),true);assert.equal(videoHeaderAllowed(new Uint8Array([0,0,0,20,102,116,121,112])),true);assert.equal(videoHeaderAllowed(new Uint8Array([79,103,103,83])),true);assert.equal(videoHeaderAllowed(new TextEncoder().encode('<script>')),false);
});
test('pixel comparison groups similar frames without claiming semantic transitions',()=>{
 assert.equal(frameDifference(pixels(0),pixels(255)),1);assert.equal(frameDifference(pixels(64),pixels(64)),0);
 const r=make();assert.deepEqual(r.frames.map(f=>[f.timeMs,f.change,f.group]),[[0,'initial',1],[3000,'similar',1],[6000,'changed',2]]);assert.ok(r.frames.every(f=>f.review===null));assert.match(r.limitations[0]!,/not navigation/);
 assert.equal(timestamp(65004),'01:05.004');assert.throws(()=>buildVideoReport(source,[{timeMs:10000,metric:pixels(0)}]));
});
test('user review requires actual visible evidence for observed confidence; uncertainty and correction remain explicit',()=>{
 const r=make();assert.throws(()=>reviewVideoFrame(r,'frame-0','header','observed',''),/describe/);assert.throws(()=>reviewVideoFrame(r,'frame-0','unknown','observed','some text'),/visible section/);
 const a=reviewVideoFrame(r,'frame-0','header','observed','Navigation links visible');assert.equal(a.frames[0]!.review?.confidence,'observed');assert.equal(r.frames[0]!.review,null);
 const b=reviewVideoFrame(a,'frame-1','hero','uncertain','Maybe a hero');assert.equal(b.frames[1]!.review?.confidence,'uncertain');assert.equal(removeVideoReview(b,'frame-1').frames[1]!.review,null);
 assert.doesNotMatch(JSON.stringify(b),/data:image|base64/);
});
test('manual frames are bounded, sorted, distinct and do not invent pixel comparisons',()=>{
 let r=make();r=addManualVideoFrame(r,500);assert.equal(r.frames[1]!.origin,'manual');assert.equal(r.frames[1]!.difference,null);assert.equal(r.frames[1]!.group,null);
 assert.throws(()=>addManualVideoFrame(r,500));assert.throws(()=>addManualVideoFrame(r,10000));assert.throws(()=>addManualVideoFrame(r,-1));
 for(const ms of [1000,2000,4000])r=addManualVideoFrame(r,ms);assert.throws(()=>addManualVideoFrame(r,5000));assert.equal(r.frames.length,7);
});
