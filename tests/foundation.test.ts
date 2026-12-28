import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseProject } from '../packages/schema/index.ts';
import { catalog } from '../packages/catalog/index.ts';
import type { Feature } from '../packages/schema/index.ts';
import { cafe,portfolio,withMessageOrder } from '../fixtures/projects.ts';
import { compareResolution,resolveFeatures,validatePublishable } from '../packages/resolver/index.ts';
import { exportStatic } from '../packages/export-static/index.ts';

test('fixtures round trip, unsupported versions preserve recovery requirement',()=>{
  assert.deepEqual(parseProject(JSON.parse(JSON.stringify(cafe))),cafe);
  assert.throws(()=>parseProject({...cafe,schemaVersion:2}),/Unsupported/);
});
test('duplicate pages, traversal routes, unsafe currencies and invalid prices fail',()=>{
  assert.throws(()=>parseProject({...cafe,pages:[...cafe.pages,...cafe.pages]}));
  assert.throws(()=>parseProject({...cafe,pages:[{...cafe.pages[0],path:'/../escape'}]}));
  assert.throws(()=>parseProject({...cafe,currency:'fake'}));
  const p=structuredClone(cafe);
  const c=p.collections.dishes!;
  if(c.type==='menu')c.items[0]!.priceMinor=-1;
  assert.throws(()=>parseProject(p));
});
test('block cycles, duplicate placement, invalid bindings, missing blocks fail',()=>{
  assert.throws(()=>parseProject({...cafe,nodes:{...cafe.nodes,welcome:{type:'section',children:['welcome']}}}));
  assert.throws(()=>parseProject({...cafe,pages:[{...cafe.pages[0],root:['welcome','welcome','menu','description']}]}));
  assert.throws(()=>parseProject({...cafe,nodes:{...cafe.nodes,menu:{type:'menuList',source:'missing'}}}));
  assert.throws(()=>parseProject({...cafe,pages:[{...cafe.pages[0],root:['missing']}]}));
});
test('draft may lack destination; publish must reject',()=>{
  const p=parseProject({...cafe,requested:['menu','order.message']});
  assert.throws(()=>validatePublishable(p),/order.destination/);
});
test('dependency closure and pruning preserve shared roots',()=>{
  const before=resolveFeatures(cafe), after=resolveFeatures(withMessageOrder());
  assert.deepEqual(before.selected,['core','menu']);
  assert.deepEqual(after.selected,['basket','core','menu','order.message']);
  assert.deepEqual(compareResolution(after,before),{added:[],removed:['basket','order.message']});
  const keep=resolveFeatures(parseProject({...cafe,requested:['menu','basket']}));
  assert.deepEqual(keep.selected,['basket','core','menu']);
  assert.ok(after.reasons.menu!.includes('Required by basket'));
});
test('excluded, unknown, planned and incompatible targets fail explicitly',()=>{
  assert.throws(()=>resolveFeatures(parseProject({...withMessageOrder(),excluded:['basket']})),/Excluded dependency/);
  assert.throws(()=>resolveFeatures(parseProject({...cafe,requested:['unknown']})),/Unknown feature/);
  assert.throws(()=>resolveFeatures(parseProject({...cafe,requested:['identity']})),/Unavailable/);
  assert.throws(()=>resolveFeatures(parseProject({...cafe,target:{...cafe.target,pwa:true}})),/PWA/);
});
const extension=(id:string,extra:Partial<Feature>={}):Feature=>({...catalog[0]!,id,label:id,files:[],...extra});
const custom=(requested:string[],providers:Record<string,string>={})=>parseProject({...cafe,requested,providers});
test('cycles, conflicts and duplicate manifests fail',()=>{
  assert.throws(()=>resolveFeatures(custom(['a']),[...catalog,extension('a',{requires:['b']}),extension('b',{requires:['a']})]),/cycle/);
  assert.throws(()=>resolveFeatures(custom(['a','b']),[...catalog,extension('a',{conflicts:['b']}),extension('b')]),/Conflicting/);
  assert.throws(()=>resolveFeatures(cafe,[...catalog,catalog[0]!]),/Duplicate/);
});
test('choose among providers without silently adding paid service',()=>{
  const features=[...catalog,extension('choice',{alternatives:[{key:'provider',options:['free','paid']}]}),extension('free'),extension('paid',{cost:'provider'})];
  assert.throws(()=>resolveFeatures(custom(['choice']),features),/Choose a provider/);
  assert.throws(()=>resolveFeatures(custom(['choice'],{provider:'paid'}),features),/approval/);
  assert.ok(resolveFeatures(custom(['choice'],{provider:'free'}),features).selected.includes('free'));
});
test('deterministic resolver despite request/registry ordering',()=>{
  const p=withMessageOrder();
  assert.deepEqual(resolveFeatures(p),resolveFeatures({...p,requested:[...p.requested].reverse()},[...catalog].reverse()));
});
test('export removes basket and message code while keeping menu unchanged',()=>{
  const plain=exportStatic(cafe), active=exportStatic(withMessageOrder());
  const removed=exportStatic({...withMessageOrder(),requested:['menu'],order:undefined});
  assert.deepEqual(removed,plain);
  assert.deepEqual([...active.files.keys()].filter(x=>!plain.files.has(x)).sort(),['assets/basket.css','assets/basket.js','assets/message.js']);
  assert.match(active.files.get('index.html')!,/data-add/);
  assert.match(plain.files.get('index.html')!,/Masala dosa/);
  assert.doesNotMatch([...plain.files.values()].join('\n'),/data-basket|wa\.me|data-add|message\.js/);
});
test('portfolio has zero scripts or commerce/customer data',()=>{
  const result=exportStatic(portfolio);
  assert.deepEqual(result.manifest.features.map(f=>f.id),['contact.email','core','portfolio']);
  assert.equal([...result.files.keys()].filter(k=>k.endsWith('.js')).length,0);
  assert.doesNotMatch([...result.files.values()].join('\n'),/data-basket|wa\.me|Masala dosa|payment/);
});
test('user text is escaped and colour injection rejected',()=>{
  const p=parseProject({...cafe,nodes:{...cafe.nodes,welcome:{type:'heading',level:1,text:'<script>alert(1)</script>'}}});
  assert.match(exportStatic(p).files.get('index.html')!,/&lt;script&gt;/);
  assert.throws(()=>parseProject({...cafe,theme:{...cafe.theme,accent:'red; background:url(x)'}}));
});
test('nested routes use portable relative paths',()=>{
  const p=parseProject({...portfolio,pages:[...portfolio.pages,{id:'other',path:'/work/details',title:'Details',root:['other']}],nodes:{...portfolio.nodes,other:{type:'heading',level:1,text:'Details'}}});
  const result=exportStatic(p);
  assert.match(result.files.get('work/details/index.html')!,/\.\.\/\.\.\/assets\/site\.css/);
  assert.match(result.files.get('index.html')!,/href="\.\/work\/details\/"/);
});
