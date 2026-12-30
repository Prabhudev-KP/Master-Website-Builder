import {makeShape,shapeCss,shapeSvg,visualStyle,headingStyle,resolvePalette,layoutCss,lightingCss,motionCss,nodeClass,responsiveCss,typographyCss,boxCss,groupCss,defaultGroup,groupModes,type GroupLayout,type VisualKind,type ComponentStyle,type Breakpoint} from '../../../packages/design/index.ts';
import {defaultImage,ratios,hasImageEdit,imageEditCss,photoCss,photoSpec,type MediaAsset} from '../../../packages/media/index.ts';
import {PhotoFilterDefs} from './PhotoFilterDefs.tsx';
import {TextContent,TextObject} from './TextContent.tsx';
import {ComponentDesign} from './DesignPicker.tsx';
import type {Config} from '@puckeditor/core';
import type {TrialProps} from './trial.ts';
import type {Brand} from './branding.ts';
import {mix} from './branding.ts';
import type {PageMeta} from './pages.ts';
export function makeConfig(brand:Brand,pages:PageMeta[]=[],media:MediaAsset[]=[],layerRules='',placementPreview?:Breakpoint):Config<TrialProps>{
const palette=resolvePalette(brand.palette,brand.lighting);
const colors={canvas:palette.background,ink:palette.foreground,accent:palette.accent,line:mix(palette.background,palette.foreground,.18)};
const rules=(id:string,design?:ComponentStyle,image=false,compound=false,shape=false)=>design?<style>{responsiveCss(nodeClass(id),design)+boxCss(nodeClass(id),design,placementPreview,false,image,shape)+typographyCss(nodeClass(id),design,compound)}</style>:null;
const frame = {fontFamily:brand.font==='classic'?'Georgia, serif':'system-ui, sans-serif',color:colors.ink,background:colors.canvas};
const style=(kind:VisualKind,design?:ComponentStyle)=>visualStyle(kind,brand.design,design);
const groupField={type:'custom' as const,label:'Container layout',render:({value,onChange}:{value?:GroupLayout;onChange:(v:GroupLayout)=>void})=>{const g=value??defaultGroup;return <div className="group-inspector"><label>Layout mode<select aria-label="Container layout mode" value={g.mode} onChange={e=>onChange({...g,mode:e.target.value as GroupLayout['mode']})}>{groupModes.map(mode=><option key={mode} value={mode}>{mode==='sidebar'?'Sidebar / dashboard':mode==='flex'?'Flex wrap':mode==='grid'?'Grid':mode==='canvas'?'Composition canvas':'Stack'}</option>)}</select></label>{g.mode==='grid'&&<label>Columns<select aria-label="Container columns" value={g.columns} onChange={e=>onChange({...g,columns:Number(e.target.value)})}>{[2,3,4].map(n=><option key={n} value={n}>{n}</option>)}</select></label>}<label>Gap (px)<input aria-label="Container gap" type="number" min={0} max={48} value={g.gap} onChange={e=>onChange({...g,gap:Math.max(0,Math.min(48,Number(e.target.value)||0))})}/></label><label>Item alignment<select aria-label="Container alignment" value={g.align} onChange={e=>onChange({...g,align:e.target.value as GroupLayout['align']})}>{['stretch','start','center'].map(v=><option key={v} value={v}>{v}</option>)}</select></label></div>;}};
const designField={type:'custom' as const,label:'Component styling',render:({value,onChange}:{value?:ComponentStyle;onChange:(v:ComponentStyle)=>void})=><ComponentDesign value={value} onChange={onChange} base={{background:colors.canvas,foreground:colors.ink}}/>};
return {
  categories:{
    layout:{title:'Layout',components:['Group','Header','Hero','Menu','Footer']},
    content:{title:'Content',components:['Logo','NavItem','Dish','Paragraph','Feature','Testimonial','FAQ','CTA','Image']},
    shapes:{title:'Shapes & lines',components:['Shape']},
  },
  root:{render:({children})=><div className="mwb-site" style={{...frame,minHeight:'100vh'}}><style>{layoutCss(brand.layout)+lightingCss(brand.lighting)+motionCss(brand.motion)+layerRules}</style>{children}</div>},
  components:{
    Group:{label:'Layout container',fields:{layout:groupField,design:designField,children:{type:'slot',allow:['Group','Hero','Menu','Paragraph','Feature','Testimonial','FAQ','CTA','Image','Shape']}},defaultProps:{layout:defaultGroup,children:[]},render:({id,layout,children:Children,design})=>{const cls=nodeClass(id);return <section className={'mwb-group '+cls} style={{minWidth:0,border:'1px dashed '+colors.line,padding:12,...style('paragraph',design)}}>{rules(id,design)}<style>{groupCss(cls+'-group',layout)}</style><Children className={cls+'-group'} /></section>;}},
    Header:{
      label:'Header',
      fields:{design:designField,logo:{type:'slot',allow:['Logo']},navigation:{type:'slot',allow:['NavItem']},
        compact:{type:'radio',label:'Stack on mobile',options:[{label:'Yes',value:'yes'},{label:'No',value:'no'}]}},
      defaultProps:{logo:[],navigation:[],compact:'yes'},
      render:({id,logo:Logo,navigation:Navigation,compact,design})=><header className={'mwb-header '+nodeClass(id)+' '+(compact==='yes'?'mwb-stack':'mwb-row')} style={{padding:'18px clamp(16px,4vw,48px)',borderBottom:'1px solid '+colors.line,display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:16,...style('header',design)}}>
        {rules(id,design)}<style>{'@media(max-width:480px){.mwb-stack{flex-direction:column!important;align-items:flex-start!important}}'}</style><Logo className={nodeClass(id)+'-logo-slot'} style={{minWidth:90}}/><Navigation className={nodeClass(id)+'-navigation-slot'} style={{display:'flex',gap:12,flexWrap:'wrap'}}/>
      </header>,
    },
    Logo:{label:'Brand name',fields:{design:designField,name:{type:'text'}},defaultProps:{name:'Copperleaf'},render:({id,name,design})=><div className={nodeClass(id)} style={{display:'flex',alignItems:'center',gap:10,fontSize:23,fontWeight:800,color:colors.accent,...style('logo',design)}}>{rules(id,design)}{brand.logo&&<img src={brand.logo} alt={name+' logo'} style={{width:brand.logoSize,height:brand.logoSize,objectFit:'contain'}}/>}<TextContent text={name}/></div>},
    NavItem:{label:'Navigation item',fields:{design:designField,label:{type:'text'},target:{type:'select',label:'Link to',options:[{label:'No link',value:'none'},{label:'Page top',value:'home'},{label:'Menu section',value:'menu'},{label:'About section',value:'about'},...pages.map(p=>({label:p.title+' ('+p.path+')',value:'page:'+p.id}))]}},defaultProps:{label:'New link',target:'none'},render:({id,label,design})=><span className={nodeClass(id)} style={{fontSize:14,fontWeight:600,padding:'8px 4px',display:'inline-block',...style('navItem',design)}}>{rules(id,design)}<TextContent text={label}/></span>},
    Hero:{
      fields:{design:designField,eyebrow:{type:'text'},title:{type:'textarea'},description:{type:'textarea'}},
      defaultProps:{eyebrow:'WELCOME',title:'Your headline',description:'Add a short description.'},
      render:({id,eyebrow,title,description,design})=><section className={'mwb-hero '+nodeClass(id)} style={{background:mix(colors.canvas,palette.secondary,.12),padding:'clamp(28px,7vw,86px) clamp(18px,5vw,64px)',...style('hero',design)}}>{rules(id,design,false,true)}
        <div className="mwb-eyebrow" style={{letterSpacing:'.12em',fontSize:10,fontWeight:700,color:colors.accent}}><TextContent text={eyebrow}/></div>
        <h1 style={{fontFamily:brand.font==='classic'?'Georgia, serif':'system-ui, sans-serif',fontWeight:500,letterSpacing:'-.06em',...headingStyle(brand.design),fontSize:'clamp(38px,6.5vw,74px)',lineHeight:1.04,margin:'20px 0',overflowWrap:'anywhere',maxWidth:'12ch'}}><TextContent text={title}/></h1>
        <p style={{fontSize:16,maxWidth:'34rem',lineHeight:1.6,margin:0}}><TextContent text={description}/></p>
      </section>,
    },
    Menu:{
      fields:{design:designField,title:{type:'text'},items:{type:'slot',allow:['Dish']},columns:{type:'radio',options:[{label:'Single column',value:'1'},{label:'Responsive grid',value:'2'}]}},
      defaultProps:{title:'Menu',items:[],columns:'2'},
      render:({id,title,items:Items,columns,design})=><section className={nodeClass(id)} style={{padding:'30px clamp(18px,5vw,64px)',...style('menuList',design)}}>{rules(id,design,false,true)}
        <h2 style={{fontSize:25,letterSpacing:'-.04em',margin:'0 0 20px'}}><TextContent text={title}/></h2>
        <Items className={'mwb-menu-items '+nodeClass(id)+'-items-slot'} style={{display:'grid',gridTemplateColumns:columns==='2'?'repeat(auto-fit,minmax(min(100%,210px),1fr))':'1fr',gap:14}}/>
      </section>,
    },
    Dish:{
      label:'Menu item',fields:{design:designField,name:{type:'text'},description:{type:'textarea'},price:{type:'number',min:0,max:1000000}},
      defaultProps:{name:'New dish',description:'Add a description.',price:100},
      render:({id,name,description,price,design})=><article className={'mwb-dish '+nodeClass(id)} style={{border:'1px solid '+colors.line,borderRadius:14,padding:18,background:colors.canvas,minWidth:0,overflowWrap:'anywhere',...style('dish',design)}}>{rules(id,design,false,true)}
        <h3 style={{margin:'0 0 6px',fontSize:18}}><TextContent text={name}/></h3><p style={{fontSize:13,margin:'0 0 14px',opacity:.85}}><TextContent text={description}/></p><strong style={{color:colors.accent}}>{new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(price)}</strong>
      </article>,
    },
    Footer:{fields:{design:designField,text:{type:'textarea'}},defaultProps:{text:brand.name},render:({id,text,design,rich})=><footer className={''+nodeClass(id)} style={{padding:'24px clamp(18px,5vw,64px)',borderTop:'1px solid '+colors.line,overflowWrap:'anywhere',...style('footer',design)}}>{rules(id,design)}<TextContent text={text} rich={rich}/></footer>},
    Paragraph:{fields:{design:designField,text:{type:'textarea'}},defaultProps:{text:'Add your text.'},render:({id,text,design,rich})=><TextObject cls={nodeClass(id)} text={text} rich={rich} design={design} style={{margin:20,lineHeight:1.7,overflowWrap:'anywhere',...style('paragraph',design)}} rules={rules(id,design)}/>},
    Feature:{fields:{design:designField,title:{type:'text'},description:{type:'textarea'}},defaultProps:{title:'Feature',description:'Describe your advantage.'},render:({id,title,description,design})=><article className={'mwb-extra '+nodeClass(id)} style={{margin:16,padding:24,border:'1px solid '+colors.line,borderRadius:14,...style('feature',design)}}>{rules(id,design,false,true)}<h2><TextContent text={title}/></h2><p><TextContent text={description}/></p></article>},
    Testimonial:{fields:{design:designField,quote:{type:'textarea'},author:{type:'text'}},defaultProps:{quote:'Add a real customer quote.',author:'Customer name'},render:({id,quote,author,design})=><figure className={'mwb-extra '+nodeClass(id)} style={{margin:16,padding:24,border:'1px solid '+colors.line,borderRadius:14,...style('testimonial',design)}}>{rules(id,design,false,true)}<blockquote><TextContent text={quote}/></blockquote><figcaption><TextContent text={author}/></figcaption></figure>},
    FAQ:{fields:{design:designField,question:{type:'text'},answer:{type:'textarea'}},defaultProps:{question:'Frequently asked question',answer:'Add the answer here.'},render:({id,question,answer,design})=><details className={'mwb-extra '+nodeClass(id)} style={{margin:16,padding:24,border:'1px solid '+colors.line,borderRadius:14,...style('faq',design)}}>{rules(id,design,false,true)}<summary><TextContent text={question}/></summary><p><TextContent text={answer}/></p></details>},
    Shape:{label:'Shape / line',fields:{design:designField,shape:{type:'custom',label:'Shape settings',render:()=> <small>Use Shape &amp; line properties above.</small>}},defaultProps:{shape:makeShape(),design:{box:{width:'240px',height:'144px'}}},render:({id,shape,design})=>{const cls=nodeClass(id);return <div className={'mwb-shape '+cls} style={style('shape',design)}>{rules(id,design,false,false,true)}<style>{shapeCss(cls,shape)}</style><div className="mwb-shape-art" dangerouslySetInnerHTML={{__html:shapeSvg(shape,cls+'-vector')}}/></div>;}},
    Image:{label:'Image',fields:{design:designField,assetId:{type:'select',label:'Media asset',options:[{label:'Select an image',value:''},...media.map(a=>({label:a.name,value:a.id}))]},alt:{type:'text',label:'Alternative text'},decorative:{type:'radio',label:'Decorative image',options:[{label:'Informative',value:false},{label:'Decorative',value:true}]},fit:{type:'select',options:[{label:'Contain',value:'contain'},{label:'Cover',value:'cover'}]},ratio:{type:'select',label:'Aspect ratio',options:[{label:'Original',value:'auto'},{label:'16:9',value:'16x9'},{label:'4:3',value:'4x3'},{label:'Square',value:'1x1'}]},caption:{type:'text'}},defaultProps:{...defaultImage},render:({id,assetId,alt,decorative,fit,ratio,caption,imageEdit,design})=>{const asset=media.find(a=>a.id===assetId),photo=imageEdit?.photo,filterId=nodeClass(id)+'-photo-filter';return <figure className={'mwb-image '+nodeClass(id)} style={{margin:16,overflow:'hidden',...style('image',design)}}>{rules(id,design,true)}{photo&&<><style>{photoCss(nodeClass(id),photo,filterId)}</style><PhotoFilterDefs id={filterId} spec={photoSpec(photo)}/></>}{asset&&imageEdit&&hasImageEdit(imageEdit)?<><style>{imageEditCss(nodeClass(id),imageEdit,asset,fit,ratio)}</style><div className="mwb-crop-frame"><div className="mwb-crop-content"><img src={asset.data} alt={decorative?'':alt} width={asset.width} height={asset.height}/></div></div></>:asset?<img src={asset.data} alt={decorative?'':alt} width={asset.width} height={asset.height} style={{display:'block',width:'100%',height:'auto',maxWidth:'100%',objectFit:fit,aspectRatio:ratios[ratio],borderRadius:'inherit'}}/>:<div style={{border:'1px dashed '+colors.line,padding:30,textAlign:'center'}}>Choose an image in Media asset, or open Media library to upload.</div>}{caption&&<figcaption style={{fontSize:'.875rem',marginTop:8,overflowWrap:'anywhere'}}>{caption}</figcaption>}</figure>;}},
    CTA:{fields:{design:designField,title:{type:'text'},description:{type:'textarea'},label:{type:'text'},target:{type:'select',label:'Destination',options:[{label:'Page top',value:'home'},{label:'No link',value:'none'},...pages.map(p=>({label:p.title,value:'page:'+p.id}))]}},defaultProps:{title:'Ready to learn more?',description:'Add a call to action.',label:'Back to top',target:'home'},render:({id,title,description,label,design})=><section className={'mwb-extra '+nodeClass(id)} style={{margin:16,padding:24,border:'1px solid '+colors.line,borderRadius:14,...style('cta',design)}}>{rules(id,design,false,true)}<h2><TextContent text={title}/></h2><p><TextContent text={description}/></p><a href="#top" onClick={e=>e.preventDefault()} style={{color:colors.accent}}><TextContent text={label}/></a></section>},
  },
};
}
