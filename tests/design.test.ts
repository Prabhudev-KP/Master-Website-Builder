import {test} from 'node:test';
import assert from 'node:assert/strict';
import {styleCatalogue,presetIds,visualStyle,DesignSelectionSchema,ComponentStyleSchema,designTokens,changeDesign,restoreDesign,emptyStudio,designStudioSchema,headingStyle,layoutIds,layoutCss,lightingIds,resolvePalette,lightingCss,responsiveCss,LayoutSchema,MotionSchema,motionCss,defaultMotion,entranceIds,hoverIds,type DesignSelection} from '../packages/design/index.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {newProject} from '../apps/studio/src/projects.ts';
import {toPortable,fromPortable} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
test('62 catalogue entries, 54 executable catalogue entries, bounded safe styling',()=>{
 assert.equal(styleCatalogue.length,62);assert.equal(styleCatalogue.filter(x=>x.status==='ready').length,54);
 for(const aesthetic of presetIds){const s={version:1 as const,aesthetic,intensity:100};assert.ok(visualStyle('dish',s).borderRadius);assert.equal(visualStyle('dish',s,{radius:7}).borderRadius,'7px');}
 assert.throws(()=>DesignSelectionSchema.parse({version:1,aesthetic:'unknown',intensity:100}));
 assert.throws(()=>ComponentStyleSchema.parse({background:'red;display:none'}));
 assert.throws(()=>ComponentStyleSchema.parse({padding:200}));
});
test('style selection, nested overrides and all four new blocks round trip and export selectively',()=>{
 const p=newProject('cafe',{...defaultBrand,design:{version:1,aesthetic:'brutal',intensity:100}});
 const menu=p.data.content.find(x=>x.type==='Menu')!;
 if(menu.type!=='Menu')throw Error('Missing menu');
 menu.props.items[0]!.props.design={radius:7,background:'#ffffff'};
 p.data.content.push({type:'Feature',props:{id:'feature',title:'Fresh',description:'Daily',design:{padding:12}}},{type:'Testimonial',props:{id:'quote',quote:'Real quote',author:'Customer'}},{type:'FAQ',props:{id:'faq',question:'Hours?',answer:'Daily'}},{type:'CTA',props:{id:'cta',title:'Visit',description:'Explore',label:'Top',target:'home'}});
 const portable=toPortable(p);const round=toPortable(fromPortable(portable));
 assert.deepEqual(round.theme,portable.theme);assert.deepEqual(round.nodes,portable.nodes);assert.deepEqual(round.collections,portable.collections);
 const result=renderStatic(portable);const css=result.files.get('assets/site.css')!;const html=result.files.get('index.html')!;
 assert.match(css,/border-radius:7px/);assert.match(css,/padding:12px/);assert.match(css,/5px 5px 0 currentColor/);assert.match(html,/<details/);assert.match(html,/<blockquote>/);assert.match(html,/href="#top">Top/);assert.ok(!result.files.has('assets/basket.js'));assert.doesNotMatch(html,/style="/);
});

test('all 29 aesthetics have distinct tokens; hybrid endpoints, custom bounds and style precedence',()=>{
 const selections=presetIds.map(aesthetic=>({version:1 as const,aesthetic,intensity:100}));
 assert.equal(new Set(selections.map(s=>JSON.stringify(visualStyle('hero',s))+JSON.stringify(visualStyle('dish',s))+JSON.stringify(headingStyle(s)))).size,29);
 const a:DesignSelection={version:1,aesthetic:'brutal',intensity:100};
 const b:DesignSelection={version:1,aesthetic:'organic',intensity:100};
 const blend:DesignSelection={...a,hybrid:{secondary:'organic',mix:50}};
 assert.equal(designTokens(blend).radius,16);
 assert.equal(designTokens({...blend,hybrid:{secondary:'organic',mix:0}}).radius,designTokens(a).radius);
 assert.equal(designTokens({...blend,hybrid:{secondary:'organic',mix:100}}).radius,designTokens(b).radius);
 const c={...blend,custom:{radius:42,padding:20,shadow:'glow' as const}};
 assert.equal(visualStyle('dish',c).borderRadius,'42px');
 assert.equal(visualStyle('dish',c,{radius:7}).borderRadius,'7px');
 assert.throws(()=>DesignSelectionSchema.parse({...a,custom:{shadow:'url(https://bad.example)'}}));
 assert.throws(()=>DesignSelectionSchema.parse({...a,hybrid:{secondary:'organic',mix:101}}));
});
test('style history, lock, preset persistence and portable export do not leak authoring metadata',()=>{
 const a:DesignSelection={version:1,aesthetic:'brutal',intensity:100};
 const b:DesignSelection={version:1,aesthetic:'organic',intensity:100,hybrid:{secondary:'minimal',mix:25},custom:{radius:22,padding:15}};
 let s=changeDesign(undefined,a,emptyStudio());s=changeDesign(s.design,b,s.studio);
 const studio={...s.studio,saved:[{name:'Signature',selection:b}],locked:true};
 assert.deepEqual(changeDesign(b,a,studio).design,b);
 assert.deepEqual(restoreDesign(b,studio).design,b);
 assert.deepEqual(restoreDesign(b,{...studio,locked:false}).design,a);
 const p=newProject('cafe',{...defaultBrand,design:b,designStudio:studio});
 const portable=toPortable(p), restored=fromPortable(portable);
 assert.deepEqual(restored.brand.design,b);assert.deepEqual(restored.brand.designStudio,studio);
 const files=renderStatic(portable).files;
 assert.match(files.get('assets/site.css')!,/border-radius:22px/);
 assert.ok([...files.values()].every(v=>typeof v!=='string'||!v.includes('Signature')));
 assert.throws(()=>designStudioSchema.parse({...studio,saved:Array.from({length:13},()=>studio.saved[0])}));
});

test('layout and lighting dimensions remain independent and restore base brand colours',()=>{
 const original=defaultBrand.palette;
 assert.deepEqual(resolvePalette(original),original);
 const active=layoutIds.filter(id=>id!=='sidebar');
 assert.equal(new Set(active.map(id=>layoutCss(id))).size,13);
 assert.throws(()=>LayoutSchema.parse('sidebar'));
 assert.equal(new Set(lightingIds.map(id=>JSON.stringify(resolvePalette(original,id)))).size,10);
 assert.ok(lightingCss('gradient').includes('linear-gradient'));
 const p=newProject('cafe',{...defaultBrand,layout:'bento',lighting:'neon'});
 const portable=toPortable(p);const restore=fromPortable(portable);
 assert.equal(restore.brand.layout,'bento');assert.equal(restore.brand.lighting,'neon');assert.deepEqual(restore.brand.palette,original);
 const f=renderStatic(portable).files;assert.match(f.get('assets/site.css')!,/--background:#0d1020/);assert.match(f.get('assets/site.css')!,/grid-column:span 2/);assert.match(f.get('index.html')!,/class="mwb-site"/);
});
test('responsive styles validate, persist and generate ordered media queries',()=>{
 const p=newProject('cafe',defaultBrand);
 const hero=p.data.content.find(n=>n.type==='Hero')!;hero.props.design={padding:40,tablet:{padding:20,radius:10},mobile:{padding:8,align:'center'}};
 const portable=toPortable(p);const restored=fromPortable(portable);
 assert.deepEqual(restored.data.content.find(n=>n.type==='Hero')?.props.design,hero.props.design);
 const css=renderStatic(portable).files.get('assets/site.css')!;
 assert.match(css,/@media\(max-width:1023px\).*padding:20px!important/);assert.match(css,/@media\(max-width:767px\).*padding:8px!important/);
 assert.ok(responsiveCss('test',hero.props.design).indexOf('1023')<responsiveCss('test',hero.props.design).indexOf('767'));
 assert.throws(()=>ComponentStyleSchema.parse({mobile:{padding:1000}}));
});

test('motion choices are independent, validated, reduced-motion safe and selectively exported',()=>{
 assert.equal(motionCss(), '');assert.equal(motionCss(defaultMotion),'');
 assert.equal(new Set(entranceIds.map(entrance=>motionCss({...defaultMotion,entrance}))).size,entranceIds.length);
 assert.equal(new Set(hoverIds.map(hover=>motionCss({...defaultMotion,hover}))).size,hoverIds.length);
 assert.throws(()=>MotionSchema.parse({...defaultMotion,duration:1001}));
 assert.throws(()=>MotionSchema.parse({...defaultMotion,entrance:'url(https://bad.example)'}));
 assert.throws(()=>MotionSchema.parse({...defaultMotion,script:'alert(1)'}));
 const motion={...defaultMotion,entrance:'kinetic' as const,hover:'lift' as const,scroll:true,duration:600};
 const css=motionCss(motion);assert.match(css,/@media\(prefers-reduced-motion:no-preference\)/);assert.match(css,/@supports\(animation-timeline:view\(\)\)/);assert.match(css,/mwb-enter-kinetic 600ms/);assert.ok(new TextEncoder().encode(css).length<4096);
 const p=newProject('cafe',{...defaultBrand,motion});const portable=toPortable(p);
 assert.deepEqual(fromPortable(portable).brand.motion,motion);
 const files=renderStatic(portable).files;assert.match(files.get('index.html')!,/class="mwb-site"/);assert.ok(files.get('assets/site.css')!.includes(css));assert.ok(![...files.keys()].some(k=>k.endsWith('.js')));
 const original=renderStatic(toPortable(newProject('cafe',defaultBrand))).files;
 assert.doesNotMatch(original.get('assets/site.css')!,/mwb-enter-|mwb-scroll-entry/);
});
