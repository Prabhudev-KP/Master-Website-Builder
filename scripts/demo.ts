import { mkdir, writeFile, rm } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { cafe, portfolio, withMessageOrder } from '../fixtures/projects.ts';
import { exportStatic } from '../packages/export-static/index.ts';
const root=resolve('demo-output');
for(const [name,project] of [['portfolio',portfolio],['cafe',cafe],['cafe-order',withMessageOrder()]] as const){
  const {files,binaryFiles,manifest}=exportStatic(project);
  const path=resolve(root,name);
  await rm(path,{force:true,recursive:true});
  for(const [relative,content] of [...files,...binaryFiles]){
    const target=resolve(path,relative);
    if(!target.startsWith(path+'/') && !target.startsWith(path+'\\'))throw new Error('Invalid export path');
    await mkdir(dirname(target),{recursive:true});
    await writeFile(target,content);
  }
  // Keep private generation evidence outside the website directory.
  await writeFile(resolve(root,name+'.manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  console.log(name+': '+manifest.features.map(f=>f.id).join(', '));
}
