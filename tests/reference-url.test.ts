import {test} from 'node:test';
import assert from 'node:assert/strict';
import {request as httpRequest} from 'node:http';
import {normalizeReferenceURL,offlineURLExample,parseURLReport,referenceWorkerEndpoint,referenceWorkerOriginAllowed,referenceWorkerPort} from '../packages/reference/url.ts';
import {createReferenceWorker,inspectPublicURL,newReferenceWorkerToken,publicIPv4,pinnedHTTPSOptions,requestPinnedHTML,type URLTransport} from '../packages/reference/urlWorker.ts';
import {requestURLReference} from '../apps/studio/src/urlReference.ts';
import {referenceLimit} from '../packages/reference/index.ts';
const html='<header><nav>Menu</nav></header>\n<main class="hero"><h1>Public reference</h1><script>fetch("https://blocked.invalid")</script><img src="https://blocked.invalid/image" onerror="evil()"></main>';
const fixture={status:200,contentType:'text/html; charset=utf-8',body:new TextEncoder().encode(html)};
const signal=()=>new AbortController().signal;
const origin='http://127.0.0.1:5173';
test('URL policy rejects credentials, IP literals, private hostnames, non-HTTPS, ports and query/fragment data',()=>{
 assert.equal(normalizeReferenceURL(' HTTPS://Example.COM/about '),'https://example.com/about');
 for(const value of ['http://example.com','ftp://example.com','file:///etc/passwd','https://user:pass@example.com','https://example.com:8443','https://127.1/','https://2130706433','https://0x7f000001','https://[::1]','https://localhost','https://host.internal','https://host.local','https://metadata.google.internal','https://example.com?token=secret','https://example.com/#section','https://example.com\\@localhost','https://test.example','https://a..com','https://example.com./','https://127.0.0.1.nip.io?x=1'])assert.throws(()=>normalizeReferenceURL(value),{name:'Error'},value);
 assert.equal(referenceWorkerOriginAllowed(origin,true),true);assert.equal(referenceWorkerOriginAllowed(origin,false),false);assert.equal(referenceWorkerOriginAllowed('https://evil.com',true),false);assert.equal(referenceWorkerOriginAllowed('null',true),false);
});
test('public IPv4 filter denies private, link-local, CGNAT, multicast, reserved, mapped or IPv6 addresses',async()=>{
 for(const ip of ['0.0.0.0','10.1.2.3','100.64.0.1','127.0.0.1','169.254.169.254','172.16.0.1','192.168.0.1','192.0.0.8','192.0.2.1','192.88.99.1','198.18.0.0','198.51.100.1','203.0.113.5','224.0.0.1','240.0.0.1','255.255.255.255','::1','::ffff:127.0.0.1','2001:4860::1'])assert.equal(publicIPv4(ip),false,ip);
 assert.equal(publicIPv4('93.184.216.34'),true);await assert.rejects(requestPinnedHTML('https://example.com','127.0.0.1',signal()),/Private or reserved/);
});
test('outbound transport pins exact public IP, Host and TLS name without credentials or reused agent',()=>{
 const options=pinnedHTTPSOptions('https://example.com/folder/path','93.184.216.34',signal());
 assert.equal(options.hostname,'93.184.216.34');assert.equal(options.servername,'example.com');assert.equal(options.rejectUnauthorized,true);assert.equal(options.agent,false);assert.equal(options.path,'/folder/path');assert.equal(options.method,'GET');
 assert.equal(typeof options.checkServerIdentity,'function');assert.equal(options.auth,undefined);
 assert.deepEqual(Object.keys(options.headers??{}).sort(),['Accept','Accept-Encoding','Connection','Host','User-Agent'].sort());
 assert.equal((options.headers as Record<string,string>).Host,'example.com');
});
test('URL worker uses one validated pinned address per HTTPS hop and returns bounded evidence only',async()=>{
 const calls:string[]=[];const transport:URLTransport={resolve:async(host)=>{calls.push('dns:'+host);return [host==='example.com'?'93.184.216.34':'1.1.1.1'];},get:async(url,ip)=>{calls.push('get:'+url+'@'+ip);return url.includes('example.com')?{status:302,location:'https://example.org/portfolio'}:fixture;}};
 const report=await inspectPublicURL('https://example.com/',signal(),transport);
 assert.deepEqual(calls,['dns:example.com','get:https://example.com/@93.184.216.34','dns:example.org','get:https://example.org/portfolio@1.1.1.1']);
 assert.equal(report.urlEvidence.final,'https://example.org/portfolio');assert.equal(report.urlEvidence.redirects.length,1);assert.equal(report.source.intake,'url');assert.ok(report.observations.some(o=>o.evidence.includes('Public reference')));
 assert.ok(!JSON.stringify(report).includes('blocked.invalid'));assert.equal(report.ignored.activeContainers,1);assert.equal(report.ignored.eventAttributes,1);
 assert.deepEqual(parseURLReport(report,'https://example.com/'),report);
 assert.throws(()=>parseURLReport({...report,urlEvidence:{...report.urlEvidence,final:'https://evil.com/'}},'https://example.com/'),/provenance/);
 assert.throws(()=>parseURLReport(offlineURLExample(),'https://example.com/'),/match/);
});
test('mixed DNS and private redirect hosts are rejected before connection; unsafe redirect URLs and loops fail',async()=>{
 let gets=0;
 await assert.rejects(inspectPublicURL('https://example.com/',signal(),{resolve:async()=>['8.8.8.8','127.0.0.1'],get:async()=>{gets++;return fixture;}}),/private/);assert.equal(gets,0);
 await assert.rejects(inspectPublicURL('https://example.com/',signal(),{resolve:async(host)=>host==='example.com'?['8.8.8.8']:['169.254.169.254'],get:async()=>{gets++;return {status:302,location:'https://example.org/'};}}),/private/);assert.equal(gets,1);
 for(const location of ['http://example.org/','https://127.0.0.1/','https://user:pass@example.org/','https://example.org/?key=secret','#fragment','https://example.org:444/'])await assert.rejects(inspectPublicURL('https://example.com/',signal(),{resolve:async()=>['8.8.8.8'],get:async()=>({status:302,location})}),/Redirect refused/);
 await assert.rejects(inspectPublicURL('https://example.com/',signal(),{resolve:async()=>['8.8.8.8'],get:async()=>({status:302,location:'/'})}),/loop/);
 let count=0;await assert.rejects(inspectPublicURL('https://example.com/',signal(),{resolve:async()=>['8.8.8.8'],get:async()=>({status:302,location:'/redirect-'+(++count)})}),/Redirect limit/);assert.equal(count,4);
});
test('non-HTML, access restrictions, compression, malformed text, excessive size and cancellation are refused',async()=>{
 for(const response of [{status:403},{...fixture,contentType:'application/pdf'},{...fixture,contentType:'text/html; charset=iso-8859-1'},{...fixture,contentEncoding:'gzip'},{...fixture,body:new Uint8Array(referenceLimit+1)},{...fixture,body:new Uint8Array([255,254])}]){
  await assert.rejects(inspectPublicURL('https://example.com/',signal(),{resolve:async()=>['8.8.8.8'],get:async()=>response}));
 }
 const controller=new AbortController();controller.abort();await assert.rejects(inspectPublicURL('https://example.com/',controller.signal,{resolve:async()=>{throw Error('must not resolve');},get:async()=>{throw Error('must not connect');}}));
});
test('local browser request requires exact permission and origin, sends only URL and worker token, validates and bounds response',async()=>{
 const report=await inspectPublicURL('https://example.com/',signal(),{resolve:async()=>['8.8.8.8'],get:async()=>fixture});
 const token=newReferenceWorkerToken(),input={url:'https://example.com/',approvedURL:'https://example.com/',token,origin,topLevel:true,signal:signal()};
 let calls=0;const fake:typeof fetch=async(url,init)=>{calls++;assert.equal(url,referenceWorkerEndpoint);assert.equal(init?.credentials,'omit');assert.equal(init?.redirect,'error');assert.deepEqual(JSON.parse(init?.body as string),{url:input.url,permitted:true});assert.equal(new Headers(init?.headers).get('Authorization'),'Bearer '+token);return new Response(JSON.stringify(report),{headers:{'Content-Type':'application/json'}});};
 await assert.rejects(requestURLReference({...input,topLevel:false},fake),/top-level/);
 await assert.rejects(requestURLReference({...input,approvedURL:'https://example.org/'},fake),/permission/);
 assert.equal(calls,0);assert.deepEqual(await requestURLReference(input,fake),report);assert.equal(calls,1);
 await assert.rejects(requestURLReference(input,async()=>new Response('{}',{headers:{'Content-Type':'application/json','Content-Length':'999999'}})),/256 KB/);
});
test('real loopback worker rejects wrong origin, Host, missing token and malformed consent; returns report using synthetic upstream',async()=>{
 const token=newReferenceWorkerToken();let inspected=0;const port=referenceWorkerPort+1;
 const server=createReferenceWorker(token,async(url,abort)=>{inspected++;return inspectPublicURL(url,abort,{resolve:async()=>['8.8.8.8'],get:async()=>fixture});},port);
 await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});
 try{
  const endpoint='http://127.0.0.1:'+port+'/v1/reference';
  const base={method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({url:'https://example.com/',permitted:true})};
  assert.equal((await fetch(endpoint,{...base,headers:{...base.headers,Origin:'https://evil.com'}})).status,403);
  assert.equal((await fetch(endpoint,{...base,headers:{...base.headers,Authorization:'Bearer '+'0'.repeat(48)}})).status,401);
  const wrongHost=await new Promise<number>((resolve,reject)=>{const req=httpRequest(endpoint,{method:'POST',headers:{...base.headers,Host:'rebinding.example.org','Content-Length':Buffer.byteLength(base.body)}},res=>{res.resume();resolve(res.statusCode??0);});req.once('error',reject);req.end(base.body);});assert.equal(wrongHost,404);
  const cors=await fetch(endpoint,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'}});assert.equal(cors.status,204);assert.equal(cors.headers.get('Access-Control-Allow-Origin'),origin);assert.equal(cors.headers.get('Access-Control-Allow-Credentials'),null);
  assert.equal(inspected,0);
  const good=await fetch(endpoint,base);assert.equal(good.status,200);assert.equal((await good.json() as {source:{intake:string}}).source.intake,'url');assert.equal(inspected,1);
  await new Promise(r=>setTimeout(r,1050));
  const noConsent=await fetch(endpoint,{...base,body:JSON.stringify({url:'https://example.com/',permitted:false})});assert.equal(noConsent.status,400);assert.equal(inspected,1);
 }finally{await new Promise<void>(resolve=>server.close(()=>resolve()));}
});
