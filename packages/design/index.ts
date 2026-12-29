import {z} from 'zod';
export const aestheticNames=['Minimalism','Expressive Minimalism','Maximalism','Flat Design','Material Design','Skeuomorphism / Light Skeuomorphism','Neumorphism (Soft UI)','Glassmorphism / Liquid Glass / Frosted Glass','Claymorphism','Brutalism / Neo-Brutalism / Tactile Brutalism','Cute-alism (Brutalism + Playful/Kawaii)','Swiss / International Typographic Style','Editorial / Magazine Style','Bauhaus','Art Deco','Retro / Vintage','Y2K / Early-2000s / Dial-Up Aesthetic','Vaporwave / Synthwave','Cyberpunk / Futuristic / Sci-Fi','Abstract / Conceptual / Surreal','Organic / Biophilic / Nature-Inspired','Hand-Drawn / Doodle / Human Scribble','Collage / Scrapbook / Zine','Pop Art / Comic / Halftone','Memphis Design','Corporate / Clean / Professional','Luxury / High-Fashion / Elegant','Cozy / Warm / Snug Simple','Industrial / Technical / Wireframe'] as const;
export const layoutNames=['Bento Grid','Asymmetrical Grid','Split-Screen Layout','Card-Based Layout','Masonry Grid','Single-Column / One-Page Layout','F-Pattern Layout','Z-Pattern Layout','Full-Screen Hero / Full-Bleed Layout','Typography-First / Text-Only Hero Layout','Sidebar / Dashboard Layout','Modular / Block Layout','Horizontal Scrolling Layout','Mobile-First / Thumb-Zone Layout'] as const;
export const colorNames=['Light Mode','Dark Mode / Dark-First','Monochrome / Black & White','Duotone','High-Contrast / Chromatic Extreme','Pastel / Muted','Neon / Dark-Neon','Gradient / Mesh Gradient / Kinetic Gradient','Earth Tones / Warm Neutral','Textured / Film Grain / CSS Noise'] as const;
export const motionNames=['Scrollytelling (Scroll-Driven Storytelling)','Parallax Scrolling','Immersive 3D / WebGL / Spatial Design','Kinetic Typography','Micro-Interaction Driven','Gamified UI','Experimental Navigation','Conversational / AI-Native / Zero-UI','Data-Visualization / Interactive Dashboard'] as const;
export const presetIds=['minimal','flat','brutal','organic','corporate','luxury'] as const;
export const DesignSelectionSchema=z.strictObject({version:z.literal(1),aesthetic:z.enum(presetIds),intensity:z.number().int().min(0).max(100)});
export type DesignSelection=z.infer<typeof DesignSelectionSchema>;
export const ComponentStyleSchema=z.strictObject({padding:z.number().int().min(0).max(96).optional(),radius:z.number().int().min(0).max(64).optional(),borderWidth:z.number().int().min(0).max(8).optional(),align:z.enum(['left','center','right']).optional(),background:z.string().regex(/^#[a-f0-9]{6}$/i).optional(),foreground:z.string().regex(/^#[a-f0-9]{6}$/i).optional()});
export type ComponentStyle=z.infer<typeof ComponentStyleSchema>;
export const presets={minimal:{name:aestheticNames[0],radius:0,padding:48,border:1,shadow:'none',weight:400},flat:{name:aestheticNames[3],radius:4,padding:32,border:0,shadow:'none',weight:700},brutal:{name:aestheticNames[9],radius:0,padding:30,border:3,shadow:'5px 5px 0 currentColor',weight:800},organic:{name:aestheticNames[20],radius:32,padding:40,border:1,shadow:'0 8px 24px #00000012',weight:500},corporate:{name:aestheticNames[25],radius:8,padding:32,border:1,shadow:'0 4px 16px #00000012',weight:600},luxury:{name:aestheticNames[26],radius:0,padding:64,border:1,shadow:'none',weight:300}} as const;
export const styleCatalogue=[
  ...aestheticNames.map(name=>({group:'Aesthetic',name,preset:presetIds.find(id=>presets[id].name===name),status:presetIds.some(id=>presets[id].name===name)?'ready':'planned'})),
  ...layoutNames.map(name=>({group:'Layout',name,status:'planned'})),
  ...colorNames.map((name,i)=>({group:'Colour & lighting',name,status:i<2?'existing':'planned'})),
  ...motionNames.map(name=>({group:'Interaction & motion',name,status:'planned'})),
];
export function recommend(preset:string){return preset==='cafe'?'organic':preset==='landing'?'corporate':'minimal';}
export type VisualKind='header'|'logo'|'navItem'|'hero'|'menuList'|'dish'|'footer'|'paragraph'|'feature'|'testimonial'|'faq'|'cta';
type Styles=Record<string,string|number>;
export function visualStyle(kind:VisualKind,selection?:DesignSelection,override?:ComponentStyle):Styles{
  const style:Styles={};
  if(selection){const {aesthetic,intensity}=DesignSelectionSchema.parse(selection);const p=presets[aesthetic],t=intensity/100;
    const lerp=(a:number,b:number)=>Math.round(a+(b-a)*t);
    if(['hero','menuList','feature','testimonial','faq','cta'].includes(kind)){style.padding=lerp(30,p.padding)+'px';}
    if(['dish','feature','testimonial','faq','cta'].includes(kind)){style.borderRadius=lerp(14,p.radius)+'px';style.borderWidth=lerp(1,p.border)+'px';style.borderStyle='solid';style.borderColor='currentColor';style.boxShadow=t>=.5?p.shadow:'none';}
    if(kind==='hero'){style.borderRadius=lerp(0,p.radius)+'px';style.fontWeight=lerp(500,p.weight);}
  }
  if(override){const o=ComponentStyleSchema.parse(override);if(o.padding!==undefined)style.padding=o.padding+'px';if(o.radius!==undefined)style.borderRadius=o.radius+'px';if(o.borderWidth!==undefined){style.borderWidth=o.borderWidth+'px';style.borderStyle='solid';style.borderColor='currentColor';}if(o.align)style.textAlign=o.align;if(o.background)style.background=o.background;if(o.foreground)style.color=o.foreground;}
  return style;
}
export const cssDeclarations=(styles:Styles)=>Object.entries(styles).map(([k,v])=>k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+':'+v).join(';');
export const nodeClass=(id:string)=>'mwb-node-'+Array.from(id).map(c=>c.codePointAt(0)!.toString(16)).join('-');
export function headingWeight(selection?:DesignSelection){return selection?Math.round(500+(presets[selection.aesthetic].weight-500)*selection.intensity/100):500;}
