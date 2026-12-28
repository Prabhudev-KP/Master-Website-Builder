import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractColors,paletteFrom,contrast,suggestName,defaultBrand,validateBrand} from '../apps/studio/src/branding.ts';
import {moveSibling,starter} from '../apps/studio/src/projects.ts';
import {sample} from '../apps/studio/src/trial.ts';
test('brand palette deterministic and readable in both appearances',()=>{
 assert.deepEqual(suggestName('Dev'),suggestName('Dev'));
 for(const mode of ['light','dark'] as const){const p=paletteFrom('#ffefaa','#145544',mode);assert.ok(contrast(p.accent,p.background)>=4.5);assert.ok(contrast(p.foreground,p.background)>=4.5);}
});
test('logo extraction ignores transparent pixels and returns dominant colours',()=>{
 const p=new Uint8ClampedArray([0,0,0,0,20,110,80,255,20,110,80,255,180,100,40,255]);
 assert.deepEqual(extractColors(p),['#146e50','#b46428']);
 assert.throws(()=>validateBrand({...defaultBrand,logo:'https://example.com/logo.png'}));
});
test('starter preserves brand, selects correct blocks and move modifies only siblings',()=>{
 const p=starter('portfolio',{...defaultBrand,name:'Dev',tagline:'My work'});
 assert.equal(p.content.some(c=>c.type==='Menu'),false);
 assert.equal(starter('blank',defaultBrand).content.length,0);
 const reordered=moveSibling(sample,'dish-dosa',1);
 const menu=reordered.content.find(x=>x.type==='Menu');
 assert.equal(menu?.props.items[0]?.props.id,'dish-coffee');
 assert.equal(sample.content.find(x=>x.type==='Menu')?.props.items[0]?.props.id,'dish-dosa');
});
