import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {newProject,validateProject} from '../apps/studio/src/projects.ts';
import {sectionSnapshot,brandSnapshot,insertSection,refreshSection,detachSection,applyBrandKit,changeLibrary,emptyLibrary,libraryBackup,parseLibraryBackup,type SectionEntry,type BrandEntry} from '../apps/studio/src/reuse.ts';
import {makeBackup,parseBackup} from '../apps/studio/src/storage.ts';
import {toPortable,buildWebsite} from '../apps/studio/src/portable.ts';
test('structure-only sections strip private copy, destinations and asset reference; fresh nested IDs',()=>{
 const p=newProject('cafe',defaultBrand);
 const menu=p.data.content.find(b=>b.type==='Menu')!;const block=sectionSnapshot(menu);
 assert.equal(block.type,'Menu');if(block.type!=='Menu')throw Error();
 assert.equal(block.props.title,'Our menu');const item=block.props.items[0]!;if(item.type!=='Dish')throw Error();assert.equal(item.props.name,'Menu item');assert.equal(item.props.price,0);
 const header=p.data.content.find(b=>b.type==='Header')!;const h=sectionSnapshot(header,true);if(h.type!=='Header')throw Error();
 assert.ok(h.props.navigation.every(n=>n.type==='NavItem'&&n.props.target==='none'));
 const image=sectionSnapshot({type:'Image',props:{id:'a',assetId:'img-a',alt:'Private',caption:'Secret',fit:'contain',ratio:'auto',decorative:false}},true);
 if(image.type!=='Image')throw Error();assert.equal(image.props.assetId,'');assert.equal(image.props.alt,'');assert.equal(image.props.caption,'');
 const entry:SectionEntry={id:'reuse-test',kind:'section',name:'Menu',revision:1,block,includeText:false};
 const target=newProject('blank',defaultBrand);const a=validateProject(insertSection(target,'home',entry));const b=validateProject(insertSection(a,'home',entry));
 assert.notEqual(b.data.content[0]!.props.id,b.data.content[1]!.props.id);assert.equal(b.sectionLinks?.length,2);
 const backup=parseBackup(JSON.parse(JSON.stringify(makeBackup([b]))));assert.deepEqual(backup,[b]);
});
test('update and detach are explicit; portable exports exclude link metadata and unrelated source data',async()=>{
 const source=newProject('cafe',defaultBrand),target=newProject('blank',{...defaultBrand,name:'Other brand'});
 const block=source.data.content.find(b=>b.type==='Hero')!;
 const entry:SectionEntry={id:'reuse-hero',kind:'section',name:'Hero',revision:1,block:sectionSnapshot(block),includeText:false};
 const a=validateProject(insertSection(target,'home',entry));const link=a.sectionLinks![0]!;
 const revised:SectionEntry={...entry,revision:2,block:sectionSnapshot({type:'Hero',props:{id:'x',title:'Approved headline',eyebrow:'WELCOME',description:'Approved text'}},true),includeText:true};
 const b=validateProject(refreshSection(a,link,revised));assert.equal(b.sectionLinks![0]!.revision,2);assert.equal(b.data.content[0]!.props.id,link.blockId);
 const c=validateProject(detachSection(b,b.sectionLinks![0]!));assert.deepEqual(c.data,b.data);assert.equal(c.sectionLinks?.length,0);
 const portable=toPortable(b);assert.ok(!JSON.stringify(portable).includes('reuse-hero'));await buildWebsite(portable);
});
test('brand kits exclude name, tagline and style history; backup retains template identities',()=>{
 const source=newProject('blank',{...defaultBrand,name:'Private company',tagline:'Private message'});
 const target=newProject('blank',{...defaultBrand,name:'Target',tagline:'Target tagline'});
 const entry:BrandEntry={kind:'brand',id:'brand-a',name:'Green',revision:1,brand:brandSnapshot(source.brand)};
 assert.ok(!JSON.stringify(entry).includes('Private'));const next=applyBrandKit(target,entry);assert.equal(next.brand.name,'Target');assert.equal(next.brand.tagline,'Target tagline');
 const l=changeLibrary(emptyLibrary,entry);assert.deepEqual(parseLibraryBackup(JSON.parse(JSON.stringify(libraryBackup(l)))),l);
 assert.throws(()=>changeLibrary(l,{...entry,id:'bad id'}));assert.throws(()=>parseLibraryBackup({format:'wrong'}));
});
