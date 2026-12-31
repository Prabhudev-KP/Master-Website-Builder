import {PageLocaleSchema,SiteOriginSchema} from './seo.ts';
import {ParagraphStylesSchema,FontLibrarySchema,fontReferences,DrawingSchema,ChartSchema,TableSchema,PageSurfaceSchema,pageSurfaceAssetIds,ShapeSchema,DesignSelectionSchema,ComponentStyleSchema,RichTextSchema,GroupLayoutSchema,designStudioSchema,LayoutSchema,LightingSchema,MotionSchema} from '../design/index.ts';
import { z } from 'zod';
import {MediaSchema,imageFields} from '../media/index.ts';

const id = z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/);
const featureId = z.string().regex(/^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)*$/);
const text = z.string().min(1).max(4000);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const route = z.string().max(180).regex(/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$/).refine(v => v === '/' || !v.endsWith('/'), 'Use canonical route without trailing slash').refine(v=>v!=='/assets'&&!v.startsWith('/assets/'),'Route is reserved for generated assets');
const mail = z.string().email().max(254);
const name = z.string().min(1).max(120);
const money = z.number().int().min(0).max(100_000_000);
const optionalText = z.string().max(4000);
const png = z.string().max(500000).refine(v=>{if(v==='')return true;if(!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v))return false;try{return atob(v.slice(22)).startsWith('\x89PNG\r\n\x1a\n');}catch{return false;}},'Invalid PNG logo');
const design=ComponentStyleSchema.optional();
const hidden=z.boolean().optional(),locked=z.boolean().optional();
const block = z.discriminatedUnion('type', [
  z.strictObject({ design,hidden,locked, type: z.literal('heading'), text, level: z.union([z.literal(1), z.literal(2), z.literal(3)]) }),
  z.strictObject({ design,hidden,locked, type: z.literal('paragraph'), text:optionalText,rich:RichTextSchema.optional() }),
  z.strictObject({ design,hidden,locked, type: z.literal('header'), logo: z.array(id).max(100), navigation:z.array(id).max(100), compact:z.boolean() }),
  z.strictObject({ design,hidden,locked, type: z.literal('logo'), name:optionalText }),
  z.strictObject({ design,hidden,locked, type: z.literal('navItem'), label:optionalText, target:z.union([z.enum(['home','menu','about','none']),z.string().regex(/^page:[a-z][a-z0-9_-]{0,63}$/)]) }),
  z.strictObject({ design,hidden,locked, type: z.literal('footer'), text:optionalText,rich:RichTextSchema.optional() }),
  z.strictObject({ design,hidden,locked, type: z.literal('hero'), eyebrow:optionalText, title:optionalText, description:optionalText }),
  z.strictObject({ design,hidden,locked, type: z.literal('dish'), name:optionalText, description:optionalText, priceMinor:money }),
  z.strictObject({ design,hidden,locked, type: z.literal('section'), children: z.array(id).max(100),layout:GroupLayoutSchema.optional() }),
  z.strictObject({ design,hidden,locked, type: z.literal('projects'), source: id }),
  z.strictObject({ design,hidden,locked, type: z.literal('menuList'), source: id, title:optionalText.optional(), columns:z.enum(['1','2']).optional() }),
  z.strictObject({design,hidden,locked,type:z.literal('feature'),title:optionalText,description:optionalText}),
  z.strictObject({design,hidden,locked,type:z.literal('testimonial'),quote:optionalText,author:optionalText}),
  z.strictObject({design,hidden,locked,type:z.literal('faq'),question:optionalText,answer:optionalText}),
  z.strictObject({design,hidden,locked,type:z.literal('cta'),title:optionalText,description:optionalText,label:optionalText,target:z.union([z.enum(['home','none']),z.string().regex(/^page:[a-z][a-z0-9_-]{0,63}$/)])}),
  z.strictObject({ design,hidden,locked,type:z.literal('image'),...imageFields }),
  z.strictObject({design,hidden,locked,type:z.literal('shape'),shape:ShapeSchema}),
  z.strictObject({design,hidden,locked,type:z.literal('table'),table:TableSchema}),
  z.strictObject({design,hidden,locked,type:z.literal('chart'),chart:ChartSchema}),
  z.strictObject({design,hidden,locked,type:z.literal('drawing'),drawing:DrawingSchema}),
  z.strictObject({ design,hidden,locked, type: z.literal('contact'), email: mail, label: name }),
]);
const collection = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('menu'), items: z.array(z.strictObject({ id, design,hidden,locked, name:optionalText, description:optionalText, priceMinor: money })).max(1000) }),
  z.strictObject({ type: z.literal('projects'), items: z.array(z.strictObject({ id, name, description: text })).max(1000) }),
]);

