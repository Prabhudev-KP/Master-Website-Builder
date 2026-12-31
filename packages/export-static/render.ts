import {canonicalUrl,sitemapXml} from '../schema/seo.ts';
import {assetPath,variantPath,bytesOf,hasImageEdit,imageEditCss,photoCss,photoSpec,photoFilterMarkup} from '../media/index.ts';
import {fontReferences,fontPath,fontBytes,fontFaceCss,drawingSvg,drawingCss,chartMarkup,chartCss,tableMarkup,tableCss,pageSurfaceCss,pageSurfaceAssetIds,connectorLayout,shapeCss,shapeSvg,visualStyle,cssDeclarations,nodeClass,headingStyle,resolvePalette,layoutCss,lightingCss,motionCss,responsiveCss,typographyCss,curveGeometry,textSegments,textLines,structuredText,paragraphCss,type StructuredLine,type StructuredList,rangeCss,type RichText,boxCss,groupCss,placementCss,placementRegion,effectivePlacement,type Placement,type VisualKind} from '../design/index.ts';
import type { Project } from '../schema/index.ts';
import { validatePublishable } from '../resolver/index.ts';
import { catalog } from '../catalog/index.ts';

const esc = (value: string) => value.replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const siteCss = `*{box-sizing:border-box}body{margin:0;background:var(--background);color:var(--foreground);font:16px/1.6 system-ui,sans-serif}header,footer{padding:1.25rem max(1rem,calc((100% - 65rem)/2));border-block-end:1px solid #8885}header{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}nav{display:flex;gap:1rem;flex-wrap:wrap}main{max-width:65rem;margin:auto;padding:clamp(1rem,5vw,4rem)}h1{font-size:clamp(2rem,6vw,4rem);line-height:1.1;letter-spacing:-.035em;max-width:18ch}h2{line-height:1.25}a{color:var(--accent);overflow-wrap:anywhere}.cards{list-style:none;margin:2rem 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:1rem}.cards li{border:1px solid #8885;border-radius:1rem;padding:1.4rem;overflow-wrap:anywhere}button{font:inherit;color:inherit;background:transparent;border:1px solid currentColor;border-radius:.5rem;padding:.5rem .8rem;cursor:pointer}button:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid currentColor;outline-offset:3px}.mwb-skip{position:absolute;inset-block-start:0;inset-inline-start:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.mwb-skip:focus{width:auto;height:auto;overflow:visible;clip-path:none;z-index:999;background:var(--background);color:var(--foreground);padding:12px;margin:4px}footer{border-block-start:1px solid #8885;border-block-end:0}p{max-width:65ch}h1,h2,h3{overflow-wrap:anywhere}`;
const basketCss = `.basket{border:1px solid #8885;border-radius:1rem;padding:1.4rem;margin-top:2rem}.basket button{margin-right:.5rem}.basket ul{padding-inline-start:1.5rem}.basket ol{padding-inline-start:1.5rem}`;
// Generated script is trusted, fixed source. All user content is read as text or data.
const basketJs = `(() => {
  const basket = document.querySelector('[data-basket]');
  if (!basket) return;
  const buttons = [...document.querySelectorAll('[data-add]')];
  const items = new Map();
  const display = new Intl.NumberFormat(basket.dataset.locale, {style:'currency',currency:basket.dataset.currency});
  const list = basket.querySelector('ul');
  function render(){
    list.replaceChildren();
    let total=0;
    const summary=[];
    for(const [id,item] of items){
      total+=item.price*item.quantity;
      const li=document.createElement('li');
      li.textContent=item.name+' × '+item.quantity+' — '+display.format(item.price*item.quantity/100)+' ';
      const subtract=document.createElement('button');
      subtract.type='button';subtract.textContent='Remove one';
      subtract.setAttribute('aria-label','Remove one '+item.name);
      subtract.addEventListener('click',()=>{if(--item.quantity===0)items.delete(id);render();});
      li.append(subtract);list.append(li);
      summary.push(item.name+' × '+item.quantity);
    }
    basket.querySelector('[data-total]').textContent=display.format(total/100);
    basket.dispatchEvent(new CustomEvent('basket:change',{detail:{summary,total:display.format(total/100)}}));
  }
  buttons.forEach(button=>button.addEventListener('click',()=>{
    const {add:id,name,price}=button.dataset;
    const old=items.get(id);
    if(old){ if(old.quantity<99)old.quantity++; }
    else items.set(id,{name,price:Number(price),quantity:1});
    render();
  }));
  render();
})();\n`;
const messageJs = `(() => {
  const basket=document.querySelector('[data-basket]');
  const link=document.querySelector('[data-enquiry]');
  if(!basket||!link)return;
  basket.addEventListener('basket:change',({detail})=>{
    if(!detail.summary.length){link.removeAttribute('href');link.setAttribute('aria-disabled','true');return;}
    const text='Menu enquiry\\n'+detail.summary.join('\\n')+'\\nEstimated total: '+detail.total;
    link.href='https://wa.me/'+link.dataset.enquiry+'?text='+encodeURIComponent(text);
    link.removeAttribute('aria-disabled');
  });
})();\n`;
const headers = `/*
  Content-Security-Policy: default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`;
