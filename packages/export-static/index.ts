import { createHash } from 'node:crypto';
import type { Project } from '../schema/index.ts';
import { validatePublishable } from '../resolver/index.ts';
import { catalog } from '../catalog/index.ts';

const esc = (value: string) => value.replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const siteCss = `*{box-sizing:border-box}body{margin:0;background:var(--background);color:var(--foreground);font:16px/1.6 system-ui,sans-serif}header,footer{padding:1.25rem max(1rem,calc((100% - 65rem)/2));border-block-end:1px solid #8885}header{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}nav{display:flex;gap:1rem;flex-wrap:wrap}main{max-width:65rem;margin:auto;padding:clamp(1rem,5vw,4rem)}h1{font-size:clamp(2rem,6vw,4rem);line-height:1.1;letter-spacing:-.035em;max-width:18ch}h2{line-height:1.25}a{color:var(--accent);overflow-wrap:anywhere}.cards{list-style:none;margin:2rem 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:1rem}.cards li{border:1px solid #8885;border-radius:1rem;padding:1.4rem;overflow-wrap:anywhere}button{font:inherit;color:inherit;background:transparent;border:1px solid currentColor;border-radius:.5rem;padding:.5rem .8rem;cursor:pointer}button:focus-visible,a:focus-visible{outline:3px solid var(--accent);outline-offset:3px}footer{border-block-start:1px solid #8885;border-block-end:0}p{max-width:65ch}h1,h2,h3{overflow-wrap:anywhere}`;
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
  Content-Security-Policy: default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`;
export function exportStatic(input: Project) {
  const {project:p,resolution} = validatePublishable(input);
  const enabled = new Set(resolution.selected);
  const files = new Map<string,string>();
  const has = (key:string)=>enabled.has(key);
  const money = (value:number)=>new Intl.NumberFormat(p.locale,{style:'currency',currency:p.currency}).format(value/100);
  function render(key:string): string {
    const b=p.nodes[key]!;
    switch(b.type){
      case 'heading': return `<h${b.level}>${esc(b.text)}</h${b.level}>`;
      case 'paragraph':return `<p>${esc(b.text)}</p>`;
      case 'section':return `<section>${b.children.map(render).join('\n')}</section>`;
      case 'contact':return `<p><a href="mailto:${esc(b.email)}">${esc(b.label)}</a></p>`;
      case 'projects': {
        const c=p.collections[b.source]!;
        if(c.type!=='projects')throw new Error('Invalid projects source');
        return `<ul class="cards">${c.items.map(i=>`<li><h2>${esc(i.name)}</h2><p>${esc(i.description)}</p></li>`).join('')}</ul>`;
      }
      case 'menuList':{
        const c=p.collections[b.source]!;
        if(c.type!=='menu')throw new Error('Invalid menu source');
        return `<ul class="cards">${c.items.map(i=>`<li><h2>${esc(i.name)}</h2><p>${esc(i.description)}</p><p><strong>${esc(money(i.priceMinor))}</strong></p>${has('basket')?`<button type="button" data-add="${b.source}:${i.id}" data-name="${esc(i.name)}" data-price="${i.priceMinor}">Add ${esc(i.name)}</button>`:''}</li>`).join('')}</ul>`;
      }
    }
  }
  function pageHasMenu(keys:string[]):boolean {
    return keys.some(k=>{const b=p.nodes[k]!;return b.type==='menuList'||(b.type==='section'&&pageHasMenu(b.children));});
  }
  files.set('assets/site.css',`:root{--accent:${p.theme.accent};--background:${p.theme.background};--foreground:${p.theme.foreground}}\n`+siteCss+'\n');
  files.set('_headers',headers);
  if(has('basket')){files.set('assets/basket.css',basketCss);files.set('assets/basket.js',basketJs);}
  if(has('order.message'))files.set('assets/message.js',messageJs);
  for(const page of p.pages){
    const depth=page.path==='/'?0:page.path.slice(1).split('/').length;
    const base=depth?'../'.repeat(depth):'./';
    const url=(path:string)=>path==='/'?base:base+path.slice(1)+'/';
    const basket=has('basket')&&pageHasMenu(page.root);
    const order=basket&&has('order.message');
    const nav=p.pages.map(q=>`<a href="${url(q.path)}"${q.id===page.id?' aria-current="page"':''}>${esc(q.title)}</a>`).join('');
    const panel=basket?`<section class="basket" data-basket data-locale="${p.locale}" data-currency="${p.currency}"><h2>Your basket</h2><ul aria-live="polite"></ul><p>Total <strong data-total>${esc(money(0))}</strong></p>${order?`<p>Enquiry only. Final availability and price need confirmation.</p><a data-enquiry="${p.order!.destination}" aria-disabled="true" rel="noopener noreferrer">Prepare WhatsApp enquiry</a>`:''}</section>`:'';
    const html=`<!doctype html>
<html lang="${p.locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(page.title)} | ${esc(p.title)}</title><link rel="stylesheet" href="${base}assets/site.css">${basket?`<link rel="stylesheet" href="${base}assets/basket.css">`:''}</head>
<body><header><strong>${esc(p.title)}</strong><nav aria-label="Primary">${nav}</nav></header><main>${page.root.map(render).join('\n')}${panel}</main><footer>${esc(p.title)}</footer>${order?`<script defer src="${base}assets/message.js"></script>`:''}${basket?`<script defer src="${base}assets/basket.js"></script>`:''}</body></html>\n`;
    files.set(page.path==='/'?'index.html':page.path.slice(1)+'/index.html',html);
  }
  const inventory=[...files].sort(([a],[b])=>a.localeCompare(b)).map(([path,content])=>({path,bytes:Buffer.byteLength(content),sha256:createHash('sha256').update(content).digest('hex')}));
  const manifest={schemaVersion:1,catalogVersion:p.catalogVersion,features:resolution.selected.map(id=>({id,version:catalog.find(f=>f.id===id)!.version,reasons:resolution.reasons[id]})),files:inventory};
  return {files,manifest};
}
