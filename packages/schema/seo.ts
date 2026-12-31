import {z} from 'zod';
export const pageLocales=['en-IN','en-US','kn-IN','hi-IN','ta-IN','te-IN','ja-JP'] as const;
export const PageLocaleSchema=z.enum(pageLocales);
export type PageLocale=z.infer<typeof PageLocaleSchema>;
export const localeNames:Record<PageLocale,string>={'en-IN':'English (India)','en-US':'English (US)','kn-IN':'Kannada','hi-IN':'Hindi','ta-IN':'Tamil','te-IN':'Telugu','ja-JP':'Japanese'};
export const SiteOriginSchema=z.string().max(253).refine(value=>{
 try{const url=new URL(value);return url.protocol==='https:'&&url.origin===value&&!url.username&&!url.password&&url.pathname==='/'&&url.search===''&&url.hash===''&&!!url.hostname;}catch{return false;}
},'Enter an HTTPS website origin only, e.g. https://example.com (no path, credentials or query).');
export function normalizeSiteOrigin(value:string):string|undefined{
 const raw=value.trim();if(!raw)return undefined;
 return SiteOriginSchema.parse(raw.replace(/\/$/,''));
}
export function canonicalUrl(origin:string,path:string){return origin+(path==='/'?'/':path+'/');}
export const xmlEscape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
export function sitemapXml(origin:string,pages:readonly {path:string}[]){return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(p=>'  <url><loc>'+xmlEscape(canonicalUrl(origin,p.path))+'</loc></url>').join('\n')+'\n</urlset>\n';}
