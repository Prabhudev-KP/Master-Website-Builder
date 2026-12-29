// Single, validated command contract for contextual toolbar, inspector and future shortcuts.
import {ComponentStyleSchema,GroupLayoutSchema,defaultGroup,type ComponentStyle,type Breakpoint} from '../../../packages/design/index.ts';
import {assertLocked,layerEntries,type LayerEntry} from './layers.ts';
import {validateTrial,walkTrial,type TrialBlock,type TrialData} from './trial.ts';
type Value=string|number|boolean|undefined;
type Group='Typography'|'Appearance'|'Layout'|'Image'|'Accessibility';
type Command={label:string;group:Group;kind:'number'|'select'|'color'|'text';min?:number;max?:number;options?:readonly string[];types?:readonly TrialBlock['type'][];target:'design'|'layout'|'props';key:string;reset?:Value};
const textTypes=['Logo','NavItem','Hero','Menu','Dish','Paragraph','Footer','Feature','Testimonial','FAQ','CTA'] as const;
export const commands={
 align:{label:'Text alignment',group:'Typography',kind:'select',options:['left','center','right'],types:textTypes,target:'design',key:'align'},
 foreground:{label:'Text colour',group:'Typography',kind:'color',types:textTypes,target:'design',key:'foreground'},
 background:{label:'Background',group:'Appearance',kind:'color',target:'design',key:'background'},
 radius:{label:'Corner radius (px)',group:'Appearance',kind:'number',min:0,max:64,target:'design',key:'radius'},
 border:{label:'Border width (px)',group:'Appearance',kind:'number',min:0,max:8,target:'design',key:'borderWidth'},
 padding:{label:'Padding (px)',group:'Layout',kind:'number',min:0,max:96,target:'design',key:'padding'},
 gap:{label:'Container gap (px)',group:'Layout',kind:'number',min:0,max:48,types:['Group'],target:'layout',key:'gap',reset:defaultGroup.gap},
 layout:{label:'Container mode',group:'Layout',kind:'select',options:['stack','grid','flex','sidebar','canvas'],types:['Group'],target:'layout',key:'mode',reset:defaultGroup.mode},
 itemAlign:{label:'Item alignment',group:'Layout',kind:'select',options:['stretch','start','center'],types:['Group'],target:'layout',key:'align',reset:defaultGroup.align},
 fit:{label:'Image fit',group:'Image',kind:'select',options:['contain','cover'],types:['Image'],target:'props',key:'fit',reset:'contain'},
 ratio:{label:'Image ratio',group:'Image',kind:'select',options:['auto','16x9','4x3','1x1'],types:['Image'],target:'props',key:'ratio',reset:'auto'},
 alt:{label:'Alternative text',group:'Accessibility',kind:'text',types:['Image'],target:'props',key:'alt',reset:''},
 decorative:{label:'Decorative image',group:'Accessibility',kind:'select',options:['informative','decorative'],types:['Image'],target:'props',key:'decorative',reset:false},
} as const satisfies Record<string,Command>;
export type CommandId=keyof typeof commands;
export const commandIds=Object.keys(commands) as CommandId[];
export function commandInfo(id:CommandId):Command{return commands[id];}
export function editable(row:LayerEntry){return !row.ancestorLocked&&!walkTrial([row.block]).some(b=>b.props.locked);}
export function compatible(id:CommandId,row:LayerEntry){const spec=commandInfo(id);return !spec.types||spec.types.includes(row.block.type);}
export function commandValue(id:CommandId,block:TrialBlock,breakpoint:Breakpoint):Value{
 const spec=commandInfo(id);
 if(spec.target==='design'){const style=block.props.design??{};const source=breakpoint==='desktop'?style:style[breakpoint]??{};return (source as Record<string,Value>)[spec.key];}
 if(spec.target==='layout'&&block.type==='Group')return (block.props.layout as unknown as Record<string,Value>)[spec.key];
 return (block.props as unknown as Record<string,Value>)[spec.key];
}
export function selectionValue(id:CommandId,rows:LayerEntry[],breakpoint:Breakpoint){
 const values=rows.map(r=>commandValue(id,r.block,breakpoint));return {mixed:values.some(v=>v!==values[0]),value:values[0]};
}
export function applyToolbox(input:TrialData,ids:string[],id:CommandId,raw:Value,breakpoint:Breakpoint='desktop'):TrialData{
 if(!Object.hasOwn(commands,id)||!['desktop','tablet','mobile'].includes(breakpoint))throw new Error('Unknown toolbox command or breakpoint.');
 const spec=commandInfo(id),data=validateTrial(input),rows=layerEntries(data),unique=new Set(ids),selected=rows.filter(r=>unique.has(r.id));
 if(!ids.length||unique.size!==ids.length||selected.length!==ids.length||selected.some(r=>!editable(r)||!compatible(id,r)))throw new Error('Choose compatible unlocked elements.');
 let value=raw===undefined?spec.reset:raw;
 if(raw!==undefined){
  if(spec.kind==='number'&&(typeof value!=='number'||!Number.isInteger(value)||value<spec.min!||value>spec.max!))throw new Error('Enter a number inside the displayed range.');
  if(spec.kind==='color'&&(typeof value!=='string'||!/^#[a-f0-9]{6}$/i.test(value)))throw new Error('Enter a six-digit colour.');
  if(spec.kind==='select'&&!spec.options?.includes(String(value)))throw new Error('Choose an available value.');
  if(spec.kind==='text'&&(typeof value!=='string'||value.length>240))throw new Error('Enter up to 240 characters.');
  if(id==='decorative')value=value==='decorative';
 }
 for(const row of selected){
  const b=row.block;
  if(spec.target==='design'){
   const design={...b.props.design};const target=breakpoint==='desktop'?design:{...design[breakpoint]};
   if(value===undefined)delete (target as Record<string,unknown>)[spec.key];else (target as Record<string,unknown>)[spec.key]=value;
   if(breakpoint!=='desktop'){if(Object.keys(target).length)design[breakpoint]=target;else delete design[breakpoint];}
   if(Object.keys(design).length)b.props.design=ComponentStyleSchema.parse(design) as ComponentStyle;else delete b.props.design;
  }else if(spec.target==='layout'&&b.type==='Group'){b.props.layout=GroupLayoutSchema.parse({...b.props.layout,[spec.key]:value});}
  else if(spec.target==='props'){(b.props as unknown as Record<string,Value>)[spec.key]=value;}
 }
 const next=validateTrial(data);assertLocked(input,next);return next;
}
