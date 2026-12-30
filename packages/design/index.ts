import {z} from 'zod';
export * from './dimensions.ts';
export * from './pageSurface.ts';
export * from './groups.ts';
export * from './motion.ts';
export * from './placement.ts';
export * from './contour.ts';
export * from './snap.ts';
export * from './box.ts';
export * from './shapes.ts';
export * from './tables.ts';
export * from './charts.ts';
export * from './drawing.ts';
export * from './fonts.ts';
export * from './typography.ts';
import {textFields} from './typography.ts';
import {TextEffectSchema} from './textEffects.ts';
export * from './textEffects.ts';
import {BoxSchema} from './box.ts';
import {PlacementSchema} from './placement.ts';
export const aestheticNames=['Minimalism','Expressive Minimalism','Maximalism','Flat Design','Material Design','Skeuomorphism / Light Skeuomorphism','Neumorphism (Soft UI)','Glassmorphism / Liquid Glass / Frosted Glass','Claymorphism','Brutalism / Neo-Brutalism / Tactile Brutalism','Cute-alism (Brutalism + Playful/Kawaii)','Swiss / International Typographic Style','Editorial / Magazine Style','Bauhaus','Art Deco','Retro / Vintage','Y2K / Early-2000s / Dial-Up Aesthetic','Vaporwave / Synthwave','Cyberpunk / Futuristic / Sci-Fi','Abstract / Conceptual / Surreal','Organic / Biophilic / Nature-Inspired','Hand-Drawn / Doodle / Human Scribble','Collage / Scrapbook / Zine','Pop Art / Comic / Halftone','Memphis Design','Corporate / Clean / Professional','Luxury / High-Fashion / Elegant','Cozy / Warm / Snug Simple','Industrial / Technical / Wireframe'] as const;
export const layoutNames=['Bento Grid','Asymmetrical Grid','Split-Screen Layout','Card-Based Layout','Masonry Grid','Single-Column / One-Page Layout','F-Pattern Layout','Z-Pattern Layout','Full-Screen Hero / Full-Bleed Layout','Typography-First / Text-Only Hero Layout','Sidebar / Dashboard Layout','Modular / Block Layout','Horizontal Scrolling Layout','Mobile-First / Thumb-Zone Layout'] as const;
export const colorNames=['Light Mode','Dark Mode / Dark-First','Monochrome / Black & White','Duotone','High-Contrast / Chromatic Extreme','Pastel / Muted','Neon / Dark-Neon','Gradient / Mesh Gradient / Kinetic Gradient','Earth Tones / Warm Neutral','Textured / Film Grain / CSS Noise'] as const;
export const motionNames=['Scrollytelling (Scroll-Driven Storytelling)','Parallax Scrolling','Immersive 3D / WebGL / Spatial Design','Kinetic Typography','Micro-Interaction Driven','Gamified UI','Experimental Navigation','Conversational / AI-Native / Zero-UI','Data-Visualization / Interactive Dashboard'] as const;
export const presetIds=['minimal','expressive','maximal','flat','material','skeuo','neumo','glass','clay','brutal','cute','swiss','editorial','bauhaus','deco','retro','y2k','vapor','cyber','abstract','organic','doodle','collage','pop','memphis','corporate','luxury','cozy','industrial'] as const;
export type PresetId=typeof presetIds[number];
const shadowValues=['none','soft','raised','hard','offset','inset','glow'] as const;
const patternValues=['none','grid','dots','stripes','diagonal'] as const;
const shadowCss={none:'none',soft:'0 8px 24px #00000012',raised:'0 5px 18px #00000026',hard:'5px 5px 0 currentColor',offset:'3px 7px 0 #00000028',inset:'inset 0 1px 5px #00000020',glow:'0 0 16px #88888855'} as const;
const patternCss={none:'none',grid:'linear-gradient(#8080800b 1px,transparent 1px),linear-gradient(90deg,#8080800b 1px,transparent 1px)',dots:'radial-gradient(#80808020 1px,transparent 1px)',stripes:'repeating-linear-gradient(0deg,transparent 0 7px,#8080800a 7px 8px)',diagonal:'repeating-linear-gradient(135deg,transparent 0 12px,#80808010 12px 13px)'} as const;
const CustomTokensSchema=z.strictObject({radius:z.number().int().min(0).max(64).optional(),padding:z.number().int().min(0).max(96).optional(),border:z.number().int().min(0).max(8).optional(),weight:z.number().int().min(300).max(900).optional(),tracking:z.number().min(-.08).max(.16).optional(),shadow:z.enum(shadowValues).optional(),pattern:z.enum(patternValues).optional()});
export type CustomTokens=z.infer<typeof CustomTokensSchema>;
export const DesignSelectionSchema=z.strictObject({version:z.literal(1),aesthetic:z.enum(presetIds),intensity:z.number().int().min(0).max(100),hybrid:z.strictObject({secondary:z.enum(presetIds),mix:z.number().int().min(0).max(100)}).optional(),custom:CustomTokensSchema.optional()});
export type DesignSelection=z.infer<typeof DesignSelectionSchema>;
const componentFields={...textFields,box:BoxSchema.optional(),padding:z.number().int().min(0).max(96).optional(),radius:z.number().int().min(0).max(64).optional(),borderWidth:z.number().int().min(0).max(8).optional(),align:z.enum(['left','center','right','justify']).optional(),background:z.string().regex(/^#[a-f0-9]{6}$/i).optional(),foreground:z.string().regex(/^#[a-f0-9]{6}$/i).optional()};
const BreakpointStyleSchema=z.strictObject(componentFields);
export const ComponentStyleSchema=z.strictObject({...componentFields,textEffect:TextEffectSchema.optional(),placement:PlacementSchema.optional(),tablet:BreakpointStyleSchema.optional(),mobile:BreakpointStyleSchema.optional()});
export type ComponentStyle=z.infer<typeof ComponentStyleSchema>;
type Tokens={radius:number;padding:number;border:number;weight:number;tracking:number;shadow:typeof shadowValues[number];pattern:typeof patternValues[number];borderStyle:'solid'|'dashed'|'double'|'dotted';caps:boolean};
const token=(radius:number,padding:number,border:number,weight:number,tracking:number,shadow:Tokens['shadow']='none',pattern:Tokens['pattern']='none',borderStyle:Tokens['borderStyle']='solid',caps=false):Tokens=>({radius,padding,border,weight,tracking,shadow,pattern,borderStyle,caps});
const tokenList=[
 token(0,48,1,400,-.03),token(18,60,0,800,-.07),token(8,24,4,900,-.04,'hard','diagonal'),token(4,32,0,700,-.02),token(16,32,0,600,0,'raised'),
 token(10,28,2,700,-.01,'inset','stripes'),token(26,32,0,500,-.02,'soft'),token(22,42,1,500,-.02,'glow','diagonal'),token(36,26,2,700,-.03,'raised'),
 token(0,30,3,800,-.05,'hard'),token(28,26,3,800,-.03,'hard','dots'),token(0,52,1,700,-.06,'none','grid'),
 token(0,68,1,400,-.045,'none','stripes'),token(2,28,3,800,-.01,'offset','grid', 'solid',true),token(0,58,4,500,.08,'none','diagonal','double',true),
 token(8,36,2,600,.02,'offset','stripes'),token(20,24,2,800,.025,'glow','grid'),token(6,36,2,700,.07,'glow','stripes', 'solid',true),
 token(0,28,2,800,.07,'glow','grid','dashed',true),token(48,44,1,600,-.07,'soft','diagonal'),token(32,40,1,500,-.02,'soft'),
 token(18,30,2,600,-.01,'offset','dots','dashed'),token(3,24,2,700,-.03,'offset','stripes','dotted'),token(2,24,4,900,-.04,'hard','dots', 'solid',true),
 token(20,34,2,800,-.03,'offset','diagonal'),token(8,32,1,600,-.015,'soft'),token(0,64,1,300,.025),token(24,36,1,500,-.01,'soft','dots'),token(0,24,2,700,.04,'none','grid','dashed',true)
] as const;
export const presets=Object.fromEntries(presetIds.map((id,i)=>[id,{name:aestheticNames[i]!,...tokenList[i]!}])) as Record<PresetId,Tokens&{name:string}>;
export function designTokens(selection:DesignSelection):Tokens{
 const s=DesignSelectionSchema.parse(selection),primary=presets[s.aesthetic];
 let t:Tokens={...primary};
 if(s.hybrid){const second=presets[s.hybrid.secondary],mix=s.hybrid.mix/100;const blend=(a:number,b:number)=>a+(b-a)*mix;
 t={...t,...(mix>=.5?{shadow:second.shadow,pattern:second.pattern,borderStyle:second.borderStyle,caps:second.caps}:{}),radius:Math.round(blend(primary.radius,second.radius)),padding:Math.round(blend(primary.padding,second.padding)),border:Math.round(blend(primary.border,second.border)),weight:Math.round(blend(primary.weight,second.weight)),tracking:blend(primary.tracking,second.tracking)};}
 return {...t,...Object.fromEntries(Object.entries(s.custom??{}).filter(([,v])=>v!==undefined))};
}
export const designStudioSchema=z.strictObject({locked:z.boolean(),saved:z.array(z.strictObject({name:z.string().trim().min(1).max(40),selection:DesignSelectionSchema})).max(12),history:z.array(DesignSelectionSchema.nullable()).max(10)});
export type DesignStudio=z.infer<typeof designStudioSchema>;
export const emptyStudio=():DesignStudio=>({locked:false,saved:[],history:[]});
export function changeDesign(current:DesignSelection|undefined,next:DesignSelection|undefined,studio:DesignStudio,record=true){
 const state=designStudioSchema.parse(studio);
 if(state.locked)return {design:current,studio:state};
 const design=next?DesignSelectionSchema.parse(next):undefined;
 if(JSON.stringify(current)===JSON.stringify(design))return {design,studio:state};
 return {design,studio:{...state,history:record?[current??null,...state.history].slice(0,10):state.history}};
}
export function restoreDesign(current:DesignSelection|undefined,studio:DesignStudio){
 const state=designStudioSchema.parse(studio);
 if(state.locked||!state.history.length)return {design:current,studio:state};
 return {design:state.history[0]??undefined,studio:{...state,history:state.history.slice(1)}};
}
export const styleCatalogue=[
  ...aestheticNames.map(name=>({group:'Aesthetic',name,preset:presetIds.find(id=>presets[id].name===name),status:presetIds.some(id=>presets[id].name===name)?'ready':'planned'})),
  ...layoutNames.map(name=>({group:'Layout',name,status:'ready'})),
  ...colorNames.map(name=>({group:'Colour & lighting',name,status:'ready'})),
  ...motionNames.map((name,i)=>({group:'Interaction & motion',name,status:i===3||i===4?'ready':i===0?'partial':'planned'})),
];
export function recommend(preset:string){return preset==='cafe'?'organic':preset==='landing'?'corporate':'minimal';}
export type VisualKind='header'|'logo'|'navItem'|'hero'|'menuList'|'dish'|'footer'|'paragraph'|'feature'|'testimonial'|'faq'|'cta'|'image'|'shape'|'table'|'chart'|'drawing';
type Styles=Record<string,string|number>;
export function visualStyle(kind:VisualKind,selection?:DesignSelection,override?:ComponentStyle):Styles{
  const style:Styles={};
  if(selection){const {intensity}=DesignSelectionSchema.parse(selection);const p=designTokens(selection),t=intensity/100;
    const lerp=(a:number,b:number)=>Math.round(a+(b-a)*t);
    if(['hero','menuList','feature','testimonial','faq','cta'].includes(kind)){style.padding=lerp(30,p.padding)+'px';}
    if(['dish','feature','testimonial','faq','cta'].includes(kind)){style.borderRadius=lerp(14,p.radius)+'px';style.borderWidth=lerp(1,p.border)+'px';style.borderStyle=t>=.5?p.borderStyle:'solid';style.borderColor='currentColor';style.boxShadow=t>=.5?shadowCss[p.shadow]:'none';}
    if(kind==='hero'){style.borderRadius=lerp(0,p.radius)+'px';style.fontWeight=lerp(500,p.weight);if(t>=.5&&p.pattern!=='none'){style.backgroundImage=patternCss[p.pattern];style.backgroundSize='16px 16px';}}
  }
  if(override){const o=ComponentStyleSchema.parse(override);if(o.padding!==undefined)style.padding=o.padding+'px';if(o.radius!==undefined)style.borderRadius=o.radius+'px';if(o.borderWidth!==undefined){style.borderWidth=o.borderWidth+'px';style.borderStyle='solid';style.borderColor='currentColor';}if(o.align)style.textAlign=o.align;if(o.background)style.background=o.background;if(o.foreground)style.color=o.foreground;}
  return style;
}
export const cssDeclarations=(styles:Styles)=>Object.entries(styles).map(([k,v])=>k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+':'+v).join(';');
export const nodeClass=(id:string)=>'mwb-node-'+Array.from(id).map(c=>c.codePointAt(0)!.toString(16)).join('-');
export function headingWeight(selection?:DesignSelection){return selection?Math.round(500+(designTokens(selection).weight-500)*selection.intensity/100):500;}
export function headingStyle(selection?:DesignSelection):Styles{if(!selection)return {};const p=designTokens(selection),t=selection.intensity/100;return {fontWeight:headingWeight(selection),letterSpacing:(p.tracking*t).toFixed(3)+'em',textTransform:t>=.5&&p.caps?'uppercase':'none'};}

export function responsiveCss(cls:string,override?:ComponentStyle){if(!override)return '';const o=ComponentStyleSchema.parse(override);const rule=(width:number,b?:z.infer<typeof BreakpointStyleSchema>)=>{if(!b||!Object.keys(b).length)return '';const style=visualStyle('paragraph',undefined,b);return '@media(max-width:'+width+'px){.'+cls+'.'+cls+'.'+cls+'{'+cssDeclarations(style).split(';').filter(Boolean).map(d=>d+'!important').join(';')+'}}';};return rule(1023,o.tablet)+rule(767,o.mobile);}
export * from './paragraphStyles.ts';
