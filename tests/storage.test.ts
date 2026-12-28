import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {newProject,validateProjects} from '../apps/studio/src/projects.ts';
import {makeBackup,parseBackup,copyProject} from '../apps/studio/src/storage.ts';

test('versioned workspace backup preserves incomplete draft settings and independent project copy',()=>{
  const p=newProject('cafe',defaultBrand);p.exportOptions={basket:true,message:true,destination:''};
  const restored=parseBackup(JSON.parse(JSON.stringify(makeBackup([p]))));
  assert.deepEqual(restored,[p]);
  const clone=copyProject(p);
  assert.notEqual(clone.id,p.id);assert.deepEqual(clone.data,p.data);assert.deepEqual(clone.exportOptions,p.exportOptions);
  clone.brand.name='Independent';assert.equal(p.brand.name,defaultBrand.name);
});
test('reject malformed backup versions, duplicate IDs, invalid draft fields and excessive count',()=>{
  const p=newProject('landing',defaultBrand);
  assert.throws(()=>parseBackup({...makeBackup([p]),version:2}));
  assert.throws(()=>parseBackup({...makeBackup([p]),createdAt:'invalid'}));
  assert.throws(()=>validateProjects([p,p]));
  assert.throws(()=>validateProjects([{...p,updated:Infinity}]));
  assert.throws(()=>validateProjects(Array(501).fill(p)));
  assert.throws(()=>parseBackup({...makeBackup([p]),projects:[{...p,brand:{...p.brand,palette:{}}}]}));
});
