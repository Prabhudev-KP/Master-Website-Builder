import {canonicalUrl,sitemapXml} from '../schema/seo.ts';
import {gzipSync,strToU8} from 'fflate';
import {assetPath,variantPath} from '../media/index.ts';
import {fontReferences,fontPath,pageSurfaceAssetIds,resolvePalette,safeTextLink} from '../design/index.ts';
import {visibleProject,type Project} from '../schema/index.ts';
export type AuditIssue={level:'error'|'warning';area:'Links & assets'|'Accessibility'|'Security'|'Performance'|'SEO'|'Content';message:string;page?:string};
export type BuildFiles={files:Map<string,string>;binaryFiles:Map<string,Uint8Array>};
export const budgets={compressedJs:100*1024,compressedCss:100*1024,pageHtml:200*1024,siteMedia:5*1024*1024} as const;
const base='https://mwb.invalid/site/';
const tags=(html:string)=>Array.from(html.matchAll(/<([a-z][a-z0-9-]*)(\s[^<>]*?)?>/gi),m=>({tag:m[1]!.toLowerCase(),attrs:Object.fromEntries(Array.from((m[2]??'').matchAll(/([a-z][a-z0-9_-]*)="([^"]*)"/gi),a=>[a[1]!.toLowerCase(),a[2]!]))}));
const textBytes=(s:string)=>strToU8(s).length;
export function colorContrast(a:string,b:string){const luminance=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i]!,0);const l=luminance(a),r=luminance(b);return (Math.max(l,r)+.05)/(Math.min(l,r)+.05);}
export function auditBuild(p:Project,build:BuildFiles){
 p=visibleProject(p);
 const issues:AuditIssue[]=[],add=(level:AuditIssue['level'],area:AuditIssue['area'],message:string,page?:string)=>issues.push({level,area,message,...(page?{page}:{})});
 const approvedExternal=new Set(Object.values(p.nodes).flatMap(n=>n.type==='paragraph'||n.type==='footer'?(n.rich?.source===n.text?n.rich.runs.flatMap(r=>r.style.link?.startsWith('https://')?[r.style.link.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))]:[]):[]):[]));
 const all=new Set([...build.files.keys(),...build.binaryFiles.keys()]);
 const pages=p.pages.map(page=>({page,path:page.path==='/'?'index.html':page.path.slice(1)+'/index.html'}));
 const candidates=new Map<string,number>();for(const a of p.media??[]){candidates.set(assetPath(a),a.width);for(const v of a.variants??[])candidates.set(variantPath(a,v),v.width);}
 const pageMetrics:{page:string;htmlBytes:number;images:number;links:number;responsiveImages:number}[]=[];
 const ids=new Map<string,Set<string>>();
 const titleCounts=new Map<string,number>(),descriptionCounts=new Map<string,number>();
 const normalized=(s:string)=>s.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
 for(const {page} of pages){const t=normalized(page.title),d=normalized(page.description??'');titleCounts.set(t,(titleCounts.get(t)??0)+1);if(d)descriptionCounts.set(d,(descriptionCounts.get(d)??0)+1);}
 if(p.siteOrigin){if(build.files.get('sitemap.xml')!==sitemapXml(p.siteOrigin,p.pages))add('error','SEO','Missing or incorrect sitemap.xml.');if(build.files.get('robots.txt')!=='User-agent: *\nSitemap: '+p.siteOrigin+'/sitemap.xml\n')add('error','SEO','Missing or incorrect robots sitemap pointer.');}else if(build.files.has('sitemap.xml')||build.files.has('robots.txt'))add('error','SEO','Unexpected sitemap files without a configured origin.');
 for(const {page,path} of pages){
  const html=build.files.get(path);if(html===undefined){add('error','Links & assets','Missing generated page file.',page.path);continue;}
  const elements=tags(html),seen=new Set<string>();
  for(const {attrs} of elements)if(attrs.id){if(seen.has(attrs.id))add('error','Links & assets','Duplicate HTML id: '+attrs.id,page.path);seen.add(attrs.id);}
  ids.set(path,seen);
  pageMetrics.push({page:page.path,htmlBytes:textBytes(html),images:elements.filter(x=>x.tag==='img').length,links:elements.filter(x=>x.tag==='a'&&x.attrs.href).length,responsiveImages:elements.filter(x=>x.tag==='img'&&x.attrs.srcset).length});
  if(!elements.some(x=>x.tag==='a'&&x.attrs.href==='#__mwb-main')||!elements.some(x=>x.tag==='main'&&x.attrs.id==='__mwb-main'&&x.attrs.tabindex==='-1'))add('warning','Accessibility','Missing keyboard skip-to-content target.',page.path);
  for(const {tag,attrs} of elements){if(tag==='nav'&&!attrs['aria-label']?.trim())add('warning','Accessibility','Navigation landmark needs an accessible label.',page.path);
   if(tag==='img'&&attrs.srcset){if(!attrs.sizes?.trim())add('error','Links & assets','Responsive image has no sizes attribute.',page.path);for(const candidate of attrs.srcset.split(',')){const match=candidate.trim().match(/^([^\s]+) (\d+)w$/);try{if(!match)throw new Error();const u=new URL(match[1]!,base+path),target=u.pathname.slice('/site/'.length);if(u.origin!==new URL(base).origin||!u.pathname.startsWith('/site/')||u.search||u.hash||!build.binaryFiles.has(target)||candidates.get(target)!==Number(match[2]))throw new Error();}catch{add('error','Links & assets','Invalid or missing responsive image candidate: '+candidate.trim(),page.path);}}}
  }
  const h1=elements.filter(x=>x.tag==='h1').length;
  if(h1!==1)add('warning','Accessibility','Expected one main heading; found '+h1+'.',page.path);
  if(elements.filter(x=>x.tag==='main').length!==1)add('warning','Accessibility','Expected one main landmark.',page.path);
  const headingLevels=elements.filter(x=>/^h[1-6]$/.test(x.tag)).map(x=>Number(x.tag.slice(1)));
  if(headingLevels.some((v,i)=>i>0&&v>headingLevels[i-1]!+1))add('warning','Accessibility','Review skipped heading levels.',page.path);
  if(!page.description?.trim())add('warning','SEO','Add a page description in Pages & layout.',page.path);
  if((titleCounts.get(normalized(page.title))??0)>1)add('warning','SEO','Duplicate page title. Write a distinct title.',page.path);
  if((descriptionCounts.get(normalized(page.description??''))??0)>1)add('warning','SEO','Duplicate page description. Write a distinct description.',page.path);
  if(elements.find(x=>x.tag==='html')?.attrs.lang!==(page.locale??p.locale))add('error','SEO','Incorrect HTML language attribute.',page.path);
  const canonicals=elements.filter(x=>x.tag==='link'&&x.attrs.rel==='canonical');
  if(p.siteOrigin?canonicals.length!==1||canonicals[0]?.attrs.href!==canonicalUrl(p.siteOrigin,page.path):canonicals.length>0)add('error','SEO','Incorrect canonical URL.',page.path);
  for(const {tag,attrs} of elements){
   if(tag==='img'&&(!Object.hasOwn(attrs,'alt')||!attrs.width||!attrs.height))add('warning','Accessibility','Image lacks alternative text attribute or intrinsic dimensions.',page.path);
   if(Object.keys(attrs).some(k=>k.startsWith('on'))||Object.hasOwn(attrs,'style')||['iframe','object','embed'].includes(tag))add('error','Security','Unexpected inline handler, style or embedded resource.',page.path);
   if(tag==='script'&&!attrs.src)add('error','Security','Unexpected inline script in deployment HTML.',page.path);
  }
  if(textBytes(html)>budgets.pageHtml)add('warning','Performance','Page HTML exceeds 200 KiB budget.',page.path);
 }
 for(const {page,path} of pages){
  const html=build.files.get(path);if(html===undefined)continue;
  for(const {tag,attrs} of tags(html)){
   const resource=tag==='img'||tag==='script'||tag==='link';
   const ref=tag==='img'||tag==='script'?attrs.src:tag==='a'||tag==='link'?attrs.href:undefined;
   if(ref===undefined)continue;
   if(tag==='link'&&attrs.rel==='canonical'&&p.siteOrigin&&ref===canonicalUrl(p.siteOrigin,page.path))continue;
   if(!resource&&ref.startsWith('mailto:'))continue;
   if(tag==='a'&&attrs['data-text-link']==='true'&&approvedExternal.has(ref)&&safeTextLink.safeParse(ref).success)continue;
   try{
    const url=new URL(ref,base+path);
    if(url.origin!==new URL(base).origin||!url.pathname.startsWith('/site/')||url.username||url.password){add('error','Security','Unexpected external or unsafe '+(resource?'resource':'link')+': '+ref,page.path);continue;}
    const target=url.pathname.slice('/site/'.length)+(url.pathname.endsWith('/')?'index.html':'');
    if(!all.has(target)){add('error','Links & assets','Missing generated target: '+ref,page.path);continue;}
    if(url.hash&&!ids.get(target)?.has(decodeURIComponent(url.hash.slice(1))))add('error','Links & assets','Missing anchor: '+ref,page.path);
   }catch{add('error','Links & assets','Invalid generated target: '+ref,page.path);}
  }
 }
 const header=build.files.get('_headers')??'';
 for(const policy of ["default-src 'none'","script-src 'self'","style-src 'self'","img-src 'self'","font-src 'self'","form-action 'none'","frame-ancestors 'none'","X-Content-Type-Options: nosniff","Referrer-Policy: no-referrer"])if(!header.includes(policy))add('error','Security','Missing generated header policy: '+policy);
 const usedFonts=new Set([...Object.values(p.nodes).flatMap(b=>fontReferences(b.design)),...Object.values(p.collections).flatMap(c=>c.type==="menu"?c.items.flatMap(b=>fontReferences(b.design)):[])]);
 for(const id of usedFonts){const a=p.fonts?.find(a=>a.id===id);if(!a||!build.binaryFiles.has(fontPath(a)))add("error","Links & assets","Missing custom font: "+id);}
 const palette=resolvePalette({...p.theme,secondary:p.theme.secondary??p.theme.accent},p.theme.lighting);
 for(const [label,color] of [['Body text',palette.foreground],['Accent',palette.accent],['Secondary',palette.secondary]] as const){const ratio=colorContrast(color,palette.background);if(ratio<4.5)add('warning','Accessibility',label+' contrast against the page background is '+ratio.toFixed(2)+':1 (target 4.5:1).');}
 for(const page of p.pages){for(const id of pageSurfaceAssetIds(page.surface)){const asset=p.media?.find(a=>a.id===id);if(!asset||!build.binaryFiles.has(assetPath(asset)))add('error','Links & assets','Missing page background image '+id,page.path);}for(const a of [page.surface?.base,page.surface?.tablet,page.surface?.mobile])if(a&&a.mode!=='inherit'){if(a.mode==='image')add('warning','Accessibility','Manually review text contrast against the page image and overlay.',page.path);else if([a.color,...(a.mode==='gradient'||a.mode==='pattern'?[a.color2]:[])].some(c=>colorContrast(palette.foreground,c)<4.5))add('warning','Accessibility','Review page background contrast against brand text.',page.path);}}
 for(const [key,b] of Object.entries(p.nodes))if(b.type==='table'){if(!b.table.caption.trim())add('warning','Accessibility','Consider a descriptive caption for table '+key+'.');if(!b.table.headerRow&&!b.table.headerColumn)add('warning','Accessibility','Consider row or column headers for table '+key+'.');if(b.table.cells.some(a=>{const header=b.table.headerRow&&a.r===0||b.table.headerColumn&&a.c===0;return colorContrast(a.style.color??(header?'#172033':palette.foreground),a.style.fill??(header?'#e2e8f0':palette.background))<4.5;}))add('warning','Accessibility','Review cell text contrast for table '+key+'.');}
 for(const [key,b] of Object.entries(p.nodes))for(const override of [b.design,b.design?.tablet,b.design?.mobile])if(override&&(override.foreground||override.background)&&colorContrast(override.foreground??b.design?.foreground??palette.foreground,override.background??b.design?.background??palette.background)<4.5){add('warning','Accessibility','Review text contrast for component '+key+' and its responsive overrides.');break;}
 const compressed=(suffix:string)=>[...build.files].filter(([k])=>k.endsWith(suffix)).reduce((n,[,c])=>n+gzipSync(strToU8(c),{level:6,mtime:0}).length,0);
 const metrics={responsiveVariants:[...build.binaryFiles.keys()].filter(k=>k.startsWith('assets/media/variants/')).length,pages:pageMetrics,files:all.size,htmlPages:pages.length,jsGzipBytes:compressed('.js'),cssGzipBytes:compressed('.css'),mediaBytes:[...build.binaryFiles.values()].reduce((n,b)=>n+b.byteLength,0),totalBytes:[...build.files.values()].reduce((n,c)=>n+textBytes(c),0)+[...build.binaryFiles.values()].reduce((n,b)=>n+b.byteLength,0)};
 if(metrics.jsGzipBytes>budgets.compressedJs)add('warning','Performance','Generated JavaScript exceeds the 100 KiB compressed site budget.');
 if(metrics.cssGzipBytes>budgets.compressedCss)add('warning','Performance','Generated CSS exceeds the 100 KiB compressed site budget.');
 if(metrics.mediaBytes>budgets.siteMedia)add('warning','Performance','Generated media exceeds the 5 MiB site budget.');
 return {metrics,issues,errors:issues.filter(i=>i.level==='error').length,warnings:issues.filter(i=>i.level==='warning').length};
}
export type BuildAudit=ReturnType<typeof auditBuild>;
