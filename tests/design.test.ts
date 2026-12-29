import {test} from 'node:test';
import assert from 'node:assert/strict';
import {styleCatalogue,presetIds,visualStyle,DesignSelectionSchema,ComponentStyleSchema} from '../packages/design/index.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {newProject} from '../apps/studio/src/projects.ts';
import {toPortable,fromPortable} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
test('62 catalogue entries, six executable presets, bounded safe styling',()=>{
 assert.equal(styleCatalogue.length,62);assert.equal(styleCatalogue.filter(x=>x.status==='ready').length,6);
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
