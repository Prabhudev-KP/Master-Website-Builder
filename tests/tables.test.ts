import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TableSchema,makeTable,tableCellAt,tableCellUpdate,tableTrack,mergeTableCells,splitTableCell,tableCanStack,parseTabularText,tableFromText,tableMarkup,tableCss} from '../packages/design/index.ts';
import {newProject,validateProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {toPortable,fromPortable,previewHTML} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {cloneStructure} from '../apps/studio/src/transactions.ts';
import {copyElements,duplicateElements} from '../apps/studio/src/editorCommands.ts';
import {auditBuild} from '../packages/quality/index.ts';
test('table rectangles, merge/split, insert/delete and track reorder are validated',()=>{
 let t=makeTable(4,4);t=tableCellUpdate(t,1,1,{text:'A'});t=tableCellUpdate(t,2,2,{text:'B'});
 t=mergeTableCells(t,{r:1,c:1,endR:2,endC:2});assert.equal(tableCellAt(t,2,2)?.text,'A\nB');assert.equal(tableCellAt(t,2,2)?.rs,2);
 assert.throws(()=>mergeTableCells(t,{r:0,c:1,endR:1,endC:1}));assert.throws(()=>tableTrack(t,'row','move-down',1));assert.throws(()=>mergeTableCells(t,{r:2,c:2,endR:3,endC:3}));
 t=tableTrack(t,'row','insert',2);assert.equal(tableCellAt(t,3,2)?.rs,3);t=tableTrack(t,'column','insert',2);assert.equal(tableCellAt(t,3,3)?.cs,3);
 t=tableTrack(t,'row','delete',2);t=tableTrack(t,'column','delete',2);assert.equal(tableCellAt(t,2,2)?.rs,2);t=splitTableCell(t,2,2);assert.equal(tableCellAt(t,1,1)?.text,'A\nB');assert.equal(tableCellAt(t,2,2)?.text,'');
 t=tableTrack(t,'row','move-down',1);assert.equal(tableCellAt(t,2,1)?.text,'A\nB');t=tableTrack(t,'column','move-down',1);assert.equal(tableCellAt(t,2,2)?.text,'A\nB');
 assert.throws(()=>TableSchema.parse({...t,cells:[...t.cells,t.cells[0]]}));assert.throws(()=>TableSchema.parse({...t,cells:t.cells.slice(1)}));assert.throws(()=>tableCellUpdate(t,2,2,{style:{fill:'red;display:none'}}));assert.ok(tableCanStack(t));
});
test('quoted CSV/TSV is bounded literal text, escaped markup and table export round trip',()=>{
 const rows=parseTabularText('Name,Details\r\n"A, B","line 1\nline ""2"""\r\n',',');assert.deepEqual(rows,[['Name','Details'],['A, B','line 1\nline "2"']]);assert.deepEqual(parseTabularText('a\tb\n1\t2','\t'),[['a','b'],['1','2']]);assert.throws(()=>parseTabularText('"unclosed',','));assert.throws(()=>parseTabularText(Array(13).fill('x').join(','),','));
 let t=tableFromText(makeTable(), 'Product,Value\n<script>,=1+1\nB,2',',');t={...t,caption:'<Prices>',headerColumn:true,responsive:'stack'};t=tableCellUpdate(t,1,1,{style:{fill:'#ffff00',bold:true,align:'right'}});
 const html=tableMarkup(t);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);assert.match(html,/=1\+1/);assert.match(html,/scope="col"/);assert.match(html,/scope="row"/);assert.match(html,/mwb-table-stack/);assert.match(tableCss('fixture',t),/min-width:300px/);
 const p=newProject('blank',defaultBrand);p.data.content=[{type:'Table',props:{id:'test-table',table:t}}];const project=toPortable(validateProject(p)),build=renderStatic(project);assert.equal(auditBuild(project,build).errors,0);assert.match(build.files.get('index.html')!,/&lt;Prices&gt;/);assert.match(build.files.get('assets/site.css')!,/background:#ffff00/);assert.match(previewHTML(project),/mwb-table-stack/);assert.deepEqual(toPortable(fromPortable(project)).nodes['test-table'],project.nodes['test-table']);const dup=duplicateElements(p.data,['test-table']).data;assert.equal(dup.content.length,2);assert.equal(copyElements(p.data,['test-table']).blocks.length,1);
 const clone=cloneStructure(p);const b=clone.data.content[0]!;assert.equal(b.type,'Table');if(b.type==='Table')assert.ok(b.props.table.cells.every(a=>a.text==='')&&!b.props.table.caption);
});
