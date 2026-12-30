import {defaultPlacement,fonts,ComponentStyleSchema} from '../../../packages/design/index.ts';
import {assertLocked,layerEntries} from './layers.ts';
import {validateTrial,type TrialData,type TrialBlock} from './trial.ts';
export type TextBoxOptions={text:string;fontFamily:typeof fonts[number];size:number;free:boolean;x:number;y:number;width:number;height:number;target:string};
export function addTextBox(input:TrialData,o:TextBoxOptions,id='text-'+crypto.randomUUID()){
 const d=validateTrial(input),rows=layerEntries(d);let items=d.content;
 if(o.target){const r=rows.find(r=>r.id===o.target);if(!r||r.block.type!=='Group'||r.ancestorLocked||r.block.props.locked)throw Error('Choose an unlocked layout container');items=r.block.props.children;}
 const z=Math.min(1000,Math.max(0,...items.map(b=>b.props.design?.placement?.z??0))+1);
 const design=ComponentStyleSchema.parse({fontFamily:o.fontFamily,textSize:o.size,padding:0,...(o.free?{placement:{...defaultPlacement,x:o.x,y:o.y,width:o.width,height:o.height,z}}:{})});
 const b:TrialBlock={type:'Paragraph',props:{id,text:o.text,design}};items.push(b);const next=validateTrial(d);assertLocked(input,next);return next;
}
