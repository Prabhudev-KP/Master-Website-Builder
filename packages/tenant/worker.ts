import {createServer,type IncomingMessage,type ServerResponse} from 'node:http';
import {tenantLimits,tenantOrigins,tenantPort,TenantFault,requireTenantPermission,type TenantDraftBackend,type TenantSessionProvider} from './policy.ts';
function reply(res:ServerResponse,status:number,data:unknown){
 if(res.destroyed||res.writableEnded)return;const body=JSON.stringify(data);
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Length':Buffer.byteLength(body)});res.end(body);
}
async function jsonBody(req:IncomingMessage):Promise<unknown>{
 if(req.headers['content-type']!=='application/json')throw new TenantFault(415,'JSON required.');
 const declared=req.headers['content-length'];if(declared!==undefined&&(!/^\d+$/.test(declared)||Number(declared)>tenantLimits.requestBytes))throw new TenantFault(413,'Request too large.');
 const chunks:Buffer[]=[];let size=0;for await(const chunk of req){const b=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);size+=b.length;if(size>tenantLimits.requestBytes)throw new TenantFault(413,'Request too large.');chunks.push(b);}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,size)));}catch{throw new TenantFault(400,'Invalid JSON.');}
}
function exact(input:unknown,keys:string[]):Record<string,unknown>{
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).sort().join(',')!==[...keys].sort().join(','))throw new TenantFault(400,'Invalid request fields.');
 return input as Record<string,unknown>;
}
export function createTenantWorker(store:TenantDraftBackend,sessions:TenantSessionProvider,port=tenantPort){
 let active=0;
 return createServer({headersTimeout:5000,requestTimeout:15000,maxHeaderSize:8192},async(req,res)=>{
  if(req.headers.host!=='127.0.0.1:'+port)return reply(res,404,{error:'Resource not found.'});
  const origin=req.headers.origin;if(!origin||!tenantOrigins.some(o=>o===origin))return reply(res,403,{error:'Only the local builder may access this worker.'});
  res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Cache-Control','no-store');
  const path=req.url??'';
  if(!/^\/v1\/(session(?:\/logout)?|tenants\/[a-z][a-z0-9-]{0,63}\/(?:drafts(?:\/draft-[a-f0-9-]{36})?|recovery(?:\/restore)?))$/.test(path))return reply(res,404,{error:'Resource not found.'});
  if(req.method==='OPTIONS'){
   if(!['GET','POST','PUT'].includes(req.headers['access-control-request-method']??''))return reply(res,405,{error:'Method refused.'});
   res.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST, PUT','Access-Control-Allow-Headers':'authorization, content-type','Access-Control-Max-Age':'0'});return res.end();
  }
  const token=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization??'')?.[1]??'';
  if(active>=8)return reply(res,429,{error:'Local worker busy.'});active++;
  try{
   const principal=await sessions.authenticate(token);if(!principal)return reply(res,401,{error:'Invalid or expired local test session.'});
   if(path==='/v1/session'&&req.method==='GET')return reply(res,200,principal);
   if(path==='/v1/session/logout'&&req.method==='POST'){await sessions.revoke(token);return reply(res,200,{revoked:true});}
   const [, , ,tenant,resource,id]=path.split('/');
   if(tenant&&resource==='drafts'){
    if(!id&&req.method==='GET'){requireTenantPermission(principal,tenant,'draft:list');return reply(res,200,{drafts:await store.list(principal,tenant)});}
    if(!id&&req.method==='POST'){requireTenantPermission(principal,tenant,'draft:create');const body=exact(await jsonBody(req),['project']);return reply(res,201,await store.create(principal,tenant,body.project));}
    if(id&&req.method==='GET'){requireTenantPermission(principal,tenant,'draft:read');return reply(res,200,await store.read(principal,tenant,id));}
    if(id&&req.method==='PUT'){requireTenantPermission(principal,tenant,'draft:update');const body=exact(await jsonBody(req),['project','expectedRevision']);if(typeof body.expectedRevision!=='number')throw new TenantFault(400,'Valid expected revision required.');return reply(res,200,await store.update(principal,tenant,id,body.expectedRevision,body.project));}
   }
   if(tenant&&resource==='recovery'){
    if(!id&&req.method==='GET'){requireTenantPermission(principal,tenant,'recovery:export');return reply(res,200,await store.recovery(principal,tenant));}
    if(id==='restore'&&req.method==='POST'){requireTenantPermission(principal,tenant,'recovery:restore');const body=exact(await jsonBody(req),['bundle']);return reply(res,201,{drafts:await store.restore(principal,tenant,body.bundle)});}
   }
   return reply(res,405,{error:'Method refused.'});
  }catch(e){return reply(res,e instanceof TenantFault?e.status:500,{error:e instanceof TenantFault?e.message:'Local tenant operation failed.'});}
  finally{active--;}
 });
}
