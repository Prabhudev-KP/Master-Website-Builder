// Local timestamp evidence, not semantic computer vision. Never infer hidden behaviour.
export const videoLimits={bytes:100_000_000,durationMs:300_000,maxPixels:8_294_400,samples:24,manual:4,thumbWidth:320,metricWidth:32,metricHeight:18,changeThreshold:0.12} as const;
export const videoPatterns=['unknown','header','hero','intro','feature','faq','cta','footer'] as const;
export type VideoPattern=typeof videoPatterns[number];
export type ReviewConfidence='observed'|'uncertain';
export type VideoFrame={id:string;timeMs:number;origin:'sample'|'manual';change:'initial'|'similar'|'changed'|'manual';difference:number|null;group:number|null;review:{pattern:VideoPattern;confidence:ReviewConfidence;note:string}|null};
export type VideoReport={schemaVersion:1;source:{kind:'video';name:string;intake:'file'|'example';bytes:number;durationMs:number;width:number;height:number};frames:VideoFrame[];limitations:string[]};
export type VideoSession={sessionId:string;report:VideoReport;thumbnails:Record<string,string>};
export function validateVideoMetadata(durationMs:number,width:number,height:number){
 if(!Number.isFinite(durationMs)||durationMs<500||durationMs>videoLimits.durationMs)throw Error('Video must be at least 0.5 seconds and at most 5 minutes.');
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>videoLimits.maxPixels)throw Error('Video dimensions exceed the local 8.3 megapixel limit.');
}
export function sampleVideoTimes(durationMs:number):number[]{
 validateVideoMetadata(durationMs,1,1);
 const end=Math.max(0,Math.floor(durationMs)-100),count=Math.max(2,Math.min(videoLimits.samples,Math.ceil(durationMs/3000)+1));
 return Array.from({length:count},(_,i)=>Math.round(end*i/(count-1)));
}
export function frameDifference(a:Uint8ClampedArray,b:Uint8ClampedArray){
 if(a.length!==b.length||a.length!==videoLimits.metricWidth*videoLimits.metricHeight*4)throw Error('Invalid frame comparison dimensions.');
 let total=0;for(let i=0;i<a.length;i+=4){total+=Math.abs(a[i]!-b[i]!)+Math.abs(a[i+1]!-b[i+1]!)+Math.abs(a[i+2]!-b[i+2]!);}
 return Math.round(total/(a.length/4*3*255)*1000)/1000;
}
export function buildVideoReport(source:VideoReport['source'],samples:readonly {timeMs:number;metric:Uint8ClampedArray}[]):VideoReport{
 validateVideoMetadata(source.durationMs,source.width,source.height);
 if(!['file','example'].includes(source.intake)||!Number.isSafeInteger(source.bytes)||source.bytes<0||source.bytes>videoLimits.bytes||!source.name.trim()||source.name.length>180||samples.length<1||samples.length>videoLimits.samples)throw Error('Invalid video source or sample count.');
 let group=0,previous:Uint8ClampedArray|undefined,previousTime=-1;
 const frames=samples.map(({timeMs,metric},i):VideoFrame=>{
  if(!Number.isInteger(timeMs)||timeMs<0||timeMs>=source.durationMs||timeMs<=previousTime||metric.length!==videoLimits.metricWidth*videoLimits.metricHeight*4)throw Error('Invalid or unordered frame timestamp.');
  const difference=previous?frameDifference(previous,metric):null,change=difference===null?'initial':difference>=videoLimits.changeThreshold?'changed':'similar';
  if(change!=='similar')group++;previous=metric;previousTime=timeMs;
  return {id:'frame-'+i,timeMs,origin:'sample',change,difference,group,review:null};
 });
 return {schemaVersion:1,source:{...source},frames,limitations:['Sampled still frames only. Similar/changed indicates pixel difference between successive samples, not navigation, scrolling, animation or click detection. Short states between samples may be missed.','No speech, audio, automatic OCR, semantic AI, source code, hidden behaviour or backend logic analyzed. Verify visible text and sections manually.','Frame reviews describe only visible evidence or an explicitly uncertain observation. Layout at unrecorded viewport sizes is unknown.','Original media and thumbnails stay in session memory; JSON export includes timestamps, change metrics and review notes only.',...(source.intake==='example'?['Synthetic offline example; no real video was analyzed.']:[])]};
}
export function reviewVideoFrame(report:VideoReport,id:string,pattern:VideoPattern,confidence:ReviewConfidence,note:string):VideoReport{
 if(!videoPatterns.includes(pattern)||!['observed','uncertain'].includes(confidence)||typeof note!=='string'||note.length>300||!report.frames.some(f=>f.id===id))throw Error('Invalid frame review.');
 if(confidence==='observed'&&(pattern==='unknown'||!note.trim()))throw Error('Choose a visible section and describe what is actually visible, or mark the state uncertain.');
 return {...report,frames:report.frames.map(f=>f.id===id?{...f,review:{pattern,confidence,note:note.trim()}}:f)};
}
export function removeVideoReview(report:VideoReport,id:string):VideoReport{
 if(!report.frames.some(f=>f.id===id))throw Error('Frame not found.');
 return {...report,frames:report.frames.map(f=>f.id===id?{...f,review:null}:f)};
}
export function addManualVideoFrame(report:VideoReport,timeMs:number):VideoReport{
 if(!Number.isInteger(timeMs)||timeMs<0||timeMs>=report.source.durationMs||report.frames.some(f=>f.timeMs===timeMs)||report.frames.filter(f=>f.origin==='manual').length>=videoLimits.manual)throw Error('Choose a new in-range timestamp; up to four manual frames are allowed.');
 const id='manual-'+timeMs;
 return {...report,frames:[...report.frames,{id,timeMs,origin:'manual',change:'manual',difference:null,group:null,review:null} as VideoFrame].sort((a,b)=>a.timeMs-b.timeMs)};
}
export function timestamp(ms:number){const total=Math.floor(ms/1000),mins=Math.floor(total/60),secs=total%60;return String(mins).padStart(2,'0')+':'+String(secs).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');}
export function videoHeaderAllowed(bytes:Uint8Array){
 // WebM EBML, MP4/MOV ISO BMFF ftyp, Ogg. Decode still required.
 return (bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3)||(bytes[4]===0x66&&bytes[5]===0x74&&bytes[6]===0x79&&bytes[7]===0x70)||(bytes[0]===0x4f&&bytes[1]===0x67&&bytes[2]===0x67&&bytes[3]===0x53);
}
