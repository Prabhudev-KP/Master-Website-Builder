import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sample,validateTrial } from '../apps/studio/src/trial.ts';
test('nested Puck trial snapshot validates and round trips independently of the domain document',()=>{
  assert.deepEqual(validateTrial(JSON.parse(JSON.stringify(sample))),sample);
  const copy=validateTrial(sample);
  assert.notEqual(copy,sample);
});
test('duplicate nested IDs and unsupported types are rejected',()=>{
  const bad=structuredClone(sample);
  const first=bad.content[0]!;
  bad.content.push(first);
  assert.throws(()=>validateTrial(bad),/Duplicate/);
  const other={...sample,content:[{type:'Unknown',props:{id:'bad'}}]};
  assert.throws(()=>validateTrial(other),/Invalid component type/);
});
