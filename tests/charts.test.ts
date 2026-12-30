import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ChartSchema,makeChart,chartKinds,chartNumber,chartImport,chartIssue,chartSvg,chartMarkup,chartCss,addChartSeries} from '../packages/design/index.ts';
import {newProject,validateProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {toPortable,fromPortable,previewHTML} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {cloneStructure} from '../apps/studio/src/transactions.ts';
import {duplicateElements} from '../apps/studio/src/editorCommands.ts';
import {auditBuild} from '../packages/quality/index.ts';
test('charts validate numeric bounds, import CSV / TSV and render all six types safely',()=>{
 assert.equal(chartNumber(' -1.25e2 '),-125);assert.equal(chartNumber(''),null);for(const v of ['NaN','Infinity','=1+1','0x10','1e12'])assert.throws(()=>chartNumber(v));
 const c=chartImport(makeChart(),'Category,Revenue,Cost\nA,10,5\nB,-4,2\nC,,3',',');assert.deepEqual(c.rows.map(r=>r.values),[[10,5],[-4,2],[null,3]]);assert.equal(addChartSeries(c).rows[0]!.values.length,3);
 assert.throws(()=>ChartSchema.parse({...c,rows:[{label:'A',x:0,values:[1]}]}));assert.throws(()=>chartImport(c,'Category,Value\nA,foo',','));
 for(const kind of chartKinds){const chart=makeChart(kind);assert.equal(chartIssue(chart),'');assert.match(chartSvg(chart),/<svg role="img"/);assert.doesNotMatch(chartSvg(chart),/NaN|Infinity/);}
 assert.equal((chartSvg(c).match(/<rect /g)??[]).length,5);assert.match(chartIssue({...c,kind:'pie'}),/nonnegative/);
 const scatter=chartImport(makeChart('scatter'),'X\tY\n-2\t4\n3\t5','\t');assert.equal(scatter.rows[0]!.x,-2);assert.equal((chartSvg(scatter).match(/<circle /g)??[]).length,2);
 const single={...makeChart('donut'),rows:[{label:'A',x:1,values:[5]}]};assert.equal((chartSvg(single).match(/<circle /g)??[]).length,2);
 const safe=chartMarkup({...c,title:'<script>alert(1)</script>'});assert.match(safe,/&lt;script&gt;/);assert.doesNotMatch(safe,/<script>/);assert.match(safe,/scope="col"/);assert.match(chartCss('test',c),/max-width:100%/);
});
test('charts persist across portable project, semantic static export, duplicate and clean structure cloning',()=>{
 const c=chartImport(makeChart(),'Name,Sales\nNorth,24\nSouth,16',',');const p=newProject('blank',defaultBrand);p.data.content=[{type:'Chart',props:{id:'test-chart',chart:{...c,title:'Sales report'}}}];const project=toPortable(validateProject(p)),build=renderStatic(project);
 assert.equal(auditBuild(project,build).errors,0);assert.match(build.files.get('index.html')!,/Sales report/);assert.match(previewHTML(project),/mwb-chart-svg/);assert.deepEqual(toPortable(fromPortable(project)).nodes['test-chart'],project.nodes['test-chart']);assert.equal(duplicateElements(p.data,['test-chart']).data.content.length,2);
 const clone=cloneStructure(p).data.content[0]!;assert.equal(clone.type,'Chart');if(clone.type==='Chart')assert.ok(clone.props.chart.rows.every(r=>r.values.every(v=>v===null))&&clone.props.chart.title==='Chart title');
});
