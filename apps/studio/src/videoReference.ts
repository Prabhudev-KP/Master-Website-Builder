import {addManualVideoFrame,buildVideoReport,sampleVideoTimes,validateVideoMetadata,videoHeaderAllowed,videoLimits,type VideoSession} from '../../../packages/reference/video.ts';
type Captured={timeMs:number;metric:Uint8ClampedArray;thumbnail:string};
function waitForVideo(video:HTMLVideoElement,event:string,signal:AbortSignal,action?:()=>void):Promise<void>{
 return new Promise((resolve,reject)=>{
  const clean=()=>{clearTimeout(timeout);video.removeEventListener(event,done);video.removeEventListener('error',fail);signal.removeEventListener('abort',cancel);};
  const done=()=>{clean();resolve();};const fail=()=>{clean();reject(Error('The browser could not decode this video. Try a supported MP4 or WebM recording.'));};const cancel=()=>{clean();reject(Error('Video analysis cancelled.'));};
  if(signal.aborted){reject(Error('Video analysis cancelled.'));return;}
  video.addEventListener(event,done,{once:true});video.addEventListener('error',fail,{once:true});signal.addEventListener('abort',cancel,{once:true});
  const timeout=setTimeout(()=>{clean();reject(Error('Video decode or seek timed out. Try a shorter supported recording.'));},8000);
  try{action?.();}catch(e){clean();reject(e);}
 });
}
async function openVideo(url:string,signal:AbortSignal){
 const video=document.createElement('video');video.preload='auto';video.muted=true;video.playsInline=true;
 try{
  await waitForVideo(video,'loadedmetadata',signal,()=>{video.src=url;video.load();});
  validateVideoMetadata(Math.round(video.duration*1000),video.videoWidth,video.videoHeight);
  if(video.readyState<2)await waitForVideo(video,'loadeddata',signal);
  return video;
 }catch(e){dispose(video);throw e;}
}
function dispose(video:HTMLVideoElement){video.pause();video.removeAttribute('src');video.load();}
function canvases(w:number,h:number){
 const thumb=document.createElement('canvas'),scale=Math.min(1,videoLimits.thumbWidth/w,videoLimits.thumbWidth/h);thumb.width=Math.max(1,Math.round(w*scale));thumb.height=Math.max(1,Math.round(h*scale));
 const metric=document.createElement('canvas');metric.width=videoLimits.metricWidth;metric.height=videoLimits.metricHeight;
 return {thumb,metric};
}
function capture(source:CanvasImageSource,w:number,h:number,timeMs:number):Captured{
 const {thumb,metric}=canvases(w,h);const t=thumb.getContext('2d'),m=metric.getContext('2d',{willReadFrequently:true});
 if(!t||!m)throw Error('Canvas is unavailable.');
 t.drawImage(source,0,0,thumb.width,thumb.height);m.drawImage(source,0,0,metric.width,metric.height);
 return {timeMs,metric:m.getImageData(0,0,metric.width,metric.height).data,thumbnail:thumb.toDataURL('image/jpeg',0.72)};
}
async function captureAt(video:HTMLVideoElement,timeMs:number,signal:AbortSignal){
 signal.throwIfAborted();const target=timeMs/1000;
 if(Math.abs(video.currentTime-target)>0.0005||video.readyState<2)await waitForVideo(video,'seeked',signal,()=>{video.currentTime=target;});
 signal.throwIfAborted();
 if(Math.abs(video.currentTime-target)>0.12)throw Error('The decoder did not reach the requested time. Try another timestamp.');
 // Record the actual seek position rounded to milliseconds; decoder precision and frame timing vary.
 return capture(video,video.videoWidth,video.videoHeight,Math.round(video.currentTime*1000));
}
export async function validateVideoFile(file:File){
 if(!/\.(webm|mp4|mov|ogv|ogg|m4v)$/i.test(file.name)||file.size<12||file.size>videoLimits.bytes)throw Error('Choose a local MP4, MOV, WebM or Ogg video up to 100 MB.');
 const header=new Uint8Array(await file.slice(0,16).arrayBuffer());if(!videoHeaderAllowed(header))throw Error('The file signature does not match a supported video container.');
}
export async function sampleLocalVideo(file:File,url:string,signal:AbortSignal,onProgress:(finished:number,total:number)=>void):Promise<VideoSession>{
 const deadline=AbortSignal.any([signal,AbortSignal.timeout(120_000)]);await validateVideoFile(file);deadline.throwIfAborted();const video=await openVideo(url,deadline);
 try{
  const durationMs=Math.round(video.duration*1000),times=sampleVideoTimes(durationMs),captured:Captured[]=[];
  for(const ms of times){captured.push(await captureAt(video,ms,deadline));onProgress(captured.length,times.length);}
  const report=buildVideoReport({kind:'video',name:file.name.slice(0,180),intake:'file',bytes:file.size,durationMs,width:video.videoWidth,height:video.videoHeight},captured);
  return {sessionId:crypto.randomUUID(),report,thumbnails:Object.fromEntries(report.frames.map((f,i)=>[f.id,captured[i]!.thumbnail]))};
 }finally{dispose(video);}
}
export async function captureManualVideoFrame(session:VideoSession,url:string,timeMs:number,signal:AbortSignal):Promise<VideoSession>{
 // Validate candidate before seeking. Sample position provenance is verified after seek.
 addManualVideoFrame(session.report,timeMs);
 const deadline=AbortSignal.any([signal,AbortSignal.timeout(20_000)]),video=await openVideo(url,deadline);
 try{
  if(Math.abs(Math.round(video.duration*1000)-session.report.source.durationMs)>100||video.videoWidth!==session.report.source.width||video.videoHeight!==session.report.source.height)throw Error('Video metadata changed; analyze the source again.');
  const result=await captureAt(video,timeMs,deadline),report=addManualVideoFrame(session.report,result.timeMs);
  return {sessionId:session.sessionId,report,thumbnails:{...session.thumbnails,['manual-'+result.timeMs]:result.thumbnail}};
 }finally{dispose(video);}
}
export function offlineVideoExample():VideoSession{
 // Original synthetic wireframe sequence, no embedded third-party asset or video.
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const c=canvas.getContext('2d');if(!c)throw Error('Canvas unavailable.');
 const frames:Captured[]=[];
 for(let i=0;i<4;i++){
  c.fillStyle=i<2?'#eff6f3':'#e4eaf6';c.fillRect(0,0,640,360);c.fillStyle='#163449';c.fillRect(0,0,640,54);c.fillStyle='#fff';c.font='bold 16px system-ui';c.fillText('STUDIO EXAMPLE',20,33);c.font='12px system-ui';c.fillText('Home     Services     Contact',420,33);
  if(i<2){c.fillStyle='#1b5248';c.font='bold 30px system-ui';c.fillText('A fresh starting point',34,136);c.fillStyle='#668b87';c.fillRect(34,168,270,10);c.fillRect(34,189,210,10);c.fillStyle='#267c6d';c.fillRect(34,223,130,32);c.fillStyle='#a6c9ba';c.fillRect(350,85,255,218);if(i===1){c.fillStyle='#a1c5b8';c.fillRect(350,85,255,218);}}
  else{c.fillStyle='#243854';c.font='bold 24px system-ui';c.fillText(i===2?'What we offer':'Get in touch',32,99);for(let j=0;j<3;j++){c.fillStyle='#ffffff';c.fillRect(32+j*198,124,182,180);c.fillStyle='#162948';c.fillRect(45+j*198,144,156,18);c.fillStyle='#677f9a';c.fillRect(45+j*198,180,140,7);c.fillRect(45+j*198,198,120,7);}if(i===3){c.fillStyle='#5973b7';c.fillRect(32,315,576,26);}}
  frames.push(capture(canvas,640,360,i*3000));
 }
 const report=buildVideoReport({kind:'video',name:'Synthetic website walkthrough',intake:'example',bytes:0,durationMs:10000,width:640,height:360},frames);
 return {sessionId:crypto.randomUUID(),report,thumbnails:Object.fromEntries(report.frames.map((f,i)=>[f.id,frames[i]!.thumbnail]))};
}