export const ProjectSchema = z.strictObject({
  schemaVersion: z.literal(1),
  projectId: id,
  revision: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  preset: featureId,
  catalogVersion: z.literal('1'),
  title: name,
  locale: PageLocaleSchema,
  siteOrigin: SiteOriginSchema.optional(),
  currency: z.enum(['INR', 'USD']),
  target: z.strictObject({ delivery: z.enum(['static','dynamic']), navigation: z.enum(['mpa','spa']), pwa: z.boolean() }),
  requested: z.array(featureId).max(100),
  excluded: z.array(featureId).max(100),
  providers: z.record(featureId, featureId),
  theme: z.strictObject({ motion:MotionSchema.optional(),layout:LayoutSchema.optional(),lighting:LightingSchema.optional(),design:DesignSelectionSchema.optional(), accent: color, background: color, foreground: color, secondary:color.optional(), font:z.enum(['modern','classic']).optional() }),
  branding:z.strictObject({name,tagline:z.string().max(180),logo:png,logoSize:z.number().int().min(24).max(96),mode:z.enum(['light','dark']),designStudio:designStudioSchema.optional()}).optional(),
  media:MediaSchema.optional(),
  fonts:FontLibrarySchema.optional(),
  paragraphStyles:ParagraphStylesSchema.optional(),
  pages: z.array(z.strictObject({ id, path: route, title: name, description:z.string().max(320).optional(), locale:PageLocaleSchema.optional(), surface:PageSurfaceSchema.optional(), root: z.array(id).max(100) })).min(1).max(100),
  shared:z.strictObject({header:id.optional(),footer:id.optional()}).optional(),
  nodes: z.record(id, block),
  collections: z.record(id, collection),
  order: z.strictObject({ destination: z.string().regex(/^[1-9][0-9]{7,14}$/).optional() }).optional(),
}).superRefine((p, ctx) => {
  const issue = (message: string, path: (string|number)[]) => ctx.addIssue({ code: 'custom', message, path });
  const unique = (values: string[], path: (string|number)[]) => {
    if (new Set(values).size !== values.length) issue('Duplicate identifiers', path);
  };
  unique(p.pages.map(x => x.id), ['pages']);
  unique(p.pages.map(x => x.path), ['pages']);
  unique(p.requested, ['requested']);
  unique(p.excluded, ['excluded']);
  for (const item of p.requested) if (p.excluded.includes(item)) issue('Feature requested and excluded', ['requested']);
  if (!p.pages.some(x => x.path === '/')) issue('Home route required', ['pages']);
  if (Object.keys(p.nodes).length > 1000) issue('Too many nodes', ['nodes']);
  for (const [key, c] of Object.entries(p.collections)) unique(c.items.map(x=>x.id), ['collections',key,'items']);
  const seen = new Set<string>();
  const stack = new Set<string>();
  function visit(key: string, depth: number, groups=0) {
    if (depth > 32) { issue('Block depth exceeds 32', ['nodes',key]); return; }
    if (stack.has(key)) { issue('Block cycle', ['nodes',key]); return; }
    if (seen.has(key)) { issue('Block used more than once', ['nodes',key]); return; }
    if (!Object.hasOwn(p.nodes,key)) { issue('Missing block', ['nodes',key]); return; }
    const b = p.nodes[key]!;
    seen.add(key); stack.add(key);
    if (b.type === 'section'){const n=groups+(b.layout?1:0);if(n>3)issue('Maximum three nested layout groups',['nodes',key]);for(const child of b.children){if(b.layout&&(!['section','hero','menuList','paragraph','feature','testimonial','faq','cta','image','shape','table','chart','drawing'].includes(p.nodes[child]?.type??'')||(p.nodes[child]?.type==='section'&&!p.nodes[child].layout)))issue('Invalid group child',['nodes',key]);visit(child,depth+1,n);}}
    if(b.type==='header'){for(const [keys,type] of [[b.logo,'logo'],[b.navigation,'navItem']] as const)for(const child of keys){if(p.nodes[child]?.type!==type)issue('Invalid header slot type',['nodes',key]);visit(child,depth+1);}}
    if (b.type === 'menuList' || b.type === 'projects') {
      const c = Object.hasOwn(p.collections,b.source) ? p.collections[b.source] : undefined;
      if (!c || c.type !== (b.type === 'menuList' ? 'menu' : 'projects')) issue('Invalid collection binding', ['nodes',key,'source']);
    }
    stack.delete(key);
  }
  p.pages.forEach(page=>page.root.forEach(key=>visit(key,0)));
  for(const type of ['header','footer'] as const){const key=p.shared?.[type];if(key){if(p.nodes[key]?.type!==type)issue('Invalid shared layout type',['shared',type]);visit(key,0);}}
  for(const [key,b] of Object.entries(p.nodes))if((b.type==='navItem'||b.type==='cta')&&b.target.startsWith('page:')&&!p.pages.some(page=>page.id===b.target.slice(5)))issue('Missing navigation page',['nodes',key,'target']);
  const fontIds=new Set((p.fonts??[]).map(a=>a.id));
  for(const [key,b] of Object.entries(p.nodes))for(const id of fontReferences(b.design))if(!fontIds.has(id))issue("Missing custom font",["nodes",key,"design"]);
  for(const [key,c] of Object.entries(p.collections))if(c.type==="menu")for(const item of c.items)for(const id of fontReferences(item.design))if(!fontIds.has(id))issue("Missing custom font",["collections",key,"items"]);
  const assetIds=new Set((p.media??[]).map(a=>a.id));
  for(const page of p.pages)for(const id of pageSurfaceAssetIds(page.surface))if(!assetIds.has(id))issue('Missing page background image',['pages',page.id,'surface']);
  for(const [key,b] of Object.entries(p.nodes))if(b.type==='image'&&b.assetId&&!assetIds.has(b.assetId))issue('Missing image asset',['nodes',key,'assetId']);
  for (const key of Object.keys(p.nodes)) if (!seen.has(key)) issue('Unreachable block', ['nodes',key]);
});

