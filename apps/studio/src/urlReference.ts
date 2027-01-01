import {normalizeReferenceURL,parseURLReport,referenceWorkerEndpoint,referenceWorkerOriginAllowed,referenceResponseLimit,referenceWorkerTimeout,type URLReferenceReport} from '../../../packages/reference/url.ts';
export async function requestURLReference(input:{url:string;token:string;approvedURL:string;origin:string;topLevel:boolean;signal:AbortSignal},fetcher:typeof fetch=fetch):Promise<URLReferenceReport>{
 const url=normalizeReferenceURL(input.url);
 if(!referenceWorkerOriginAllowed(input.origin,input.topLevel))throw Error('Live URL analysis requires the top-level local builder.');
 if(input.approvedURL!==url)throw Error('Confirm permission for this exact URL before requesting analysis.');
 if(!/^[a-f0-9]{48}$/.test(input.token))throw Error('Enter the worker session token printed in your local terminal.');
 const signal=AbortSignal.any([input.signal,AbortSignal.timeout(referenceWorkerTimeout+5000)]);
 let response:Response;
 try{response=await fetcher(referenceWorkerEndpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+input.token},body:JSON.stringify({url,permitted:true}),credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal});}catch{throw Error(signal.aborted?'URL analysis cancelled or timed out.':'Cannot reach the local URL worker. Run pnpm reference:worker; HTML paste and the offline example still work.');}
 if(response.redirected||(response.url&&response.url!==referenceWorkerEndpoint))throw Error('Local worker redirect refused.');
 if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')??'')||!response.body)throw Error('The local worker did not return JSON.');
 const length=response.headers.get('content-length');if(length!==null&&(!/^\d+$/.test(length)||Number(length)>referenceResponseLimit))throw Error('The reference report exceeds the 256 KB limit.');
 let raw='',bytes=0;const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});const cancel=()=>{void reader.cancel().catch(()=>{});};
 signal.addEventListener('abort',cancel,{once:true});
 try{for(;;){signal.throwIfAborted();const {done,value}=await reader.read();signal.throwIfAborted();if(done)break;bytes+=value.byteLength;if(bytes>referenceResponseLimit)throw Error('The reference report exceeds the 256 KB limit.');raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}
 finally{signal.removeEventListener('abort',cancel);cancel();reader.releaseLock();}
 let parsed:unknown;try{parsed=JSON.parse(raw);}catch{throw Error('The local worker returned invalid JSON.');}
 if(!response.ok){const error=parsed&&typeof parsed==='object'&&'error' in parsed&&typeof parsed.error==='string'?parsed.error.slice(0,250):'The endpoint returned HTTP '+response.status+'.';throw Error(error);}
 return parseURLReport(parsed,url);
}