export function renderStatic(input: Project) {
  const {project:p,resolution} = validatePublishable(input);
  const palette=resolvePalette({...p.theme,secondary:p.theme.secondary??p.theme.accent},p.theme.lighting);
  const enabled = new Set(resolution.selected);
  const files = new Map<string,string>();
  const binaryFiles=new Map<string,Uint8Array>();
  const usedFonts=new Set([...Object.values(p.nodes).flatMap(b=>fontReferences(b.design)),...Object.values(p.collections).flatMap(c=>c.type==='menu'?c.items.flatMap(b=>fontReferences(b.design)):[])]);
  const fontCss=(p.fonts??[]).filter(a=>usedFonts.has(a.id)).map(a=>{binaryFiles.set(fontPath(a),fontBytes(a.data));return fontFaceCss(a);}).join('\n');
  const has = (key:string)=>enabled.has(key);
  let currentLocale=p.locale;
  const money = (value:number)=>new Intl.NumberFormat(currentLocale,{style:'currency',currency:p.currency}).format(value/100);
  const logoUsed=Object.values(p.nodes).some(b=>b.type==='logo')&&!!p.branding?.logo;
  if(logoUsed)binaryFiles.set('assets/logo.png',Uint8Array.from(atob(p.branding!.logo.slice(22)),c=>c.charCodeAt(0)));
  const themed=p.branding!==undefined;
  let assetBase='./';
  let pageNodeKeys:string[]=[];
  let pageRootKeys:string[]=[];
  const canvasChildren=new Set(Object.values(p.nodes).flatMap(b=>b.type==='section'&&b.layout?.mode==='canvas'?b.children:[]));
  let currentPageId='home';
  const flatten=(keys:string[]):string[]=>keys.flatMap(k=>{const b=p.nodes[k]!;return b.type==='section'?[k,...flatten(b.children)]:[k];});
  const pathFor=(path:string)=>path==='/'?assetBase:assetBase+path.slice(1)+'/';
  const wrap=(key:string,html:string)=>'<div id="'+esc(key)+'">'+html+'</div>';
  function findTarget(type:'menuList'|'hero'|'paragraph'){return pageNodeKeys.find(k=>p.nodes[k]?.type===type);}
  const designRules=new Map<string,string>();
  const styledKinds=['header','logo','navItem','hero','menuList','dish','footer','paragraph','feature','testimonial','faq','cta','image','shape','table','chart','drawing'];
  function styleFor(key:string,kind:VisualKind,override?:Project['nodes'][string]['design']){
    const cls=nodeClass(key);const css=cssDeclarations(visualStyle(kind,p.theme.design,override));
    const responsive=responsiveCss(cls,override)+typographyCss(cls,override,['hero','menuList','dish','feature','testimonial','faq','cta'].includes(kind))+(kind==='dish'?boxCss(cls,override):'');if(css||responsive)designRules.set(cls,(css?'.'+cls+'.'+cls+'.'+cls+'{'+css+'}':'')+responsive);
    return cls;
  }
  const addClass=(html:string,cls:string,start=0)=>html.slice(0,start)+html.slice(start).replace(/^<([a-z0-9]+)([^>]*?)>/,(_,tag:string,attrs:string)=>'<'+tag+(attrs.includes('class="')?attrs.replace('class="','class="'+cls+' '):' class="'+cls+'"'+attrs)+'>');
  function placeClass(key:string,p?:Placement){
    if(!p)return '';const cls=nodeClass(key)+'-placement';designRules.set(cls,placementCss(cls,p));return cls;
  }
  function basePlacement(key:string){const b=p.nodes[key];return b?effectivePlacement(b.design?.placement,(pageRootKeys.includes(key)&&b.type!=='header'&&b.type!=='footer'||canvasChildren.has(key)),b.type==='image'&&b.ratio==='auto'&&!b.caption&&!hasImageEdit(b.imageEdit)?b.assetId:undefined):undefined;}
  function connector(key:string){
    const b=p.nodes[key];if(b?.type!=='shape'||b.shape.kind!=='connector')return;
    const siblings=pageRootKeys.includes(key)?pageRootKeys:Object.values(p.nodes).find(n=>n.type==='section'&&n.layout?.mode==='canvas'&&n.children.includes(key));const keys=Array.isArray(siblings)?siblings:siblings?.type==='section'?siblings.children:[];
    if(!keys.length)return;
    return connectorLayout(b.shape,basePlacement(key),keys.filter(k=>k!==key).map(k=>{const n=p.nodes[k];return {id:k,placement:basePlacement(k),hidden:n?.hidden,connector:n?.type==='shape'&&n.shape.kind==='connector'};}));
  }
  function effective(key:string){return connector(key)?.placement??basePlacement(key);}
  function region(selector:string,keys:string[]){
    const css=placementRegion(selector,keys.map(effective));if(css)designRules.set(selector,css);
  }
  function render(key:string):string{
    const b=p.nodes[key]!;let html=renderNode(key);
    if(styledKinds.includes(b.type)){
      const cls=styleFor(key,b.type as VisualKind,b.design);
      if(p.theme.design||b.design){const start=html.startsWith('<div id=')?html.indexOf('>')+1:0;html=addClass(html,cls,start);}
    }
    const place=placeClass(key,effective(key));if(place)html=addClass(html,place);
    const box=nodeClass(key)+'-box';const css=boxCss(box,b.design,undefined,html.startsWith('<div id='),b.type==='image',b.type==='shape');if(css){designRules.set(box,css);html=addClass(html,box);}
    return html;
  }
  function textContent(key:string,text:string,rich?:RichText,start=0,end=text.length){
    const content=textSegments(text,rich,start,end).map((r,i)=>{if(!Object.keys(r.style).length)return esc(r.text);const cls=nodeClass(key)+'-range-'+start+'-'+i;designRules.set(cls,'.'+cls+'{'+cssDeclarations(rangeCss(r.style))+'}');return r.style.link?'<a class="'+cls+'" data-text-link="true" href="'+esc(r.style.link)+'">'+esc(r.text)+'</a>':'<span class="'+cls+'">'+esc(r.text)+'</span>';}).join('');
    const design=p.nodes[key]?.design??Object.values(p.collections).flatMap(c=>c.type==='menu'?c.items:[]).find(i=>i.id===key)?.design;
    return rich||design?.textEffect?.mode==='background'||design?.highlight||design?.tablet?.highlight||design?.mobile?.highlight?'<span class="mwb-text-content">'+content+'</span>':content;
  }
  function renderNode(key:string): string {
    const b=p.nodes[key]!;
    switch(b.type){
      case 'header':{const cls=nodeClass(key)+'-region';region('.'+cls+' > .brand-group',b.logo);region('.'+cls+' > nav',b.navigation);return `<header class="${cls} visual-header${b.compact?' stack-mobile':''}"><div class="brand-group">${b.logo.map(render).join('')}</div><nav aria-label="Primary">${b.navigation.map(render).join('')}</nav></header>`;}
      case 'logo':return `<div class="visual-logo">${logoUsed?`<img src="${assetBase}assets/logo.png" width="${p.branding!.logoSize}" height="${p.branding!.logoSize}" alt="${esc(b.name)} logo">`:''}${textContent(key,b.name)}</div>`;
      case 'navItem':{if(b.target.startsWith('page:')){const q=p.pages.find(x=>x.id===b.target.slice(5));return q?`<a href="${pathFor(q.path)}" data-page="${esc(q.id)}"${q.id===currentPageId?' aria-current="page"':''}>${textContent(key,b.label)}</a>`:`<span>${textContent(key,b.label)}</span>`;}const target=b.target==='home'?'top':b.target==='menu'?findTarget('menuList'):b.target==='about'?findTarget('paragraph')??findTarget('hero'):undefined;if(target)return `<a href="#${esc(target)}">${textContent(key,b.label)}</a>`;
        if(b.target==='menu'||b.target==='about'){for(const q of p.pages){const k=flatten(q.root).find(id=>p.nodes[id]?.type===(b.target==='menu'?'menuList':'paragraph'))??(b.target==='about'?flatten(q.root).find(id=>p.nodes[id]?.type==='hero'):undefined);if(k)return `<a href="${pathFor(q.path)}#${esc(k)}" data-page="${esc(q.id)}" data-anchor="${esc(k)}">${textContent(key,b.label)}</a>`;}}
        return `<span>${textContent(key,b.label)}</span>`;}
      case 'footer':return `<footer class="visual-footer">${textContent(key,b.text,b.rich)}</footer>`;
      case 'hero':return wrap(key,`<section class="visual-hero"><div class="eyebrow">${textContent(key,b.eyebrow)}</div><h1>${textContent(key,b.title)}</h1><p>${textContent(key,b.description)}</p></section>`);
      case 'dish':return `<article class="visual-dish"><h3>${textContent(key,b.name)}</h3><p>${textContent(key,b.description)}</p><strong>${esc(money(b.priceMinor))}</strong></article>`;
      case 'drawing':{const cls=nodeClass(key)+'-drawing';designRules.set(cls,drawingCss(cls,b.drawing));return wrap(key,'<div class="'+cls+'">'+drawingSvg(b.drawing)+'</div>');}
      case 'chart':{const cls=nodeClass(key)+'-chart';designRules.set(cls,chartCss(cls,b.chart));return wrap(key,'<div class="'+cls+'">'+chartMarkup(b.chart)+'</div>');}
      case 'table':{const cls=nodeClass(key)+'-table';designRules.set(cls,tableCss(cls,b.table));return wrap(key,'<div class="'+cls+'">'+tableMarkup(b.table)+'</div>');}
      case 'shape':{const cls=nodeClass(key)+'-shape';designRules.set(cls,shapeCss(cls,b.shape)+(connector(key)?.css(cls)??''));return wrap(key,'<div class="mwb-shape '+cls+'"><div class="mwb-shape-art">'+shapeSvg(b.shape,cls+'-vector')+'</div></div>');}
      case 'image':{const a=p.media!.find(a=>a.id===b.assetId)!;const path=assetPath(a);if(!binaryFiles.has(path))binaryFiles.set(path,bytesOf(a.data));const edited=b.imageEdit&&hasImageEdit(b.imageEdit),cls=nodeClass(key)+'-image-edit',photo=b.imageEdit?.photo,filterId=cls+'-photo-filter';const variants=edited?[]:a.variants??[];for(const v of variants)binaryFiles.set(variantPath(a,v),bytesOf(v.data));const responsive=variants.length?' srcset="'+variants.map(v=>assetBase+variantPath(a,v)+' '+v.width+'w').concat(assetBase+path+' '+a.width+'w').join(', ')+'" sizes="100vw"':'';if(edited||photo)designRules.set(cls,(edited?imageEditCss(cls,b.imageEdit!,a,b.fit,b.ratio):'')+(photo?photoCss(cls,photo,filterId):''));return wrap(key,`<figure class="visual-image${edited||photo?' '+cls:''}">${photo?photoFilterMarkup(filterId,photoSpec(photo)):''}${edited?'<div class="mwb-crop-frame"><div class="mwb-crop-content">':''}<img class="image-fit-${b.fit} image-ratio-${b.ratio}" src="${assetBase+path}"${responsive} width="${a.width}" height="${a.height}" alt="${b.decorative?'':esc(b.alt)}" loading="lazy" decoding="async">${edited?'</div></div>':''}${b.caption?`<figcaption>${esc(b.caption)}</figcaption>`:''}</figure>`);}
      case 'feature':return `<article class="visual-extra"><h2>${textContent(key,b.title)}</h2><p>${textContent(key,b.description)}</p></article>`;
      case 'testimonial':return `<figure class="visual-extra"><blockquote>${textContent(key,b.quote)}</blockquote><figcaption>${textContent(key,b.author)}</figcaption></figure>`;
      case 'faq':return `<details class="visual-extra"><summary>${textContent(key,b.question)}</summary><p>${textContent(key,b.answer)}</p></details>`;
      case 'cta':{const target=p.pages.find(q=>b.target==='page:'+q.id);const link=b.target==='none'?'':target?`<a href="${pathFor(target.path)}" data-page="${esc(target.id)}">${textContent(key,b.label)}</a>`:`<a href="#top">${textContent(key,b.label)}</a>`;return `<section class="visual-extra"><h2>${textContent(key,b.title)}</h2><p>${textContent(key,b.description)}</p>${link}</section>`;}
      case 'heading': return `<h${b.level}>${esc(b.text)}</h${b.level}>`;
      case 'paragraph':{
        if(b.rich?.source===b.text&&b.rich.paragraphs?.length){
          const rich=b.rich,text=b.text;
          const line=(l:StructuredLine,tag:string,children='')=>{const cls=nodeClass(key)+'-paragraph-'+l.format.line,css=cssDeclarations(paragraphCss(l.format));if(css)designRules.set(cls,'.'+cls+'{'+css+'}');return '<'+tag+' class="'+cls+'">'+textContent(key,text,rich,l.start,l.end)+children+'</'+tag+'>';};
          const list=(n:StructuredList):string=>{const tag=n.role==='bullet'?'ul':'ol';return '<'+tag+'>'+n.items.map(i=>line(i.line,'li',i.children.map(list).join(''))).join('')+'</'+tag+'>';};
          const body=structuredText(text,rich,b.design?.textRole??'paragraph').map(n=>n.kind==='list'?list(n):line(n,['h1','h2','h3'].includes(n.format.role)?n.format.role:'p')).join('');
          const html='<div class="visual-paragraph mwb-text-object mwb-structured">'+body+'</div>';return themed?wrap(key,html):html;
        }
        const role=b.design?.textRole??'paragraph',list=role==='bullet'||role==='number',tag=list?(role==='bullet'?'ul':'ol'):role==='paragraph'?'p':role;
        const rich=b.rich?.source===b.text?b.rich:undefined,curve=curveGeometry(b.text,b.design?.textEffect,rich,role),id=nodeClass(key)+'-curve-path',body=curve?'<span class="mwb-curve-readable">'+esc(b.text)+'</span><svg class="mwb-curve-svg" viewBox="0 0 600 200" aria-hidden="true"><defs><path id="'+id+'" d="'+curve.path+'"/></defs><text fill="currentColor" font-size="'+curve.fontSize+'"><textPath href="#'+id+'" startOffset="50%" text-anchor="middle">'+esc(b.text)+'</textPath></text></svg>':list?textLines(b.text).map(l=>'<li>'+textContent(key,b.text,rich,l.start,l.end)+'</li>').join(''):textContent(key,b.text,rich);
        const html='<'+tag+' class="visual-paragraph mwb-text-object">'+body+'</'+tag+'>';return themed?wrap(key,html):!b.design&&!b.rich?'<p>'+esc(b.text)+'</p>':html;}
      case 'section':{if(!b.layout)return `<section>${b.children.map(render).join('\n')}</section>`;const cls=nodeClass(key),container=cls+'-group';region('.'+container,b.children);const style=cssDeclarations(visualStyle('paragraph',undefined,b.design));designRules.set(cls,(style?'.'+cls+'{'+style+'}':'')+responsiveCss(cls,b.design)+groupCss(container,b.layout));return `<section class="${cls} visual-group"><div class="${container}">${b.children.map(render).join('\n')}</div></section>`;}
      case 'contact':return `<p><a href="mailto:${esc(b.email)}">${textContent(key,b.label)}</a></p>`;
      case 'projects': {
        const c=p.collections[b.source]!;
        if(c.type!=='projects')throw new Error('Invalid projects source');
        return `<ul class="cards">${c.items.map(i=>`<li><h2>${esc(i.name)}</h2><p>${textContent(i.id,i.description)}</p></li>`).join('')}</ul>`;
      }
      case 'menuList':{
        const c=p.collections[b.source]!;
        if(c.type!=='menu')throw new Error('Invalid menu source');
        const surface=nodeClass(key)+'-items';const css=placementRegion('.'+surface,c.items.map(i=>i.design?.placement));if(css)designRules.set(surface,css);
        const list=`<ul class="${surface} cards${b.columns==='1'?' single-column':''}">${c.items.map(i=>`<li${p.theme.design||i.design?' class="'+styleFor(b.source+':'+i.id,'dish',i.design)+' '+placeClass(i.id,effectivePlacement(i.design?.placement,false))+'"':''}><h3>${textContent(i.id,i.name)}</h3><p>${textContent(i.id,i.description)}</p><p><strong>${esc(money(i.priceMinor))}</strong></p>${has('basket')?`<button type="button" data-add="${b.source}:${i.id}" data-name="${esc(i.name)}" data-price="${i.priceMinor}">Add ${esc(i.name)}</button>`:''}</li>`).join('')}</ul>`;
        const content=c.items.length?list:'<p class="menu-empty">Menu items are currently unavailable.</p>';
        return themed?wrap(key,`<section class="visual-menu"><h2>${textContent(key,b.title??'Menu')}</h2>${content}</section>`):content;
      }
    }
  }
  function pageHasMenu(keys:string[]):boolean {
    return keys.some(k=>{const b=p.nodes[k]!;return b.type==='menuList'||(b.type==='section'&&pageHasMenu(b.children));});
  }
  files.set('assets/site.css',`:root{--accent:${palette.accent};--background:${palette.background};--foreground:${palette.foreground}}\n`+siteCss+'\n');
  files.set('_headers',headers);
  if(themed){
    const font=p.theme.font==='classic'?'Georgia,serif':'system-ui,sans-serif';
    const style=`:root{--secondary:${palette.secondary};--logo-size:${p.branding!.logoSize}px;--site-font:${font}}body{font-family:var(--site-font)}main.visual-main{max-width:none;margin:0;padding:0}.visual-header{padding:18px clamp(16px,4vw,48px);display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between}.visual-logo{display:flex;align-items:center;gap:10px;font-size:23px;font-weight:800;color:var(--accent);overflow-wrap:anywhere}.visual-logo img{width:var(--logo-size);height:var(--logo-size);object-fit:contain}.brand-group{display:flex;gap:12px;flex-wrap:wrap}.visual-header nav a,.visual-header nav span{font-size:14px;font-weight:600;padding:8px 4px;color:var(--foreground)}.visual-hero{background:color-mix(in srgb,var(--background) 88%,var(--secondary));padding:clamp(28px,7vw,86px) clamp(18px,5vw,64px)}.visual-hero h1{font-size:clamp(38px,6.5vw,74px);font-weight:500;line-height:1.04;letter-spacing:-.06em;margin:20px 0;max-width:12ch}.eyebrow{font-size:10px;font-weight:700;color:var(--accent);letter-spacing:.12em}.visual-hero p{margin:0;max-width:34rem}.visual-menu{padding:30px clamp(18px,5vw,64px)}.visual-menu h2{margin:0 0 20px;font-size:25px;letter-spacing:-.04em}.visual-menu .cards{margin:0;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr))}.visual-menu .single-column{grid-template-columns:1fr}.visual-menu .cards li,.visual-dish{padding:18px;border:1px solid color-mix(in srgb,var(--background) 82%,var(--foreground));border-radius:14px;min-width:0}.visual-menu h3,.visual-dish h3{margin:0 0 6px;font-size:18px}.visual-menu p,.visual-dish p{font-size:13px;margin:0 0 14px}.visual-menu strong,.visual-dish strong{color:var(--accent)}.visual-paragraph{margin:20px}.visual-footer{padding:24px clamp(18px,5vw,64px);overflow-wrap:anywhere}.basket{margin:24px clamp(18px,5vw,64px)}@media(max-width:480px){.stack-mobile{flex-direction:column;align-items:flex-start}}`;
    files.set('assets/site.css',files.get('assets/site.css')!+style+'\n');
  }
  if(has('basket')){files.set('assets/basket.css',basketCss);files.set('assets/basket.js',basketJs);}
  if(has('order.message'))files.set('assets/message.js',messageJs);
  for(const page of p.pages){
    currentLocale=page.locale??p.locale;
    const depth=page.path==='/'?0:page.path.slice(1).split('/').length;
    const base=depth?'../'.repeat(depth):'./';
    assetBase=base;pageRootKeys=page.root;pageNodeKeys=flatten(page.root);currentPageId=page.id;const surface='mwb-page-'+page.id;region('.'+surface,page.root);
    if(page.surface){for(const id of pageSurfaceAssetIds(page.surface)){const a=p.media!.find(x=>x.id===id)!;binaryFiles.set(assetPath(a),bytesOf(a.data));}designRules.set(surface+'-appearance',pageSurfaceCss('.'+surface,page.surface,id=>{const a=p.media?.find(x=>x.id===id);return a?assetPath(a).slice(7):undefined;},palette.background));}
    const url=(path:string)=>path==='/'?base:base+path.slice(1)+'/';
    const basket=has('basket')&&pageHasMenu(page.root);
    const order=basket&&has('order.message');
    const nav=p.pages.map(q=>`<a href="${url(q.path)}" data-page="${esc(q.id)}"${q.id===page.id?' aria-current="page"':''}>${esc(q.title)}</a>`).join('');
    const panel=basket?`<section class="basket" data-basket data-locale="${currentLocale}" data-currency="${p.currency}"><h2>Your basket</h2><ul aria-live="polite"></ul><p>Total <strong data-total>${esc(money(0))}</strong></p>${order?`<p>Enquiry only. Final availability and price need confirmation.</p><a data-enquiry="${p.order!.destination}" aria-disabled="true" rel="noopener noreferrer">Prepare WhatsApp enquiry</a>`:''}</section>`:'';
    const html=`<!doctype html>
<html lang="${currentLocale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(page.title)} | ${esc(p.title)}</title>${page.description?`<meta name="description" content="${esc(page.description)}">`:''}${p.siteOrigin?`<link rel="canonical" href="${esc(canonicalUrl(p.siteOrigin,page.path))}">`: ''}<link rel="stylesheet" href="${base}assets/site.css">${basket?`<link rel="stylesheet" href="${base}assets/basket.css">`:''}</head>
<body id="top"${p.theme.layout||p.theme.lighting||p.theme.motion?' class="mwb-site"':''}><a class="mwb-skip" href="#__mwb-main">Skip to content</a>${p.shared?.header?render(p.shared.header):themed?'':`<header><strong>${esc(p.title)}</strong><nav aria-label="Primary">${nav}</nav></header>`}<main id="__mwb-main" tabindex="-1"${themed||page.surface?' class="'+(themed?'visual-main ':'')+surface+'"':''}>${page.root.map(render).join('\n')}${panel}</main>${p.shared?.footer?render(p.shared.footer):themed?'':`<footer>${esc(p.title)}</footer>`}${order?`<script defer src="${base}assets/message.js"></script>`:''}${basket?`<script defer src="${base}assets/basket.js"></script>`:''}</body></html>\n`;
    files.set(page.path==='/'?'index.html':page.path.slice(1)+'/index.html',html);
  }
  if(p.siteOrigin){files.set('sitemap.xml',sitemapXml(p.siteOrigin,p.pages));files.set('robots.txt','User-agent: *\nSitemap: '+p.siteOrigin+'/sitemap.xml\n');}
  let extraCss='.mwb-text-object{white-space:pre-wrap;overflow-wrap:anywhere}'+(Object.values(p.nodes).some(b=>['feature','testimonial','faq','cta'].includes(b.type))?'.visual-extra{margin:16px;padding:24px;border:1px solid #8885;border-radius:14px;overflow-wrap:anywhere}.visual-extra summary{cursor:pointer}':'');
  if(Object.values(p.nodes).some(b=>b.type==='image'))extraCss+='.visual-image{margin:16px;overflow:hidden}.visual-image img{display:block;width:100%;height:auto;max-width:100%;border-radius:inherit}.visual-image figcaption{font-size:.875rem;margin-top:8px;overflow-wrap:anywhere}.image-fit-contain{object-fit:contain}.image-fit-cover{object-fit:cover}.image-ratio-16x9{aspect-ratio:16/9}.image-ratio-4x3{aspect-ratio:4/3}.image-ratio-1x1{aspect-ratio:1/1}';
  if(p.theme.design)extraCss+='.visual-hero h1{'+cssDeclarations(headingStyle(p.theme.design))+'}';
  if(p.pages.some(page=>(page.locale??p.locale).split('-')[0]!=='en'))extraCss+='.visual-hero h1:lang(kn),.visual-hero h1:lang(hi),.visual-hero h1:lang(ta),.visual-hero h1:lang(te),.visual-hero h1:lang(ja){letter-spacing:normal;line-height:1.35;max-width:100%;overflow-wrap:anywhere}main :is(h1,h2,h3,p):lang(kn),main :is(h1,h2,h3,p):lang(hi),main :is(h1,h2,h3,p):lang(ta),main :is(h1,h2,h3,p):lang(te),main :is(h1,h2,h3,p):lang(ja){overflow-wrap:anywhere;line-height:1.45;letter-spacing:normal}';
  files.set('assets/site.css',files.get('assets/site.css')!+extraCss+'\n'+fontCss+'\n'+layoutCss(p.theme.layout)+lightingCss(p.theme.lighting)+motionCss(p.theme.motion)+'\n'+[...designRules.values()].join('\n'));
  const features=resolution.selected.map(id=>({id,version:catalog.find(f=>f.id===id)!.version,reasons:resolution.reasons[id]}));
  return {files,binaryFiles,features,schemaVersion:1,catalogVersion:p.catalogVersion};
}