export type Project = z.infer<typeof ProjectSchema>;
export type Block = z.infer<typeof block>;

// Future migrations run on copies in sequence before validation. Never discard unknown versions.
export function parseProject(input: unknown): Project {
  if (!input || typeof input !== 'object' || !('schemaVersion' in input) || input.schemaVersion !== 1)
    throw new Error('Unsupported project schema; keep original document for recovery.');
  return ProjectSchema.parse(input);
}

export const FeatureSchema = z.strictObject({
  id: featureId, version: z.literal('1'), label: name,
  requires: z.array(featureId),
  alternatives: z.array(z.strictObject({ key: featureId, options: z.array(featureId).min(2) })),
  conflicts: z.array(featureId),
  targets: z.array(z.enum(['static-mpa','static-spa','dynamic-mpa','dynamic-spa'])).min(1),
  cost: z.enum(['free','provider']), available: z.boolean(),
  provides: z.array(featureId),
  files: z.array(z.string()),
  safeguards: z.array(z.string()),
  tests: z.array(z.string()),
});
export type Feature = z.infer<typeof FeatureSchema>;

// Editable portable documents retain hidden nodes. Publishing projects only visible subtrees.
export function visibleProject(input:Project):Project{
 const p=parseProject(input);
 if(!Object.values(p.nodes).some(n=>n.hidden)&&!Object.values(p.collections).some(c=>c.type==='menu'&&c.items.some(i=>i.hidden)))return p;
 const nodes:Project['nodes']={},collections:Project['collections']={};
 function take(key:string):boolean{
  const b=p.nodes[key]!;if(b.hidden)return false;
  if(b.type==='section')nodes[key]={...b,children:b.children.filter(take)};
  else if(b.type==='header')nodes[key]={...b,logo:b.logo.filter(take),navigation:b.navigation.filter(take)};
  else{
   nodes[key]=b;
   if(b.type==='menuList'||b.type==='projects'){const c=p.collections[b.source]!;collections[b.source]=c.type==='menu'?{...c,items:c.items.filter(i=>!i.hidden)}:c;}
  }
  return true;
 }
 const pages=p.pages.map(q=>({...q,root:q.root.filter(take)}));
 const shared:NonNullable<Project['shared']>={};for(const k of ['header','footer'] as const){const id=p.shared?.[k];if(id&&take(id))shared[k]=id;}
 return parseProject({...p,pages,nodes,collections,shared:Object.keys(shared).length?shared:undefined});
}
