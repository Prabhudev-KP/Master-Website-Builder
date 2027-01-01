// Server-only, isolated bounded HTTPS retrieval. No browser, scripts, cookies,
// ambient credentials, proxy, reused sockets, external resource loads or caches.
import {lookup} from 'node:dns/promises';
import {BlockList,isIP} from 'node:net';
import {request,type RequestOptions} from 'node:https';
import {checkServerIdentity} from 'node:tls';
import {createServer,type IncomingMessage,type ServerResponse} from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {referenceLimit} from './index.ts';
import {makeURLReport,normalizeReferenceURL,referenceRedirectLimit,referenceWorkerOrigins,referenceWorkerPort,referenceWorkerTimeout,type URLReferenceReport,type URLEvidence} from './url.ts';
const blocked=new BlockList();
for(const [prefix,bits] of [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.88.99.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',4],['240.0.0.0',4]] as const)blocked.addSubnet(prefix,bits,'ipv4');
export function publicIPv4(ip:string){return isIP(ip)===4&&!blocked.check(ip,'ipv4');}
export type PinnedResponse={status:number;location?:string;contentType?:string;contentEncoding?:string;body?:Uint8Array};
export type URLTransport={resolve:(host:string,signal:AbortSignal)=>Promise<string[]>;get:(url:string,ip:string,signal:AbortSignal)=>Promise<PinnedResponse>};
function abortable<T>(promise:Promise<T>,signal:AbortSignal):Promise<T>{
 return new Promise((resolve,reject)=>{
  if(signal.aborted){reject(Error('URL analysis cancelled or timed out.'));return;}
  const abort=()=>reject(Error('URL analysis cancelled or timed out.'));
  signal.addEventListener('abort',abort,{once:true});promise.then(resolve,reject).finally(()=>signal.removeEventListener('abort',abort)).catch(()=>{});
 });
}
async function publicResolve(host:string,signal:AbortSignal){
 // Only IPv4 is supported; only the exact validated IPv4 is ever connected.
 const rows=await abortable(lookup(host,{family:4,all:true,order:'verbatim'}),signal);
 return [...new Set(rows.map(r=>r.address))];
}
function htmlContent(raw:string|undefined):URLEvidence['contentType']{
 const parts=(raw??'').split(';'),kind=parts[0]?.trim().toLowerCase();
 if(kind!=='text/html'&&kind!=='application/xhtml+xml')throw Error('The destination did not return HTML. Use a user-provided HTML export instead.');
 const charset=parts.slice(1).map(p=>p.trim()).find(p=>/^charset\s*=/i.test(p));
 if(charset&&!/^charset\s*=\s*["']?(?:utf-8|utf8|us-ascii)["']?$/i.test(charset))throw Error('Only UTF-8 HTML is supported. Use a UTF-8 HTML export instead.');
 return kind;
}
const redirectStatuses=new Set([301,302,303,307,308]);
export function pinnedHTTPSOptions(url:string,ip:string,signal:AbortSignal):RequestOptions{
 const normalized=normalizeReferenceURL(url),u=new URL(normalized);
 if(!publicIPv4(ip))throw Error('Private or reserved destination refused.');
 signal.throwIfAborted();
 // Connect to the validated literal address; never resolve the hostname again.
 // Preserve the original Host/SNI and verify its TLS certificate.
 return {protocol:'https:',hostname:ip,port:443,path:u.pathname,method:'GET',agent:false,servername:u.hostname,rejectUnauthorized:true,checkServerIdentity:(_host,cert)=>checkServerIdentity(u.hostname,cert),signal,maxHeaderSize:16_384,headers:{Host:u.host,Accept:'text/html, application/xhtml+xml','Accept-Encoding':'identity','User-Agent':'MasterWebsiteBuilder-Reference/0.4.1',Connection:'close'}};
}
export async function requestPinnedHTML(url:string,ip:string,signal:AbortSignal):Promise<PinnedResponse>{
 const options=pinnedHTTPSOptions(url,ip,signal);
 return new Promise((resolve,reject)=>{
  const req=request(options,res=>{
   const status=res.statusCode??0,location=res.headers.location;
   if(redirectStatuses.has(status)){resolve({status,location});res.destroy();return;}
   if(status!==200){resolve({status});res.destroy();return;}
   const contentType=res.headers['content-type'],contentEncoding=res.headers['content-encoding'];
   try{htmlContent(contentType);if(contentEncoding&&contentEncoding.toLowerCase()!=='identity')throw Error('Compressed HTML was refused; use a UTF-8 HTML export.');const length=res.headers['content-length'];if(length!==undefined&&(!/^\d+$/.test(length)||Number(length)>referenceLimit))throw Error('HTML response exceeds 2.5 MB.');}
   catch(e){reject(e);res.destroy();return;}
   let size=0;const chunks:Buffer[]=[];
   res.on('data',(chunk:Buffer)=>{size+=chunk.length;if(size>referenceLimit){reject(Error('HTML response exceeds 2.5 MB.'));res.destroy();return;}chunks.push(chunk);});
   res.once('end',()=>resolve({status,contentType,contentEncoding,body:Buffer.concat(chunks,size)}));
   res.once('aborted',()=>reject(Error('HTML response ended early.')));res.once('error',()=>reject(Error('HTML response could not be read.')));
  });
  req.once('error',()=>reject(Error(signal.aborted?'URL analysis cancelled or timed out.':'The public HTTPS page could not be reached with verified TLS.')));
  req.end();
 });
}
const productionTransport:URLTransport={resolve:publicResolve,get:requestPinnedHTML};
export async function inspectPublicURL(raw:string,signal:AbortSignal,transport:URLTransport=productionTransport):Promise<URLReferenceReport>{
 const requested=normalizeReferenceURL(raw),deadline=AbortSignal.any([signal,AbortSignal.timeout(referenceWorkerTimeout)]);let current=requested;
 const redirects:URLEvidence['redirects']=[],seen=new Set<string>();
 for(;;){
  deadline.throwIfAborted();if(seen.has(current))throw Error('Redirect loop refused.');seen.add(current);
  const u=new URL(current);let answers:string[];try{answers=await abortable(transport.resolve(u.hostname,deadline),deadline);}catch{throw Error(deadline.aborted?'URL analysis cancelled or timed out.':'The public DNS name could not be resolved.');}
  if(!answers.length||answers.some(a=>!publicIPv4(a)))throw Error('DNS resolved to a private, reserved, unsupported or unavailable address.');
  deadline.throwIfAborted();
  const response=await abortable(transport.get(current,answers[0]!,deadline),deadline);
  if(redirectStatuses.has(response.status)){
   if(redirects.length>=referenceRedirectLimit||!response.location)throw Error('Redirect limit exceeded or destination missing.');
   let next:string;try{if(/[\u0000-\u0020\u007f\\?#]/.test(response.location))throw Error('unsafe redirect');next=normalizeReferenceURL(new URL(response.location,current).href);}catch{throw Error('Redirect refused: only public HTTPS pages without credentials, queries or fragments are allowed.');}
   redirects.push({from:current,to:next,status:response.status as URLEvidence['redirects'][number]['status']});current=next;continue;
  }
  if(response.status!==200)throw Error('The website returned HTTP '+response.status+'. Do not bypass access restrictions; use an authorized HTML export.');
  const contentType=htmlContent(response.contentType);
  if(response.contentEncoding&&response.contentEncoding.toLowerCase()!=='identity')throw Error('Compressed HTML was refused; use a UTF-8 HTML export.');
  const data=response.body;if(!data?.byteLength||data.byteLength>referenceLimit)throw Error('Empty or oversized HTML response.');
  let html:string;try{html=new TextDecoder('utf-8',{fatal:true}).decode(data);}catch{throw Error('The response was not valid UTF-8 HTML.');}
  const result=makeURLReport(html,{mode:'public-https',requested,final:current,status:200,redirects,capturedAt:new Date().toISOString(),responseBytes:data.byteLength,contentType});deadline.throwIfAborted();return result;
 }
}
const jsonLimit=8192;
export function newReferenceWorkerToken(){return randomBytes(24).toString('hex');}
function validToken(value:string|undefined,token:string){
 if(!value||!/^Bearer [a-f0-9]{48}$/.test(value))return false;
 return timingSafeEqual(Buffer.from(value.slice(7)),Buffer.from(token));
}
function reply(res:ServerResponse,status:number,payload:unknown){if(res.destroyed||res.writableEnded)return;const body=JSON.stringify(payload);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Length':Buffer.byteLength(body)});res.end(body);}
async function readJSON(req:IncomingMessage){
 const declared=req.headers['content-length'];if(declared!==undefined&&(!/^\d+$/.test(declared)||Number(declared)>jsonLimit))throw Error('Request too large.');
 let size=0;const chunks:Buffer[]=[];for await(const chunk of req){const data=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);size+=data.length;if(size>jsonLimit)throw Error('Request too large.');chunks.push(data);}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,size))) as unknown;
}
export function createReferenceWorker(token:string,inspect:typeof inspectPublicURL=inspectPublicURL,port=referenceWorkerPort){
 if(!/^[a-f0-9]{48}$/.test(token))throw Error('A valid session token is required.');
 let busy=false,lastStart=0;
 return createServer({requestTimeout:20_000,headersTimeout:5_000,maxHeaderSize:8192},async(req,res)=>{
  // Fixed loopback Host prevents DNS-rebinding access to the local service.
  if(req.headers.host!==`127.0.0.1:${port}`||req.url!=='/v1/reference')return reply(res,404,{error:'Not found.'});
  const origin=req.headers.origin;
  if(!origin||!referenceWorkerOrigins.some(o=>o===origin))return reply(res,403,{error:'Only the local builder may access this worker.'});
  res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
  if(req.method==='OPTIONS'){
   if(req.headers['access-control-request-method']!=='POST')return reply(res,405,{error:'Method refused.'});
   res.writeHead(204,{'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'authorization, content-type','Access-Control-Max-Age':'0','Cache-Control':'no-store'});return res.end();
  }
  if(req.method!=='POST')return reply(res,405,{error:'Use POST.'});
  if(!validToken(req.headers.authorization,token))return reply(res,401,{error:'Worker session token is missing or invalid.'});
  if(req.headers['content-type']!=='application/json')return reply(res,415,{error:'JSON request required.'});
  if(busy||Date.now()-lastStart<1000)return reply(res,429,{error:'The worker handles one request at a time. Try again shortly.'});
  busy=true;lastStart=Date.now();const controller=new AbortController();const cancel=()=>{if(!res.writableEnded)controller.abort();};res.once('close',cancel);
  try{
   let input:unknown;try{input=await readJSON(req);}catch{return reply(res,400,{error:'Invalid or oversized request.'});}
   if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==2||!('url' in input)||typeof input.url!=='string'||!('permitted' in input)||input.permitted!==true)return reply(res,400,{error:'Submit only the URL and explicit permission confirmation.'});
   const url=normalizeReferenceURL(input.url);
   const report=await inspect(url,controller.signal);reply(res,200,report);
  }catch(e){if(!controller.signal.aborted)reply(res,422,{error:e instanceof Error&&e.message.length<250?e.message:'URL analysis failed; use authorized HTML export.'});}
  finally{busy=false;res.removeListener('close',cancel);}
 });
}
