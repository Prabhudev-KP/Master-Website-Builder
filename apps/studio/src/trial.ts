// The editor trial format is intentionally separate from the portable Project schema.
import {ImageSettingsSchema,type ImageSettings} from '../../../packages/media/index.ts';
import type { Data, Slot } from '@puckeditor/core';
import {DrawingSchema,type DrawingSettings,ChartSchema,type ChartSettings,TableSchema,type TableSettings,ShapeSchema,type ShapeSettings,ComponentStyleSchema,GroupLayoutSchema,RichTextSchema,type RichText,type GroupLayout,type ComponentStyle} from '../../../packages/design/index.ts';
type BaseProps = {
  Group:{children:Slot;layout:GroupLayout};
  Header:{logo:Slot;navigation:Slot;compact:'yes'|'no'};
  Logo:{name:string};
  NavItem:{label:string;target?:'home'|'menu'|'about'|'none'|`page:${string}`};
  Hero:{eyebrow:string;title:string;description:string};
  Menu:{title:string;items:Slot;columns:'1'|'2'};
  Dish:{name:string;description:string;price:number};
  Paragraph:{text:string;rich?:RichText};
  Footer:{text:string;rich?:RichText};
  Feature:{title:string;description:string};
  Testimonial:{quote:string;author:string};
  FAQ:{question:string;answer:string};
  Image:ImageSettings;
  Shape:{shape:ShapeSettings};
  Table:{table:TableSettings};
  Chart:{chart:ChartSettings};
  Drawing:{drawing:DrawingSettings};
  CTA:{title:string;description:string;label:string;target:string};
};
export type TrialProps = {[K in keyof BaseProps]:BaseProps[K]&{design?:ComponentStyle;hidden?:boolean;locked?:boolean}};
export type TrialData = Data<TrialProps>;
export const sample:TrialData={
  root:{props:{title:'Copperleaf Café'}},
  content:[
    {type:'Header',props:{id:'header',compact:'yes',logo:[{type:'Logo',props:{id:'logo',name:'Copperleaf'}}],navigation:[
      {type:'NavItem',props:{id:'nav-menu',label:'Menu'}},{type:'NavItem',props:{id:'nav-about',label:'About'}},
    ]}},
    {type:'Hero',props:{id:'hero',eyebrow:'COPPERLEAF CAFÉ / SAMPLE PROJECT',title:'Good food, slow mornings.',description:'Freshly prepared South Indian favourites, coffee and a quiet place to unwind.'}},
    {type:'Menu',props:{id:'menu',title:'Today’s menu',columns:'2',items:[
      {type:'Dish',props:{id:'dish-dosa',name:'Masala dosa',description:'Golden crêpe with spiced potato.',price:120}},
      {type:'Dish',props:{id:'dish-coffee',name:'Filter coffee',description:'Strong coffee with warm milk.',price:60}},
    ]}},
  ],
};

