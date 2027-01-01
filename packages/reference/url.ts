// Shared, browser-safe URL policy and strict report envelope. No network here.
import {z} from 'zod';
import {analyzeReference,referenceLimit,type ReferenceReport} from './index.ts';
export const referenceWorkerPort=47821;
export const referenceWorkerEndpoint=`http://127.0.0.1:${referenceWorkerPort}/v1/reference`;
export const referenceWorkerOrigins=['http://localhost:5173','http://127.0.0.1:5173','http://localhost:4173','http://127.0.0.1:4173'] as const;
export const referenceRedirectLimit=3,referenceResponseLimit=256_000,referenceWorkerTimeout=15_000,referenceUrlLimit=2048;
const reserved=['localhost','local','internal','intranet','lan','home','corp','home.arpa','test','invalid','example','onion'];
export function referenceWorkerOriginAllowed(origin:string,topLevel:boolean){return topLevel&&referenceWorkerOrigins.some(o=>o===origin);}
export function normalizeReferenceURL(raw:string){
 const value=raw.trim();
 if(value.length>referenceUrlLimit||/[\u0000-\u0020\u007f\\?#]/.test(value))throw Error('Use a public HTTPS page URL without a query, fragment or whitespace.');
 let u:URL;try{u=new URL(value);}catch{throw Error('Enter a full HTTPS page URL.');}
 if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error('Only HTTPS on the default port is supported; credentials are not accepted.');
 const host=u.hostname.toLowerCase();
 if(host.length>253||!host.includes('.')||!/^[a-z0-9.-]+$/.test(host)||host.split('.').some(s=>!s||s.length>63||!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(s))||/^\d+\.\d+\.\d+\.\d+$/.test(host)||reserved.some(r=>host===r||host.endsWith('.'+r)))throw Error('Only public DNS hostnames are allowed. Private, local and IP-literal destinations are refused.');
 return u.href;
}
const limits=z.array(z.string().min(1).max(500)).max(12);
const observations=z.array(z.object({pattern:z.string().min(1).max(180),evidence:z.string().max(180),line:z.number().int().min(1),confidence:z.enum(['observed','inferred']),proposal:z.string().min(1).max(180)}).strict()).max(100);
const urlEvidenceSchema=z.object({mode:z.enum(['public-https','offline-example']),requested:z.string().max(referenceUrlLimit),final:z.string().max(referenceUrlLimit),status:z.literal(200),redirects:z.array(z.object({from:z.string().max(referenceUrlLimit),to:z.string().max(referenceUrlLimit),status:z.union([z.literal(301),z.literal(302),z.literal(303),z.literal(307),z.literal(308)])}).strict()).max(referenceRedirectLimit),capturedAt:z.iso.datetime(),responseBytes:z.number().int().min(1).max(referenceLimit),contentType:z.enum(['text/html','application/xhtml+xml'])}).strict();
export type URLEvidence=z.infer<typeof urlEvidenceSchema>;
const urlReportSchema=z.object({schemaVersion:z.literal(1),source:z.object({kind:z.literal('html'),name:z.string().min(1).max(180),bytes:z.number().int().min(1).max(referenceLimit),lines:z.number().int().min(1),intake:z.literal('url')}).strict(),observations,limitations:limits,ignored:z.object({activeContainers:z.number().int().nonnegative(),eventAttributes:z.number().int().nonnegative(),resourceAttributes:z.number().int().nonnegative()}).strict(),urlEvidence:urlEvidenceSchema}).strict();
export type URLReferenceReport=ReferenceReport&{urlEvidence:URLEvidence};
export function makeURLReport(html:string,evidence:URLEvidence):URLReferenceReport{
 const report=analyzeReference('html',html,evidence.final,'file');
 const result:URLReferenceReport={...report,source:{...report.source,intake:'url'},urlEvidence:evidence,limitations:[...report.limitations,'Single HTML response only. No scripts, external CSS, media, links or subresources loaded; no screenshots, computed styles, actual responsive layout, hidden states or interactions verified.',...(evidence.mode==='offline-example'?['Synthetic offline example; no website was contacted. HTTP details are illustrative only.']:['Public HTML at the recorded capture time only; server-generated or personalized variants may differ.'])]};
 return result;
}
export function parseURLReport(input:unknown,requested:string):URLReferenceReport{
 const parsed=urlReportSchema.safeParse(input);
 if(!parsed.success)throw Error('The local worker returned an invalid reference report.');
 const result=parsed.data,e=result.urlEvidence;
 if(e.mode!=='public-https'||normalizeReferenceURL(e.requested)!==requested||e.requested!==requested)throw Error('Reference report does not match the approved URL.');
 let current=requested;
 for(const hop of e.redirects){if(hop.from!==current||normalizeReferenceURL(hop.to)!==hop.to)throw Error('Worker returned an invalid redirect chain.');current=hop.to;}
 if(e.final!==current||normalizeReferenceURL(e.final)!==e.final||result.observations.some(o=>o.line>result.source.lines))throw Error('Worker returned invalid source provenance.');
 return result;
}
export function offlineURLExample():URLReferenceReport{
 const html='<header>\n<nav>Example navigation</nav>\n</header>\n<main class="hero">\n<h1>Sample architecture studio</h1>\n<section class="services"><h2>Our services</h2><article>Planning</article><article>Design</article></section>\n</main>\n<footer>Example footer</footer>';
 const url='https://sample.example/portfolio';
 return makeURLReport(html,{mode:'offline-example',requested:url,final:url,status:200,redirects:[],capturedAt:'2027-01-01T00:00:00.000Z',responseBytes:new TextEncoder().encode(html).length,contentType:'text/html'});
}
