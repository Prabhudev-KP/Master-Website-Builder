import {z} from 'zod';
export const fonts=['system-ui','Arial','Georgia','Verdana','Tahoma','Times New Roman','Courier New','Trebuchet MS','monospace','serif','sans-serif'] as const;
export const textRoles=['paragraph','h1','h2','h3','bullet','number'] as const;
const color=z.string().regex(/^#[a-f0-9]{6}$/i);
const yesNo=z.enum(['yes','no']);
export const textFields={
 fontFamily:z.enum(fonts).optional(),textSize:z.number().int().min(8).max(160).optional(),
 fontWeight:z.number().int().min(100).max(900).optional(),fontStyle:z.enum(['normal','italic']).optional(),
 underline:yesNo.optional(),strike:yesNo.optional(),letterSpacing:z.number().int().min(-5).max(30).optional(),
 lineSpacing:z.number().int().min(80).max(300).optional(),paragraphSpacing:z.number().int().min(0).max(96).optional(),
 textCase:z.enum(['none','uppercase','lowercase','capitalize']).optional(),highlight:color.optional(),
 script:z.enum(['normal','sub','super']).optional(),listIndent:z.number().int().min(0).max(96).optional(),
 textRole:z.enum(textRoles).optional(),decorationStyle:z.enum(['solid','double','dotted','dashed','wavy']).optional()
};
export const TextFormatSchema=z.strictObject(textFields);
export type TextFormat=z.infer<typeof TextFormatSchema>;
export const RangeStyleSchema=z.strictObject({bold:yesNo.optional(),italic:yesNo.optional(),underline:yesNo.optional(),strike:yesNo.optional(),color:color.optional(),highlight:color.optional(),script:z.enum(['normal','sub','super']).optional()});
export type RangeStyle=z.infer<typeof RangeStyleSchema>;
export const RichTextSchema=z.strictObject({source:z.string().max(4000),runs:z.array(z.strictObject({start:z.number().int().min(0),end:z.number().int().min(1),style:RangeStyleSchema})).max(4000)}).superRefine((v,ctx)=>{
 let last=0;for(const r of v.runs){if(r.start<last||r.end<=r.start||r.end>v.source.length)ctx.addIssue({code:'custom',message:'Invalid or overlapping text range'});last=r.end;}
});
export type RichText=z.infer<typeof RichTextSchema>;
export function formatRange(text:string,rich:RichText|undefined,start:number,end:number,patch:RangeStyle|null):RichText|undefined{
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>text.length||start>=end)throw Error('Select a nonempty text range.');
 const safe=rich?.source===text?RichTextSchema.parse(rich).runs:[],change=patch===null?null:RangeStyleSchema.parse(patch);
 const points=[...new Set([0,text.length,start,end,...safe.flatMap(r=>[r.start,r.end])])].sort((a,b)=>a-b),runs:RichText['runs']=[];
 for(let i=0;i<points.length-1;i++){const a=points[i]!,b=points[i+1]!,old=safe.find(r=>r.start<=a&&r.end>=b)?.style??{},style=a>=start&&b<=end?(change===null?{}:{...old,...change}):old;
  if(!Object.keys(style).length)continue;
  const prev=runs.at(-1);if(prev&&prev.end===a&&JSON.stringify(prev.style)===JSON.stringify(style))prev.end=b;else runs.push({start:a,end:b,style});
 }
 return runs.length?RichTextSchema.parse({source:text,runs}):undefined;
}
export function textSegments(text:string,rich?:RichText,start=0,end=text.length){
 const runs=rich?.source===text?rich.runs:[], result:{text:string;style:RangeStyle}[]=[];let cursor=start;
 for(const r of runs){const a=Math.max(start,r.start),b=Math.min(end,r.end);if(a>=b)continue;if(cursor<a)result.push({text:text.slice(cursor,a),style:{}});result.push({text:text.slice(a,b),style:r.style});cursor=b;}
 if(cursor<end)result.push({text:text.slice(cursor,end),style:{}});return result;
}
export function textLines(text:string){let start=0;return text.split('\n').map(line=>{const a=start;start+=line.length+1;return {start:a,end:a+line.length};});}
export function rangeCss(s:RangeStyle):Record<string,string|number>{
 const css:Record<string,string|number>={};
 if(s.bold)css.fontWeight=s.bold==='yes'?700:400;if(s.italic)css.fontStyle=s.italic==='yes'?'italic':'normal';if(s.underline||s.strike)css.textDecorationLine=[s.underline==='yes'?'underline':'',s.strike==='yes'?'line-through':''].filter(Boolean).join(' ')||'none';if(s.color)css.color=s.color;if(s.highlight)css.backgroundColor=s.highlight;if(s.script){css.verticalAlign=s.script==='normal'?'baseline':s.script;css.fontSize=s.script==='normal'?'inherit':'.75em';}return css;
}
export function textCss(s:TextFormat&{foreground?:string}):Record<string,string|number>{
 const css:Record<string,string|number>={};
 if(s.fontFamily)css.fontFamily=s.fontFamily.includes(' ')?'"'+s.fontFamily+'"':s.fontFamily;if(s.textSize!==undefined)css.fontSize=s.textSize+'px';if(s.fontWeight!==undefined)css.fontWeight=s.fontWeight;if(s.fontStyle)css.fontStyle=s.fontStyle;
 if(s.underline||s.strike)css.textDecorationLine=[s.underline==='yes'?'underline':'',s.strike==='yes'?'line-through':''].filter(Boolean).join(' ')||'none';
 if(s.decorationStyle)css.textDecorationStyle=s.decorationStyle;if(s.letterSpacing!==undefined)css.letterSpacing=s.letterSpacing+'px';if(s.lineSpacing!==undefined)css.lineHeight=s.lineSpacing/100;if(s.textCase)css.textTransform=s.textCase;if(s.foreground)css.color=s.foreground;if(s.script){css.verticalAlign=s.script==='normal'?'baseline':s.script;if(s.script!=='normal'&&s.textSize===undefined)css.fontSize='.75em';}
 return css;
}
type Style=TextFormat&{foreground?:string;tablet?:TextFormat&{foreground?:string};mobile?:TextFormat&{foreground?:string}};
const declarations=(style:Record<string,string|number>)=>Object.entries(style).map(([k,v])=>k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+':'+v+'!important').join(';');
export function typographyCss(cls:string,style?:Style,compound=false){
 if(!style)return '';const root='.'+cls+'.'+cls+'.'+cls+'.'+cls;
 const rule=(s:TextFormat&{foreground?:string})=>{
  // Existing foreground remains inherited on the wrapper unless an explicit
  // advanced typography setting is present on that breakpoint.
  const base={...s};delete base.foreground;
  const css=textCss(base);
  if((compound||Object.keys(css).length)&&s.foreground)css.color=s.foreground;
  const selectors=compound?['h1','h2','h3','p','blockquote','figcaption','summary','a','strong','.mwb-eyebrow','.eyebrow'].map(t=>root+'>'+t).join(','):root;
  let out=Object.keys(css).length?selectors+'{'+declarations(css)+'}':'';
  if(s.highlight)out+=root+' > .mwb-text-content,'+root+' > li > .mwb-text-content,'+root+' > :is(h1,h2,h3,p,blockquote,figcaption,summary,a,strong,.mwb-eyebrow,.eyebrow) > .mwb-text-content{background-color:'+s.highlight+'!important}';
  if(s.paragraphSpacing!==undefined)out+=(compound?root+' > p':root)+'{margin-block-end:'+s.paragraphSpacing+'px!important}';
  if(s.listIndent!==undefined)out+=root+'{padding-inline-start:'+s.listIndent+'px!important}';
  return out;
 };
 return rule(style)+(style.tablet?'@media(max-width:1023px){'+rule({...style,...style.tablet})+'}':'')+(style.mobile?'@media(max-width:767px){'+rule({...style,...style.tablet,...style.mobile})+'}':'');
}
