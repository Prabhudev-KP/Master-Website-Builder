import {rangeCss,textSegments,textLines,type RichText,type ComponentStyle} from '../../../packages/design/index.ts';
import type {CSSProperties,ReactNode} from 'react';
export function TextContent({text,rich,start=0,end=text.length,force=true}:{text:string;rich?:RichText;start?:number;end?:number;force?:boolean}){
 if(!force&&rich?.source!==text)return <>{text.slice(start,end)}</>;
 return <span className="mwb-text-content">{textSegments(text,rich,start,end).map((r,i)=>Object.keys(r.style).length?<span key={i} style={rangeCss(r.style) as CSSProperties}>{r.text}</span>:r.text)}</span>;
}
export function TextObject({text,rich,design,cls,style,rules}:{text:string;rich?:RichText;design?:ComponentStyle;cls:string;style:CSSProperties;rules:ReactNode}){
 const force=!!(design?.highlight||design?.tablet?.highlight||design?.mobile?.highlight),role=design?.textRole??'paragraph',list=role==='bullet'||role==='number',Tag=list?(role==='bullet'?'ul':'ol'):role==='paragraph'?'p':role;
 return <Tag className={cls} style={{...style,...(list?{paddingInlineStart:32}:{}),whiteSpace:'pre-wrap'}}>{rules}{list?textLines(text).map((l,i)=><li key={i}><TextContent text={text} rich={rich} force={force} {...l}/></li>):<TextContent text={text} rich={rich} force={force}/>}</Tag>;
}
