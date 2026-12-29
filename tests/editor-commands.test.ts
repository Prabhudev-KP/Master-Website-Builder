import {test} from 'node:test';
import assert from 'node:assert/strict';
import {copyElements,pasteElements,pasteAppearance,deleteElements,duplicateElements,groupCandidates,textClipboard} from '../apps/studio/src/editorCommands.ts';
import {layerEntries,toggleLayer,groupSelection} from '../apps/studio/src/layers.ts';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {defaultPlacement} from '../packages/design/index.ts';
test('clipboard preserves nested content with fresh IDs and paste without formatting removes style',()=>{
 const data=newProject('portfolio',defaultBrand).data;
 const hero=data.content.find(b=>b.props.id==='hero')!;hero.props.design={radius:12};
 const grouped=groupSelection(data,['hero','intro']);const group=layerEntries(grouped).find(r=>r.block.type==='Group')!;
 const clip=copyElements(grouped,[group.id]);const next=pasteElements(grouped,clip,group.id);assert.equal(next.ids.length,1);assert.equal(layerEntries(next.data).length,layerEntries(grouped).length+3);assert.equal(new Set(layerEntries(next.data).map(r=>r.id)).size,layerEntries(next.data).length);
 const plain=pasteElements(grouped,clip,group.id,true);assert.equal(layerEntries(plain.data).filter(r=>r.parent===plain.ids[0]+':children').every(r=>!r.block.props.design),true);
 assert.equal(groupCandidates(data,['hero','intro']),true);assert.equal(groupCandidates(data,['hero','nav-home']),false);
});
test('format paste preserves target geometry and content; cut/delete/duplicate honor locks',()=>{
 const data=newProject('portfolio',defaultBrand).data;const hero=data.content.find(b=>b.props.id==='hero')!;hero.props.design={radius:22,placement:defaultPlacement,box:{width:'300px'}};
 const intro=data.content.find(b=>b.props.id==='intro')!;intro.props.design={placement:{...defaultPlacement,x:20},box:{width:'120px'}};
 const next=pasteAppearance(data,['intro'],copyElements(data,['hero']));assert.deepEqual(layerEntries(next).find(r=>r.id==='intro')!.block.props.design,{radius:22,placement:{...defaultPlacement,x:20},box:{width:'120px'}});
 assert.equal(deleteElements(data,['intro']).content.length,data.content.length-1);
 assert.equal(duplicateElements(data,['intro']).data.content.length,data.content.length+1);
 const locked=toggleLayer(data,'intro','locked');assert.throws(()=>deleteElements(locked,['intro']),/unlocked/);assert.throws(()=>copyElements(locked,['intro']),/unlocked/);assert.throws(()=>duplicateElements(locked,['hero']),/Unlock/);
 assert.throws(()=>pasteElements(data,copyElements(data,['nav-home']),undefined),/compatible/);
 assert.throws(()=>pasteElements(data,textClipboard('text'),undefined,false,true),/Shared/);
});