const record = (value:unknown):value is Record<string,unknown> => !!value && typeof value==='object' && !Array.isArray(value);
const str=(value:unknown):value is string=>typeof value==='string'&&value.length<=4000;
export function validateTrial(input:unknown):TrialData {
  if(!record(input)||!Array.isArray(input.content)||!record(input.root))throw new Error('Invalid editor snapshot');
  if(input.zones && (!record(input.zones)||Object.keys(input.zones).length))throw new Error('Legacy drop zones are unsupported');
  const seen=new Set<string>();
  const groupTypes=['Group','Hero','Menu','Paragraph','Feature','Testimonial','FAQ','CTA','Image','Shape','Table','Chart','Drawing'];
  const types=['Group','Header','Logo','NavItem','Hero','Menu','Dish','Paragraph','Footer','Feature','Testimonial','FAQ','CTA','Image','Shape','Table','Chart','Drawing'];
  const slots=(value:unknown,allowed:string[],depth:number,groupDepth=0)=>{
    if(!Array.isArray(value)||value.length>100||depth>12)throw new Error('Invalid component slot');
    for(const item of value){
      if(!record(item)||typeof item.type!=='string'||!allowed.includes(item.type)||!record(item.props))throw new Error('Invalid component type');
      const p=item.props;
      if(typeof p.id!=='string'||p.id.length>120||seen.has(p.id)||!p.id||seen.size>=1000)throw new Error('Duplicate or invalid component ID');
      seen.add(p.id);
      if(p.design!==undefined)ComponentStyleSchema.parse(p.design);
      if(p.hidden!==undefined&&typeof p.hidden!=='boolean'||p.locked!==undefined&&typeof p.locked!=='boolean')throw new Error('Invalid layer state');
      const requireStrings=(keys:string[])=>{for(const k of keys)if(!str(p[k]))throw new Error('Invalid field '+k);};
      switch(item.type){
        case 'Group':if(groupDepth>=3)throw new Error('Maximum three nested groups');GroupLayoutSchema.parse(p.layout);slots(p.children,groupTypes,depth+1,groupDepth+1);break;
        case 'Header':if(!['yes','no'].includes(String(p.compact)))throw new Error('Invalid header setting');slots(p.logo,['Logo'],depth+1);slots(p.navigation,['NavItem'],depth+1);break;
        case 'Logo':requireStrings(['name']);break;
        case 'NavItem':requireStrings(['label']);if(p.target!==undefined&&!['home','menu','about','none'].includes(String(p.target))&&!(typeof p.target==='string'&&/^page:[a-z][a-z0-9_-]{0,63}$/.test(p.target)))throw new Error('Invalid navigation target');break;
        case 'Hero':requireStrings(['eyebrow','title','description']);break;
        case 'Menu':requireStrings(['title']);if(!['1','2'].includes(String(p.columns)))throw new Error('Invalid columns');slots(p.items,['Dish'],depth+1);break;
        case 'Dish':requireStrings(['name','description']);if(typeof p.price!=='number'||!Number.isFinite(p.price)||p.price<0||p.price>1e6)throw new Error('Invalid price');break;
        case 'Shape':ShapeSchema.parse(p.shape);break;
        case 'Table':TableSchema.parse(p.table);break;
        case 'Chart':ChartSchema.parse(p.chart);break;
        case 'Drawing':DrawingSchema.parse(p.drawing);break;
        case 'Image':{const {assetId,alt,decorative,fit,ratio,caption,imageEdit}=p;ImageSettingsSchema.parse({assetId,alt,decorative,fit,ratio,caption,imageEdit});break;}
        case 'Feature':requireStrings(['title','description']);break;
        case 'Testimonial':requireStrings(['quote','author']);break;
        case 'FAQ':requireStrings(['question','answer']);break;
        case 'CTA':requireStrings(['title','description','label','target']);if(!['home','none'].includes(String(p.target))&&!/^page:[a-z][a-z0-9_-]{0,63}$/.test(String(p.target)))throw new Error('Invalid CTA destination');break;
        case 'Footer':case 'Paragraph':requireStrings(['text']);if(p.rich!==undefined)RichTextSchema.parse(p.rich);break;
      }
    }
  };
  slots(input.content,types,0);
  const result=structuredClone(input) as TrialData;
  for(const b of walkTrial(result.content))if((b.type==='Paragraph'||b.type==='Footer')&&b.props.rich&&b.props.rich.source!==b.props.text)delete b.props.rich;
  return result;
}

export type TrialBlock=TrialData['content'][number];
export function childSlots(b:TrialBlock):{name:string;items:TrialData['content']}[]{
 if(b.type==='Group')return [{name:'children',items:b.props.children}];
 if(b.type==='Header')return [{name:'logo',items:b.props.logo},{name:'navigation',items:b.props.navigation}];
 if(b.type==='Menu')return [{name:'items',items:b.props.items}];
 return [];
}
export function walkTrial(items:TrialData['content'],visibleOnly=false):TrialBlock[]{
 const out:TrialBlock[]=[];function walk(rows:TrialData['content']){for(const b of rows){if(visibleOnly&&b.props.hidden)continue;out.push(b);for(const s of childSlots(b))walk(s.items);}}walk(items);return out;
}
