import {z} from 'zod';
import {ParagraphFormatSchema} from './typography.ts';
export const ParagraphTemplateSchema=ParagraphFormatSchema.omit({line:true});
export type ParagraphTemplate=z.infer<typeof ParagraphTemplateSchema>;
export const NamedParagraphStyleSchema=z.strictObject({name:z.string().trim().min(1).max(60).refine(v=>!/[\u0000-\u001f\u007f]/.test(v)),format:ParagraphTemplateSchema});
export type NamedParagraphStyle=z.infer<typeof NamedParagraphStyleSchema>;
export const ParagraphStylesSchema=z.array(NamedParagraphStyleSchema).max(30).refine(a=>new Set(a.map(s=>s.name.toLowerCase())).size===a.length,'Paragraph style names must be unique');
export function saveParagraphStyle(styles:NamedParagraphStyle[],name:string,format:ParagraphTemplate,replace=false){
 const style=NamedParagraphStyleSchema.parse({name,format}),index=styles.findIndex(s=>s.name.toLowerCase()===style.name.toLowerCase());
 if(index!==-1&&!replace)throw Error('A style with that name already exists. Enable Replace to overwrite it.');
 return ParagraphStylesSchema.parse(index===-1?[...styles,style]:styles.map((s,i)=>i===index?style:s));
}
