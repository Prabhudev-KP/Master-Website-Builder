import {useCallback,useEffect,useRef} from 'react';

// A source generation fences callbacks from replaced or cleared sessions, even
// if a browser operation finishes after cancellation. No source data is kept here.
export class ReferenceSessionFence {
 private generation=0;
 current(){return this.generation;}
 invalidate(){return ++this.generation;}
 accepts(generation:number){return generation===this.generation;}
}

// Browser file read with abort, fatal UTF-8 decoding and no retained reader.
export function readReferenceText(file:File,signal:AbortSignal):Promise<string>{
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  const cleanup=()=>{reader.removeEventListener('load',loaded);reader.removeEventListener('error',failed);reader.removeEventListener('abort',aborted);signal.removeEventListener('abort',cancel);};
  const aborted=()=>{cleanup();reject(Error('Reference file read cancelled.'));};
  const cancel=()=>{aborted();if(reader.readyState===FileReader.LOADING)reader.abort();};
  const failed=()=>{cleanup();reject(Error('Could not read this file as UTF-8 text.'));};
  const loaded=()=>{cleanup();if(signal.aborted){reject(Error('Reference file read cancelled.'));return;}
   try{if(!(reader.result instanceof ArrayBuffer))throw Error('Invalid file result');const text=new TextDecoder('utf-8',{fatal:true}).decode(reader.result);if(text.includes('\0'))throw Error('Invalid text');resolve(text);}catch{reject(Error('Could not read this file as UTF-8 text.'));}
  };
  if(signal.aborted){aborted();return;}
  reader.addEventListener('load',loaded);reader.addEventListener('error',failed);reader.addEventListener('abort',aborted);signal.addEventListener('abort',cancel,{once:true});
  try{reader.readAsArrayBuffer(file);}catch{failed();}
 });
}

// Keep only this session's report-download URL handles; clearing the source
// immediately revokes them. Already downloaded copies belong to the user.
export function useReferenceDownloads(){
 const pending=useRef(new Map<string,ReturnType<typeof setTimeout>>());
 const revoke=useCallback((url:string)=>{const timer=pending.current.get(url);if(timer!==undefined){clearTimeout(timer);pending.current.delete(url);URL.revokeObjectURL(url);}},[]);
 const clearDownloads=useCallback(()=>{for(const url of pending.current.keys())revoke(url);},[revoke]);
 useEffect(()=>clearDownloads,[clearDownloads]);
 const downloadReport=useCallback((name:string,data:string)=>{
  const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
  pending.current.set(url,setTimeout(()=>revoke(url),30000));
  const anchor=document.createElement('a');anchor.href=url;anchor.download=name;document.body.append(anchor);
  try{anchor.click();}finally{anchor.remove();}
 },[revoke]);
 return {downloadReport,clearDownloads};
}
