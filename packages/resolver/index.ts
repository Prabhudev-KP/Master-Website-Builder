import { FeatureSchema, visibleProject } from '../schema/index.ts';
import type { Feature, Project } from '../schema/index.ts';
import { catalog, blockRequirements } from '../catalog/index.ts';

export type Resolution = { selected: string[]; reasons: Record<string,string[]> };
export class ResolutionError extends Error {}

export function resolveFeatures(input: Project, manifests: readonly Feature[] = catalog): Resolution {
  const p = visibleProject(input);
  const registry = new Map<string,Feature>();
  for (const raw of manifests) {
    const f = FeatureSchema.parse(raw);
    if (registry.has(f.id)) throw new ResolutionError('Duplicate feature: '+f.id);
    registry.set(f.id,f);
  }
  const platform = `${p.target.delivery}-${p.target.navigation}`;
  if (p.target.pwa) throw new ResolutionError('PWA target is planned');
  const roots: [string,string][] = [['core','Required static shell']];
  p.requested.forEach(f=>roots.push([f,'Explicitly selected']));
  for (const [key,block] of Object.entries(p.nodes))
    for (const dep of blockRequirements[block.type]) roots.push([dep,'Block '+key]);
  const reasons = new Map<string,Set<string>>();
  const visiting: string[] = [];
  const completed = new Set<string>();
  const excluded = new Set(p.excluded);
  const explicit = new Set(roots.map(([key])=>key));
  function visit(key: string, reason: string) {
    const chain = [...visiting,key].join(' -> ');
    if (visiting.includes(key)) throw new ResolutionError('Dependency cycle: '+chain);
    const f = registry.get(key);
    if (!f) throw new ResolutionError('Unknown feature: '+chain);
    if (excluded.has(key)) throw new ResolutionError('Excluded dependency: '+chain);
    if (!f.available || !f.targets.some(t=>t===platform)) throw new ResolutionError('Unavailable or incompatible feature: '+chain);
    if (f.cost === 'provider' && !p.requested.includes(key))
      throw new ResolutionError('Explicit approval required for provider: '+chain);
    if (!reasons.has(key)) reasons.set(key,new Set());
    reasons.get(key)!.add(reason);
    if (completed.has(key)) return;
    visiting.push(key);
    for (const dep of [...f.requires].sort()) visit(dep,'Required by '+key);
    for (const group of [...f.alternatives].sort((a,b)=>a.key.localeCompare(b.key))) {
      const preferred = p.providers[group.key];
      const allowed = group.options.filter(id=>!excluded.has(id) && registry.get(id)?.available && registry.get(id)?.targets.some(t=>t===platform));
      const chosen = allowed.filter(id=>explicit.has(id));
      let option: string | undefined;
      if (preferred) {
        if (!allowed.includes(preferred)) throw new ResolutionError('Invalid provider: '+group.key);
        option = preferred;
      } else if (chosen.length===1) option = chosen[0];
      else if (chosen.length===0 && allowed.length===1) option = allowed[0];
      else throw new ResolutionError('Choose a provider for '+group.key+': '+allowed.sort().join(', '));
      if (!option) throw new ResolutionError('Missing provider for '+group.key);
      visit(option,'Provider for '+key+' ('+group.key+')');
    }
    visiting.pop(); completed.add(key);
  }
  for (const [key,why] of roots.sort(([a],[b])=>a.localeCompare(b))) visit(key,why);
  const selected = [...completed].sort();
  for (const key of selected)
    for (const conflict of registry.get(key)!.conflicts)
      if (completed.has(conflict)) throw new ResolutionError('Conflicting features: '+key+' and '+conflict);
  return {selected,reasons:Object.fromEntries(selected.map(k=>[k,[...reasons.get(k)!].sort()]))};
}
export function compareResolution(before: Resolution, after: Resolution) {
  return {added:after.selected.filter(k=>!before.selected.includes(k)),removed:before.selected.filter(k=>!after.selected.includes(k))};
}
export function validatePublishable(input: Project) {
  const p = visibleProject(input);
  const result = resolveFeatures(p);
  if (result.selected.includes('order.message') && !p.order?.destination)
    throw new ResolutionError('order.destination: required for message enquiries');
  if (result.selected.includes('basket') && !Object.values(p.nodes).some(n=>n.type==='menuList'))
    throw new ResolutionError('Basket needs a menuList block with purchasable items');
  for(const b of Object.values(p.nodes))if(b.type==='image'){if(!b.assetId)throw new ResolutionError('Select an image asset for each Image component.');if(!b.decorative&&!b.alt.trim())throw new ResolutionError('Add alternative text to each informative image or mark it decorative.');}
  for(const b of Object.values(p.nodes))if(b.type==='shape'&&!b.shape.decorative&&!b.shape.label.trim())throw new ResolutionError('Add a label to each informative shape or mark it decorative.');
  return {project:p,resolution:result};
}
