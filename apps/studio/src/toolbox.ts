import {RichTextSchema,ParagraphTemplateSchema,type RichText,type ParagraphTemplate} from '../../../packages/design/index.ts';
// Single, validated command contract for contextual toolbar, inspector and future shortcuts.
import {isCustomFont,TextEffectSchema,curveGeometry,type TextEffect,ComponentStyleSchema,GroupLayoutSchema,defaultGroup,fonts,textRoles,formatRange,editRichText,setParagraphFormat,replaceTextMatches,type ParagraphFormat,type RangeStyle,type ComponentStyle,type Breakpoint} from '../../../packages/design/index.ts';
import {assertLocked,layerEntries,type LayerEntry} from './layers.ts';
import {validateTrial,walkTrial,type TrialBlock,type TrialData} from './trial.ts';
type Value=string|number|boolean|undefined;
type Group='Typography'|'Appearance'|'Layout'|'Image'|'Accessibility';
type Command={label:string;group:Group;kind:'number'|'select'|'color'|'text';min?:number;max?:number;options?:readonly string[];types?:readonly TrialBlock['type'][];target:'design'|'layout'|'props';key:string;reset?:Value};
const textTypes=['Logo','NavItem','Hero','Menu','Dish','Paragraph','Footer','Feature','Testimonial','FAQ','CTA'] as const;
export const commands={
 align:{label:'Text alignment',group:'Typography',kind:'select',options:['left','center','right','justify'],types:textTypes,target:'design',key:'align'},
 fontFamily:{label:'Font family',group:'Typography',kind:'select',options:fonts,types:textTypes,target:'design',key:'fontFamily'},
 textSize:{label:'Font size (px)',group:'Typography',kind:'number',min:8,max:160,types:textTypes,target:'design',key:'textSize'},
 fontWeight:{label:'Font weight',group:'Typography',kind:'number',min:100,max:900,types:textTypes,target:'design',key:'fontWeight'},
 fontStyle:{label:'Italic',group:'Typography',kind:'select',options:['normal','italic'],types:textTypes,target:'design',key:'fontStyle'},
 underline:{label:'Underline',group:'Typography',kind:'select',options:['yes','no'],types:textTypes,target:'design',key:'underline'},
 strike:{label:'Strikethrough',group:'Typography',kind:'select',options:['yes','no'],types:textTypes,target:'design',key:'strike'},
 textCase:{label:'Text case',group:'Typography',kind:'select',options:['none','uppercase','lowercase','capitalize'],types:textTypes,target:'design',key:'textCase'},
 letterSpacing:{label:'Letter spacing (px)',group:'Typography',kind:'number',min:-5,max:30,types:textTypes,target:'design',key:'letterSpacing'},
 lineSpacing:{label:'Line height (%)',group:'Typography',kind:'number',min:80,max:300,types:textTypes,target:'design',key:'lineSpacing'},
 paragraphSpacing:{label:'Paragraph spacing (px)',group:'Typography',kind:'number',min:0,max:96,types:textTypes,target:'design',key:'paragraphSpacing'},
 highlight:{label:'Text highlight',group:'Typography',kind:'color',types:textTypes,target:'design',key:'highlight'},
 script:{label:'Baseline',group:'Typography',kind:'select',options:['normal','sub','super'],types:textTypes,target:'design',key:'script'},
 decorationStyle:{label:'Decoration style',group:'Typography',kind:'select',options:['solid','double','dotted','dashed','wavy'],types:textTypes,target:'design',key:'decorationStyle'},
 textRole:{label:'Text object / list',group:'Typography',kind:'select',options:textRoles,types:['Paragraph'],target:'design',key:'textRole'},
 listIndent:{label:'List indentation (px)',group:'Typography',kind:'number',min:0,max:96,types:['Paragraph'],target:'design',key:'listIndent'},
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
 const spec=commandInfo(id);if(id==='textRole')breakpoint='desktop';
 if(spec.target==='design'){const style=block.props.design??{};const source=breakpoint==='desktop'?style:style[breakpoint]??{};return (source as Record<string,Value>)[spec.key];}
 if(spec.target==='layout'&&block.type==='Group')return (block.props.layout as unknown as Record<string,Value>)[spec.key];
 return (block.props as unknown as Record<string,Value>)[spec.key];
}
export function selectionValue(id:CommandId,rows:LayerEntry[],breakpoint:Breakpoint){
 const values=rows.map(r=>commandValue(id,r.block,breakpoint));return {mixed:values.some(v=>v!==values[0]),value:values[0]};
}
export function applyToolbox(input:TrialData,ids:string[],id:CommandId,raw:Value,breakpoint:Breakpoint='desktop'):TrialData{
 if(!Object.hasOwn(commands,id)||!['desktop','tablet','mobile'].includes(breakpoint))throw new Error('Unknown toolbox command or breakpoint.');
 if(id==='textRole')breakpoint='desktop';
 const spec=commandInfo(id),data=validateTrial(input),rows=layerEntries(data),unique=new Set(ids),selected=rows.filter(r=>unique.has(r.id));
 if(!ids.length||unique.size!==ids.length||selected.length!==ids.length||selected.some(r=>!editable(r)||!compatible(id,r)))throw new Error('Choose compatible unlocked elements.');
 let value=raw===undefined?spec.reset:raw;
 if(raw!==undefined){
  if(spec.kind==='number'&&(typeof value!=='number'||!Number.isInteger(value)||value<spec.min!||value>spec.max!))throw new Error('Enter a number inside the displayed range.');
  if(spec.kind==='color'&&(typeof value!=='string'||!/^#[a-f0-9]{6}$/i.test(value)))throw new Error('Enter a six-digit colour.');
  if(spec.kind==='select'&&!(id==='fontFamily'&&isCustomFont(value))&&!spec.options?.includes(String(value)))throw new Error('Choose an available value.');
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

export const isNewTypography=(id:CommandId)=>commandInfo(id).group==='Typography';
export function resetTextStyle(input:TrialData,ids:string[],breakpoint:Breakpoint='desktop'){
 let next=input;for(const id of commandIds.filter(isNewTypography)){if(id==='textRole')continue;const rows=layerEntries(next).filter(r=>ids.includes(r.id)&&compatible(id,r));if(rows.length)next=applyToolbox(next,rows.map(r=>r.id),id,undefined,breakpoint);}
 return next;
}
export function applyTextRange(input:TrialData,id:string,start:number,end:number,patch:RangeStyle|null){
 const d=validateTrial(input),r=layerEntries(d).find(x=>x.id===id);if(!r||!editable(r)||r.block.type!=='Paragraph'&&r.block.type!=='Footer')throw Error('Select an unlocked paragraph or footer.');
 const p=r.block.props,rich=formatRange(p.text,p.rich,start,end,patch);if(rich)p.rich=rich;else delete p.rich;
 const next=validateTrial(d);assertLocked(input,next);return next;
}
export function replaceText(input:TrialData,id:string,text:string){
 const d=validateTrial(input),r=layerEntries(d).find(x=>x.id===id);if(!r||!editable(r)||r.block.type!=='Paragraph'&&r.block.type!=='Footer')throw Error('Select an unlocked paragraph or footer.');
 if(text!==r.block.props.text){const rich=editRichText(r.block.props.text,text,r.block.props.rich);r.block.props.text=text;if(rich)r.block.props.rich=rich;else delete r.block.props.rich;}const next=validateTrial(d);assertLocked(input,next);return next;
}

export function applyParagraphFormat(input:TrialData,id:string,line:number,patch:Partial<Omit<ParagraphFormat,'line'>>|null){
 const d=validateTrial(input),r=layerEntries(d).find(x=>x.id===id);if(!r||!editable(r)||r.block.type!=='Paragraph')throw Error('Select an unlocked paragraph.');
 const p=r.block.props,rich=setParagraphFormat(p.text,p.rich,line,patch,p.design?.textRole??'paragraph');if(rich)p.rich=rich;else delete p.rich;
 const next=validateTrial(d);assertLocked(input,next);return next;
}
export function findReplaceText(input:TrialData,id:string,find:string,replacement:string,all:boolean,start=0){
 const d=validateTrial(input),r=layerEntries(d).find(x=>x.id===id);if(!r||!editable(r)||r.block.type!=='Paragraph'&&r.block.type!=='Footer')throw Error('Select an unlocked text object.');
 const p=r.block.props,result=replaceTextMatches(p.text,p.rich,find,replacement,all,start);p.text=result.text;if(result.rich)p.rich=result.rich;else delete p.rich;
 const next=validateTrial(d);assertLocked(input,next);return next;
}

export function applyTextEffect(input:TrialData,id:string,effect:TextEffect|undefined){
 const data=validateTrial(input),row=layerEntries(data).find(r=>r.id===id);
 if(!row||!editable(row)||!compatible('fontWeight',row))throw Error('Select an unlocked text element.');
 const b=row.block;const design={...b.props.design};
 if(effect){const safe=TextEffectSchema.parse(effect);if(safe.mode==='curve'&&(b.type!=='Paragraph'||!curveGeometry(b.props.text,safe,b.props.rich,design.textRole)))throw Error('Curved text needs a plain single-line paragraph or heading (up to 80 characters).');design.textEffect=safe;}else delete design.textEffect;
 if(Object.keys(design).length)b.props.design=ComponentStyleSchema.parse(design);else delete b.props.design;
 const next=validateTrial(data);assertLocked(input,next);return next;
}

export function applyImageEdit(input:TrialData,id:string,patch:{imageEdit?:import('../../../packages/media/index.ts').ImageEdit;assetId?:string},media:readonly import('../../../packages/media/index.ts').MediaAsset[]){
 const d=validateTrial(input),r=layerEntries(d).find(x=>x.id===id);if(!r||!editable(r)||r.block.type!=='Image')throw Error('Choose an unlocked image.');
 const p=r.block.props;
 if('assetId' in patch){if(!media.some(a=>a.id===patch.assetId))throw Error('Choose an image from the project library.');if(p.assetId!==patch.assetId){p.assetId=patch.assetId!;if(!p.decorative)p.alt='';}}
 if('imageEdit' in patch){if(patch.imageEdit){if(!media.some(a=>a.id===p.assetId)&&(!patch.imageEdit.mask||patch.imageEdit.crop||patch.imageEdit.photo||patch.imageEdit.rotation||patch.imageEdit.flipX||patch.imageEdit.flipY||patch.imageEdit.focalX!==50||patch.imageEdit.focalY!==50))throw Error('Choose a source image first.');p.imageEdit=patch.imageEdit;}else delete p.imageEdit;}
 const next=validateTrial(d);assertLocked(input,next);return next;
}

export function applyShape(input:TrialData,id:string,shape:import('../../../packages/design/index.ts').ShapeSettings){
 const data=validateTrial(input),row=layerEntries(data).find(r=>r.id===id);if(!row||!editable(row)||row.block.type!=='Shape')throw Error('Select an unlocked shape.');
 row.block.props.shape=shape;if(shape.kind==='connector'&&!row.block.props.design?.placement){row.block.props.design={...row.block.props.design,placement:{mode:'free',x:10,y:32,width:40,height:80,z:1}};}const next=validateTrial(data);assertLocked(input,next);return next;
}

export function applyCanvasText(input:TrialData,id:string,original:{text:string;rich?:RichText},draft:{text:string;rich?:RichText}){
 const d=validateTrial(input),r=layerEntries(d).find(x=>x.id===id);if(!r||!editable(r)||r.block.type!=='Paragraph'&&r.block.type!=='Footer')throw Error('Choose an unlocked text object.');
 const p=r.block.props;if(p.text!==original.text||JSON.stringify(p.rich)!==JSON.stringify(original.rich))throw Error('Text changed elsewhere. Cancel and reopen the canvas editor.');
 if(draft.text.length>4000||draft.rich&&draft.rich.source!==draft.text)throw Error('Invalid text draft.');
 p.text=draft.text;if(draft.rich)p.rich=RichTextSchema.parse(draft.rich);else delete p.rich;
 const next=validateTrial(d);assertLocked(input,next);return next;
}
export function applyNamedParagraphStyle(input:TrialData,id:string,start:number,end:number,format:ParagraphTemplate){
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<start||end>4000)throw Error('Invalid paragraph selection.');const template=ParagraphTemplateSchema.parse(format);let d=input;
 for(let line=start;line<=end;line++){d=applyParagraphFormat(d,id,line,null);d=applyParagraphFormat(d,id,line,template);}
 return d;
}
