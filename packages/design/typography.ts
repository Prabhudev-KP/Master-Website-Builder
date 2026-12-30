import {z} from 'zod';
import {fontIdPattern,isCustomFont} from './fonts.ts';
import {textEffectCss,type TextEffect} from './textEffects.ts';
export const fonts=['system-ui','Arial','Georgia','Verdana','Tahoma','Times New Roman','Courier New','Trebuchet MS','monospace','serif','sans-serif'] as const;
export const textRoles=['paragraph','h1','h2','h3','bullet','number'] as const;
const color=z.string().regex(/^#[a-f0-9]{6}$/i);
const yesNo=z.enum(['yes','no']);
export const textFields={
 fontFamily:z.union([z.enum(fonts),z.string().regex(fontIdPattern)]).optional(),textSize:z.number().int().min(8).max(160).optional(),
 fontWeight:z.number().int().min(100).max(900).optional(),fontStyle:z.enum(['normal','italic']).optional(),
 underline:yesNo.optional(),strike:yesNo.optional(),letterSpacing:z.number().int().min(-5).max(30).optional(),
 lineSpacing:z.number().int().min(80).max(300).optional(),paragraphSpacing:z.number().int().min(0).max(96).optional(),
 textCase:z.enum(['none','uppercase','lowercase','capitalize']).optional(),highlight:color.optional(),
 script:z.enum(['normal','sub','super']).optional(),listIndent:z.number().int().min(0).max(96).optional(),
 textRole:z.enum(textRoles).optional(),decorationStyle:z.enum(['solid','double','dotted','dashed','wavy']).optional()
};
export const TextFormatSchema=z.strictObject(textFields);
export type TextFormat=z.infer<typeof TextFormatSchema>;
// Links are data, not HTML. Only HTTPS URLs and local fragment anchors are accepted.
export const safeTextLink=z.string().max(500).refine(v=>{if(/^#[a-zA-Z_][a-zA-Z0-9_-]{0,119}$/.test(v))return true;try{const u=new URL(v);return v.startsWith('https://')&&u.protocol==='https:'&&!u.username&&!u.password&&!/[\u0000-\u0020\\]/.test(v);}catch{return false;}},'Use a local #anchor or HTTPS URL');
export const ParagraphFormatSchema=z.strictObject({line:z.number().int().min(0),role:z.enum(textRoles),depth:z.number().int().min(0).max(4).optional(),align:z.enum(['left','center','right','justify']).optional(),before:z.number().int().min(0).max(96).optional(),after:z.number().int().min(0).max(96).optional(),indent:z.number().int().min(0).max(96).optional(),tabSize:z.number().int().min(2).max(8).optional()});
export type ParagraphFormat=z.infer<typeof ParagraphFormatSchema>;
export const RangeStyleSchema=z.strictObject({bold:yesNo.optional(),italic:yesNo.optional(),underline:yesNo.optional(),strike:yesNo.optional(),color:color.optional(),highlight:color.optional(),script:z.enum(['normal','sub','super']).optional(),link:safeTextLink.nullable().optional()});
export type RangeStyle=z.infer<typeof RangeStyleSchema>;
export const RichTextSchema=z.strictObject({source:z.string().max(4000),runs:z.array(z.strictObject({start:z.number().int().min(0),end:z.number().int().min(1),style:RangeStyleSchema})).max(4000),paragraphs:z.array(ParagraphFormatSchema).max(4001).optional()}).superRefine((v,ctx)=>{
 let last=0;for(const r of v.runs){if(r.start<last||r.end<=r.start||r.end>v.source.length)ctx.addIssue({code:'custom',message:'Invalid or overlapping text range'});last=r.end;}
 let line=-1;for(const p of v.paragraphs??[]){if(p.line<=line||p.line>=v.source.split('\n').length)ctx.addIssue({code:'custom',message:'Invalid or duplicate paragraph index'});line=p.line;}
});
export type RichText=z.infer<typeof RichTextSchema>;
export function formatRange(text:string,rich:RichText|undefined,start:number,end:number,patch:RangeStyle|null):RichText|undefined{
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>text.length||start>=end)throw Error('Select a nonempty text range.');
 const boundaries=[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(s=>s.index).concat(text.length);start=boundaries.filter(n=>n<=start).at(-1)??0;end=boundaries.find(n=>n>=end)??text.length;
 const normalized=rich?.source===text?RichTextSchema.parse(rich):undefined;const safe=normalized?.runs??[],change=patch===null?null:RangeStyleSchema.parse(patch);
 const points=[...new Set([0,text.length,start,end,...safe.flatMap(r=>[r.start,r.end])])].sort((a,b)=>a-b),runs:RichText['runs']=[];
 for(let i=0;i<points.length-1;i++){const a=points[i]!,b=points[i+1]!,old=safe.find(r=>r.start<=a&&r.end>=b)?.style??{},style=a>=start&&b<=end?(change===null?{}:{...old,...change}):old;
  if(!Object.keys(style).length)continue;
  const prev=runs.at(-1);if(prev&&prev.end===a&&JSON.stringify(prev.style)===JSON.stringify(style))prev.end=b;else runs.push({start:a,end:b,style});
 }
 return runs.length||normalized?.paragraphs?.length?RichTextSchema.parse({source:text,runs,...(normalized?.paragraphs?{paragraphs:normalized.paragraphs}:{})}):undefined;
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
 if(s.fontFamily)css.fontFamily=isCustomFont(s.fontFamily)?'"'+s.fontFamily+'", sans-serif':s.fontFamily.includes(' ')?'"'+s.fontFamily+'"':s.fontFamily;if(s.textSize!==undefined)css.fontSize=s.textSize+'px';if(s.fontWeight!==undefined)css.fontWeight=s.fontWeight;if(s.fontStyle)css.fontStyle=s.fontStyle;
 if(s.underline||s.strike)css.textDecorationLine=[s.underline==='yes'?'underline':'',s.strike==='yes'?'line-through':''].filter(Boolean).join(' ')||'none';
 if(s.decorationStyle)css.textDecorationStyle=s.decorationStyle;if(s.letterSpacing!==undefined)css.letterSpacing=s.letterSpacing+'px';if(s.lineSpacing!==undefined)css.lineHeight=s.lineSpacing/100;if(s.textCase)css.textTransform=s.textCase;if(s.foreground)css.color=s.foreground;if(s.script){css.verticalAlign=s.script==='normal'?'baseline':s.script;if(s.script!=='normal'&&s.textSize===undefined)css.fontSize='.75em';}
 return css;
}
type Style=TextFormat&{textEffect?:TextEffect;foreground?:string;tablet?:TextFormat&{foreground?:string};mobile?:TextFormat&{foreground?:string}};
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
  if(s.highlight)out+=root+'.mwb-structured .mwb-text-content,'+root+' > .mwb-text-content,'+root+' > li > .mwb-text-content,'+root+' > :is(h1,h2,h3,p,blockquote,figcaption,summary,a,strong,.mwb-eyebrow,.eyebrow) > .mwb-text-content{background-color:'+s.highlight+'!important}';
  if(s.paragraphSpacing!==undefined)out+=(compound?root+' > p':root)+'{margin-block-end:'+s.paragraphSpacing+'px!important}';
  if(s.listIndent!==undefined)out+=root+'{padding-inline-start:'+s.listIndent+'px!important}';
  return out;
 };
 return rule(style)+(style.textEffect?textEffectCss(root,style.textEffect,compound):'')+(style.tablet?'@media(max-width:1023px){'+rule({...style,...style.tablet})+'}':'')+(style.mobile?'@media(max-width:767px){'+rule({...style,...style.tablet,...style.mobile})+'}':'');
}

export function setParagraphFormat(text:string,rich:RichText|undefined,line:number,patch:Partial<Omit<ParagraphFormat,'line'>>|null,role:ParagraphFormat['role']='paragraph'):RichText|undefined{
 const current=rich?.source===text?RichTextSchema.parse(rich):{source:text,runs:[]};
 if(!Number.isInteger(line)||line<0||line>=textLines(text).length)throw Error('Choose a paragraph.');
 const old=current.paragraphs?.find(p=>p.line===line),paragraphs=(current.paragraphs??[]).filter(p=>p.line!==line);
 if(patch!==null)paragraphs.push(ParagraphFormatSchema.parse({line,role,...old,...patch}));
 paragraphs.sort((a,b)=>a.line-b.line);
 return current.runs.length||paragraphs.length?RichTextSchema.parse({source:text,runs:current.runs,...(paragraphs.length?{paragraphs}:{})}):undefined;
}
export function editRichText(previous:string,next:string,rich?:RichText):RichText|undefined{
 if(!rich||rich.source!==previous)return undefined;if(previous===next)return rich;
 let a=0;while(a<previous.length&&a<next.length&&previous[a]===next[a])a++;
 let suffix=0;while(suffix<previous.length-a&&suffix<next.length-a&&previous[previous.length-1-suffix]===next[next.length-1-suffix])suffix++;
 // Prefix/suffix offsets are adjusted to Unicode grapheme boundaries.
 const bounds=(t:string)=>new Set([...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(t)].map(x=>x.index).concat(t.length));
 const p=bounds(previous),n=bounds(next);while(a>0&&(!p.has(a)||!n.has(a)))a--;while(suffix>0&&(!p.has(previous.length-suffix)||!n.has(next.length-suffix)))suffix--;
 const oldEnd=previous.length-suffix,newEnd=next.length-suffix,delta=newEnd-oldEnd,runs:RichText['runs']=[];
 for(const r of rich.runs){if(r.start<a)runs.push({...r,end:Math.min(r.end,a)});if(r.end>oldEnd)runs.push({...r,start:Math.max(r.start,oldEnd)+delta,end:r.end+delta});}
 // Inserted text inherits a range only when the edit is inside that same range.
 const enclosing=rich.runs.find(r=>r.start<=a&&r.end>=oldEnd&&r.start<a&&r.end>oldEnd);
 if(enclosing&&newEnd>a)runs.push({start:a,end:newEnd,style:enclosing.style});runs.sort((x,y)=>x.start-y.start);
 const merged:RichText['runs']=[];for(const r of runs){if(r.start>=r.end)continue;const last=merged.at(-1);if(last&&last.end===r.start&&JSON.stringify(last.style)===JSON.stringify(r.style))last.end=r.end;else merged.push(r);}
 const count=(t:string)=>t.split('\n').length-1,first=count(previous.slice(0,a)),last=count(previous.slice(0,oldEnd)),lineDelta=count(next)-count(previous);
 const paragraphs=(rich.paragraphs??[]).flatMap(f=>f.line<first?[f]:f.line>last?[{...f,line:f.line+lineDelta}]:f.line===first?[f]:[]);
 return merged.length||paragraphs.length?RichTextSchema.parse({source:next,runs:merged,...(paragraphs.length?{paragraphs}:{})}):undefined;
}
export function replaceTextMatches(text:string,rich:RichText|undefined,find:string,replacement:string,all:boolean,start=0){
 if(!find)throw Error('Enter text to find.');let i=text.indexOf(find,start),count=0,next=text,format=rich;
 while(i>=0){const updated=next.slice(0,i)+replacement+next.slice(i+find.length);if(updated.length>4000)throw Error('Text cannot exceed 4000 characters.');format=editRichText(next,updated,format);next=updated;count++;if(!all)break;i=next.indexOf(find,i+replacement.length);}
 return {text:next,rich:format,count};
}
export type StructuredLine={kind:'line';start:number;end:number;format:ParagraphFormat};
export type StructuredList={kind:'list';role:'bullet'|'number';items:{line:StructuredLine;children:StructuredList[]}[]};
export type StructuredNode=StructuredLine|StructuredList;
export function structuredText(text:string,rich:RichText,defaultRole:ParagraphFormat['role']='paragraph'):StructuredNode[]{
 const out:StructuredNode[]=[],stack:StructuredList[]=[];
 for(const [line,limits] of textLines(text).entries()){
  const format=rich.paragraphs?.find(p=>p.line===line)??{line,role:defaultRole};const node:StructuredLine={kind:'line',...limits,format};
  if(format.role!=='bullet'&&format.role!=='number'){out.push(node);stack.length=0;continue;}
  const depth=Math.min(format.depth??0,stack.length,4);stack.length=Math.min(stack.length,depth+1);
  let list=stack[depth];if(!list||list.role!==format.role){list={kind:'list',role:format.role,items:[]};if(depth===0)out.push(list);else stack[depth-1]!.items.at(-1)!.children.push(list);stack[depth]=list;}
  list.items.push({line:node,children:[]});
 }
 return out;
}
export function paragraphCss(f:ParagraphFormat):Record<string,string|number>{
 return {...(f.align?{textAlign:f.align}:{}),...(f.before!==undefined?{marginBlockStart:f.before+'px'}:{}),...(f.after!==undefined?{marginBlockEnd:f.after+'px'}:{}),...(f.indent!==undefined?{paddingInlineStart:f.indent+'px'}:{}),...(f.tabSize!==undefined?{tabSize:f.tabSize}:{})};
}
