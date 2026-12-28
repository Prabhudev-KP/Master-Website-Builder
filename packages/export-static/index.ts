import {createHash} from 'node:crypto';
import {renderStatic} from './render.ts';
import type {Project} from '../schema/index.ts';
export function exportStatic(input:Project){
  const {files,binaryFiles,features,schemaVersion,catalogVersion}=renderStatic(input);
  const inventory=[...files,...binaryFiles].sort(([a],[b])=>a.localeCompare(b)).map(([path,content])=>({path,bytes:typeof content==='string'?Buffer.byteLength(content):content.byteLength,sha256:createHash('sha256').update(content).digest('hex')}));
  return {files,binaryFiles,manifest:{schemaVersion,catalogVersion,features,files:inventory}};
}
