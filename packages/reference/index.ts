// Reference intake is deliberately a lexical, data-only inspection.
// It never creates a DOM, evaluates source, follows URLs or resolves dependencies.
export const referenceLimit=2_500_000;
const observationLimit=100, tagLimit=40_000;
export type ReferenceKind='html'|'prose';
export type Observation={pattern:string; evidence:string; line:number; confidence:'observed'|'inferred'; proposal:string};
export type ReferenceReport={schemaVersion:1;source:{kind:ReferenceKind;name:string;bytes:number;lines:number;intake:'paste'|'file'|'url'};observations:Observation[];limitations:string[];ignored:{activeContainers:number;eventAttributes:number;resourceAttributes:number};};
const patterns:Record<string,string>={header:'Header / navigation',nav:'Navigation',main:'Main content',section:'Content section',article:'Article or card',aside:'Sidebar',footer:'Footer',form:'Form',button:'Button',img:'Image placeholder',video:'Video placeholder',table:'Table',ul:'List',ol:'List',h1:'Heading',h2:'Heading',h3:'Heading',h4:'Heading',h5:'Heading',h6:'Heading'};
const hints:[RegExp,string,string][]=[
 [/\b(hero|banner|masthead)\b/i,'Hero','Original hero block'],
 [/\b(nav(?:igation|bar)?|header|menu bar)\b/i,'Navigation','Header / navigation'],
 [/\b(services?|features?|benefits?)\b/i,'Features / services','Editable feature cards'],
 [/\b(testimonials?|reviews?)\b/i,'Testimonials','Original testimonial section'],
 [/\b(pricing|plans?|packages?)\b/i,'Pricing','Editable pricing section'],
 [/\b(gallery|portfolio|images?)\b/i,'Gallery','Placeholder media grid'],
 [/\b(contact|enquir(?:y|ies)|sign.?up|booking)\b/i,'Contact / action','Reviewed contact or call-to-action section'],
 [/\b(faq|frequently asked questions)\b/i,'FAQ','Original FAQ section'],
 [/\b(footer)\b/i,'Footer','Original footer block'],
 [/\b(cards?|grid)\b/i,'Repeated cards','Editable card grid'],
 [/\b(about|story)\b/i,'About','Editable text section']
];
const skip=new Set(['script','style','iframe','object','embed','template','noscript','svg','math','textarea','xmp','plaintext','title']);
const voidTags=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
function compact(s:string){return s.replace(/\s+/g,' ').trim().slice(0,180);}
function infer(s:string){return hints.find(([test])=>test.test(s.replace(/[-_]/g,' ')));}
function textEvidence(s:string){return compact(s.replace(/&(?:amp|lt|gt|quot|apos|nbsp|#\d+|#x[0-9a-f]+);/gi,entity=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}[entity.slice(1,-1).toLowerCase()]??' ')));}
function attrs(raw:string){
 const result=new Map<string,string>();
 // Match attribute values as literal text only, never construct live attributes.
 const re=/([^\s="'<>/`]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>\x60]+)))?/g;
 for(const m of raw.matchAll(re)){const key=m[1]!.toLowerCase();if(!result.has(key))result.set(key,m[2]??m[3]??m[4]??'');}
 return result;
}
export function analyzeReference(kind:ReferenceKind,source:string,name='Pasted reference',intake:'paste'|'file'='paste'):ReferenceReport{
 if(kind!=='html'&&kind!=='prose')throw Error('Unsupported reference type');
 if(intake!=='paste'&&intake!=='file')throw Error('Unsupported intake');
 const bytes=new TextEncoder().encode(source).length;
 if(!source.trim())throw Error('Add an HTML or text reference first.');
 if(bytes>referenceLimit)throw Error('Reference exceeds the 2.5 MB local limit.');
 if(source.includes('\0'))throw Error('Reference must be plain UTF-8 text, not binary data.');
 const input=source.replace(/\r\n?/g,'\n');
 const report:ReferenceReport={schemaVersion:1,source:{kind,name:compact(name)||'Reference',bytes,lines:input.split('\n').length,intake},observations:[],limitations:[],ignored:{activeContainers:0,eventAttributes:0,resourceAttributes:0}};
 let limited=false;
 const add=(line:number,pattern:string,evidence:string,confidence:Observation['confidence'],proposal:string)=>{
  if(report.observations.length>=observationLimit){limited=true;return;}
  report.observations.push({line,pattern,evidence:compact(evidence),confidence,proposal});
 };
 if(kind==='prose'){
  for(const [i,raw] of input.split('\n').entries()){
   const line=raw.trim();if(!line)continue;
   const heading=line.replace(/^#{1,6}\s+|^[-*+]\s+|^\d+[.)]\s+/,'');
   const h=infer(heading);
   if(h)add(i+1,h[1],heading,'inferred',h[2]);
   else if(/^#{1,6}\s|^[-*+]\s|^\d+[.)]\s|:$/.test(line))add(i+1,'Suggested section',heading,'inferred','Editable text / content block');
   else if(report.observations.length===0)add(i+1,'Reference brief',heading,'inferred','Review brief and plan original content');
  }
  report.limitations.push('All prose observations are proposals, not evidence of an existing interface. Layout, style, interaction and responsive behaviour are unverified.');
 }else{
  let i=0,line=1,tags=0,rawTag='',heading:{tag:string;line:number;text:string}|undefined;
  const counts=new Map<string,{count:number;first:number}>();
  const advance=(end:number)=>{for(let j=i;j<end;j++)if(input.charCodeAt(j)===10)line++;i=end;};
  const finishHeading=()=>{if(heading){add(heading.line,'Heading',heading.text?'<'+heading.tag+'> '+textEvidence(heading.text):'<'+heading.tag+'>','observed','Editable heading');heading=undefined;}};
  while(i<input.length){
   if(rawTag){
    if(rawTag==='plaintext'){advance(input.length);break;}
    const close=new RegExp('</'+rawTag+'(?=[\\s/>])','gi');close.lastIndex=i;
    const found=close.exec(input);if(!found){report.limitations.push('Unclosed excluded container; remaining source not inspected.');break;}
    advance(found.index);rawTag='';
   }
   if(input[i]!=='<'){
    const next=input.indexOf('<',i);const end=next<0?input.length:next;
    if(heading&&heading.text.length<500)heading.text+=input.slice(i,Math.min(end,i+500));
    advance(end);continue;
   }
   if(input.startsWith('<!--',i)){
    const end=input.indexOf('-->',i+4);if(end<0){report.limitations.push('Unclosed HTML comment; remaining source not inspected.');break;}advance(end+3);continue;
   }
   if(!/^<\/?[A-Za-z]|^<!|^<\?/.test(input.slice(i,i+4))){if(heading&&heading.text.length<500)heading.text+='<';advance(i+1);continue;}
   // Find a tag boundary while respecting quoted attribute values.
   let end=i+1,quote='';
   for(;end<input.length;end++){const c=input[end]!;if(quote){if(c===quote)quote='';}else if(c==='"'||c==="'")quote=c;else if(c==='>')break;}
   if(end===input.length){report.limitations.push('Incomplete tag; remaining source not inspected.');break;}
   const startLine=line,body=input.slice(i+1,end);advance(end+1);
   const match=/^(\/?)([a-z][a-z0-9:-]*)([\s\S]*)$/i.exec(body);if(!match)continue;
   if(++tags>tagLimit){report.limitations.push('Tag limit reached; report is partial.');break;}
   const tag=match[2]!.toLowerCase(),closing=!!match[1];
   if(closing){if(heading?.tag===tag)finishHeading();continue;}
   const attributes=attrs(match[3]!);
   for(const key of attributes.keys()){if(key.startsWith('on'))report.ignored.eventAttributes++;if(['src','href','srcset','action','formaction','poster','data','background','srcdoc','style'].includes(key))report.ignored.resourceAttributes++;}
   if(skip.has(tag)){report.ignored.activeContainers++;if(!voidTags.has(tag))rawTag=tag;continue;}
   const explicit=patterns[tag];
   const hint=infer((attributes.get('class')??'')+' '+(attributes.get('id')??'')+' '+(attributes.get('role')??''));
   const hidden=attributes.has('hidden')||attributes.get('aria-hidden')==='true';
   if(/^h[1-6]$/.test(tag)){finishHeading();heading={tag,line:startLine,text:''};}
   else if(explicit)add(startLine,explicit,'<'+tag+'>'+(hidden?' (hidden marker present)':''),'observed',tag==='img'?'Use owned image or placeholder':tag==='form'?'Form layout only; behaviour unverified':'Original '+explicit.toLowerCase()+' block');
   if(hint&&!hidden)add(startLine,hint[1],'<'+tag+'> with matching class, ID or role hint','inferred',hint[2]);
   if(tag==='article'||tag==='li'||hint?.[1]==='Repeated cards'){
    const pattern=tag==='li'?'List items':tag==='article'?'Articles':'Card/grid hints';const current=counts.get(pattern);
    if(current)current.count++;else counts.set(pattern,{count:1,first:startLine});
   }
  }
  finishHeading();
  for(const [pattern,count] of counts)if(count.count>1)add(count.first,'Repeated '+pattern,count.count+' matching structural markers','observed','Review an editable repeated-block pattern');
  report.limitations.push('Observed means a literal source marker, not verified on-screen visibility. Inferred class/ID hints are suggestions. CSS, scripts, remote assets, forms, animations, framework logic and hidden or responsive states were not executed or inspected visually.');
 }
 if(limited)report.limitations.push('Observation limit reached; report is partial.');
 if(!report.observations.length)report.limitations.push('No supported structure detected. Add headings, semantic HTML or a more specific brief.');
 return report;
}
