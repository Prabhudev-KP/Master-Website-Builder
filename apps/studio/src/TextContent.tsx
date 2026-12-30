import {curveGeometry,rangeCss,textSegments,textLines,structuredText,paragraphCss,type StructuredNode,type StructuredList,type StructuredLine,type RichText,type ComponentStyle} from '../../../packages/design/index.ts';
import type {CSSProperties,ReactNode} from 'react';
export function TextContent({text,rich,start=0,end=text.length,force=true}:{text:string;rich?:RichText;start?:number;end?:number;force?:boolean}){
 if(!force&&rich?.source!==text)return <>{text.slice(start,end)}</>;
 return <span className="mwb-text-content">{textSegments(text,rich,start,end).map((r,i)=>r.style.link?<a key={i} href={r.style.link} onClick={e=>e.preventDefault()} style={rangeCss(r.style) as CSSProperties}>{r.text}</a>:Object.keys(r.style).length?<span key={i} style={rangeCss(r.style) as CSSProperties}>{r.text}</span>:r.text)}</span>;
}
export function TextObject({text,rich,design,cls,style,rules}:{text:string;rich?:RichText;design?:ComponentStyle;cls:string;style:CSSProperties;rules:ReactNode}){
 if(rich?.source===text&&rich.paragraphs?.length)return <div className={cls+' mwb-structured'} style={{...style,whiteSpace:'pre-wrap'}}>{rules}<StructuredContent text={text} rich={rich} role={design?.textRole??'paragraph'}/></div>;
 const force=!!(design?.textEffect?.mode==='background'||design?.highlight||design?.tablet?.highlight||design?.mobile?.highlight),role=design?.textRole??'paragraph',list=role==='bullet'||role==='number',Tag=list?(role==='bullet'?'ul':'ol'):role==='paragraph'?'p':role;
 const curve=curveGeometry(text,design?.textEffect,rich,role);
 if(curve){const id=cls.split(' ')[0]+'-curve-path';return <Tag className={cls} style={style}>{rules}<span className="mwb-curve-readable">{text}</span><svg className="mwb-curve-svg" viewBox="0 0 600 200" aria-hidden="true"><defs><path id={id} d={curve.path}/></defs><text fill="currentColor" fontSize={curve.fontSize}><textPath href={'#'+id} startOffset="50%" textAnchor="middle">{text}</textPath></text></svg></Tag>;}
 return <Tag className={cls} style={{...style,...(list?{paddingInlineStart:32}:{}),whiteSpace:'pre-wrap'}}>{rules}{list?textLines(text).map((l,i)=><li key={i}><TextContent text={text} rich={rich} force={force} {...l}/></li>):<TextContent text={text} rich={rich} force={force}/>}</Tag>;
}

function StructuredContent({text,rich,role}:{text:string;rich:RichText;role:import('../../../packages/design/index.ts').ParagraphFormat['role']}){
 const content=(l:StructuredLine)=><TextContent text={text} rich={rich} start={l.start} end={l.end}/>;
 const list=(n:StructuredList,index:number)=>{const Tag=n.role==='bullet'?'ul':'ol';return <Tag key={index}>{n.items.map((i,j)=><li key={j} style={paragraphCss(i.line.format) as CSSProperties}>{content(i.line)}{i.children.map(list)}</li>)}</Tag>;};
 return <>{structuredText(text,rich,role).map((n:StructuredNode,i)=>{if(n.kind==='list')return list(n,i);const Tag=n.format.role==='h1'||n.format.role==='h2'||n.format.role==='h3'?n.format.role:'p';return <Tag key={i} style={paragraphCss(n.format) as CSSProperties}>{content(n)}</Tag>;})}</>;
}
