import type {Config} from '@puckeditor/core';
import type {TrialProps} from './trial.ts';
import type {Brand} from './branding.ts';
import {mix} from './branding.ts';
import type {PageMeta} from './pages.ts';
export function makeConfig(brand:Brand,pages:PageMeta[]=[]):Config<TrialProps>{
const colors={canvas:brand.palette.background,ink:brand.palette.foreground,accent:brand.palette.accent,line:mix(brand.palette.background,brand.palette.foreground,.18)};
const frame = {fontFamily:brand.font==='classic'?'Georgia, serif':'system-ui, sans-serif',color:colors.ink,background:colors.canvas};
return {
  categories:{
    layout:{title:'Layout',components:['Header','Hero','Menu','Footer']},
    content:{title:'Content',components:['Logo','NavItem','Dish','Paragraph']},
  },
  root:{render:({children})=><div style={{...frame,minHeight:'100vh'}}>{children}</div>},
  components:{
    Header:{
      label:'Header',
      fields:{logo:{type:'slot',allow:['Logo']},navigation:{type:'slot',allow:['NavItem']},
        compact:{type:'radio',label:'Stack on mobile',options:[{label:'Yes',value:'yes'},{label:'No',value:'no'}]}},
      defaultProps:{logo:[],navigation:[],compact:'yes'},
      render:({logo:Logo,navigation:Navigation,compact})=><header className={compact==='yes'?'mwb-stack':'mwb-row'} style={{padding:'18px clamp(16px,4vw,48px)',borderBottom:'1px solid '+colors.line,display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:16}}>
        <style>{'@media(max-width:480px){.mwb-stack{flex-direction:column!important;align-items:flex-start!important}}'}</style><Logo style={{minWidth:90}}/><Navigation style={{display:'flex',gap:12,flexWrap:'wrap'}}/>
      </header>,
    },
    Logo:{label:'Brand name',fields:{name:{type:'text'}},defaultProps:{name:'Copperleaf'},render:({name})=><div style={{display:'flex',alignItems:'center',gap:10,fontSize:23,fontWeight:800,color:colors.accent}}>{brand.logo&&<img src={brand.logo} alt={name+' logo'} style={{width:brand.logoSize,height:brand.logoSize,objectFit:'contain'}}/>}{name}</div>},
    NavItem:{label:'Navigation item',fields:{label:{type:'text'},target:{type:'select',label:'Link to',options:[{label:'No link',value:'none'},{label:'Page top',value:'home'},{label:'Menu section',value:'menu'},{label:'About section',value:'about'},...pages.map(p=>({label:p.title+' ('+p.path+')',value:'page:'+p.id}))]}},defaultProps:{label:'New link',target:'none'},render:({label})=><span style={{fontSize:14,fontWeight:600,padding:'8px 4px',display:'inline-block'}}>{label}</span>},
    Hero:{
      fields:{eyebrow:{type:'text'},title:{type:'textarea'},description:{type:'textarea'}},
      defaultProps:{eyebrow:'WELCOME',title:'Your headline',description:'Add a short description.'},
      render:({eyebrow,title,description})=><section style={{background:mix(colors.canvas,brand.palette.secondary,.12),padding:'clamp(28px,7vw,86px) clamp(18px,5vw,64px)'}}>
        <div style={{letterSpacing:'.12em',fontSize:10,fontWeight:700,color:colors.accent}}>{eyebrow}</div>
        <h1 style={{fontFamily:brand.font==='classic'?'Georgia, serif':'system-ui, sans-serif',fontWeight:500,letterSpacing:'-.06em',fontSize:'clamp(38px,6.5vw,74px)',lineHeight:1.04,margin:'20px 0',overflowWrap:'anywhere',maxWidth:'12ch'}}>{title}</h1>
        <p style={{fontSize:16,maxWidth:'34rem',lineHeight:1.6,margin:0}}>{description}</p>
      </section>,
    },
    Menu:{
      fields:{title:{type:'text'},items:{type:'slot',allow:['Dish']},columns:{type:'radio',options:[{label:'Single column',value:'1'},{label:'Responsive grid',value:'2'}]}},
      defaultProps:{title:'Menu',items:[],columns:'2'},
      render:({title,items:Items,columns})=><section style={{padding:'30px clamp(18px,5vw,64px)'}}>
        <h2 style={{fontSize:25,letterSpacing:'-.04em',margin:'0 0 20px'}}>{title}</h2>
        <Items style={{display:'grid',gridTemplateColumns:columns==='2'?'repeat(auto-fit,minmax(min(100%,210px),1fr))':'1fr',gap:14}}/>
      </section>,
    },
    Dish:{
      label:'Menu item',fields:{name:{type:'text'},description:{type:'textarea'},price:{type:'number',min:0,max:1000000}},
      defaultProps:{name:'New dish',description:'Add a description.',price:100},
      render:({name,description,price})=><article style={{border:'1px solid '+colors.line,borderRadius:14,padding:18,background:colors.canvas,minWidth:0,overflowWrap:'anywhere'}}>
        <h3 style={{margin:'0 0 6px',fontSize:18}}>{name}</h3><p style={{fontSize:13,margin:'0 0 14px',opacity:.85}}>{description}</p><strong style={{color:colors.accent}}>{new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(price)}</strong>
      </article>,
    },
    Footer:{fields:{text:{type:'textarea'}},defaultProps:{text:brand.name},render:({text})=><footer style={{padding:'24px clamp(18px,5vw,64px)',borderTop:'1px solid '+colors.line,overflowWrap:'anywhere'}}>{text}</footer>},
    Paragraph:{fields:{text:{type:'textarea'}},defaultProps:{text:'Add your text.'},render:({text})=><p style={{margin:20,lineHeight:1.7,overflowWrap:'anywhere'}}>{text}</p>},
  },
};
}
