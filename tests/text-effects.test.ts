import {test} from 'node:test';
import assert from 'node:assert/strict';
import {effectModes,effectPreset,TextEffectSchema,curveGeometry,textEffectCss,nodeClass} from '../packages/design/index.ts';
import {applyTextEffect,replaceText} from '../apps/studio/src/toolbox.ts';
import {newProject} from '../apps/studio/src/projects.ts';
import {defaultBrand} from '../apps/studio/src/branding.ts';
import {toPortable,fromPortable,buildWebsite} from '../apps/studio/src/portable.ts';
import {renderStatic} from '../packages/export-static/render.ts';
import {auditBuild} from '../packages/quality/index.ts';
import {toggleLayer} from '../apps/studio/src/layers.ts';
test('effect modes are bounded and generate deterministic safe CSS',()=>{
 for(const mode of effectModes){const e=effectPreset(mode);assert.deepEqual(TextEffectSchema.parse(e),e);assert.ok(textEffectCss('.example',e,false));}
 assert.throws(()=>TextEffectSchema.parse({...effectPreset('shadow'),color:'red;position:fixed'}));
 assert.throws(()=>TextEffectSchema.parse({...effectPreset('shadow'),offset:1000}));
 assert.notEqual(textEffectCss('.example',effectPreset('shadow'),false),textEffectCss('.example',{...effectPreset('shadow'),angle:180},false));
 assert.equal(curveGeometry('a\nb',effectPreset('curve')),undefined);
 assert.equal(curveGeometry('abc',effectPreset('curve'),undefined,'bullet'),undefined);
});
test('text effects roundtrip through portable data, export and reset without losing text',async()=>{
 const p=newProject('portfolio',defaultBrand);p.data=replaceText(p.data,'intro','A <safe> curve');
 for(const mode of effectModes){
  p.data=applyTextEffect(p.data,'intro',effectPreset(mode));
  const project=toPortable(p);assert.deepEqual(toPortable(fromPortable(project)).nodes,project.nodes);
  const f=renderStatic(project),html=f.files.get('index.html')!;assert.equal(auditBuild(project,f).errors,0,mode);
  assert.match(html,/A &lt;safe&gt; curve/);
  if(mode==='curve'){assert.match(html,/class="mwb-curve-svg"/);assert.match(html,/class="mwb-curve-readable"/);assert.ok(html.includes(nodeClass('intro')+'-curve-path'));assert.doesNotMatch(html,/style="/);}
 }
 const project=toPortable(p);assert.equal((await buildWebsite(project)).manifest.quality.errors,0);
 assert.throws(()=>applyTextEffect(toggleLayer(p.data,'intro','locked'),'intro',undefined));
 p.data=applyTextEffect(p.data,'intro',undefined);assert.equal(toPortable(p).nodes.intro?.design?.textEffect,undefined);
});
