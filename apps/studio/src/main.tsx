import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Puck } from '@puckeditor/core';
import type { Config } from '@puckeditor/core';
import '@puckeditor/core/no-external.css';
import './studio.css';
import { sample, validateTrial } from './trial.ts';
import type { TrialData, TrialProps } from './trial.ts';

const colors={canvas:'#fcf8f0',ink:'#28231f',accent:'#a9472c',line:'#e7ddd0'};
const frame = {fontFamily:'system-ui, sans-serif',color:colors.ink,background:colors.canvas};
const config:Config<TrialProps> = {
  categories:{
    layout:{title:'Layout',components:['Header','Hero','Menu']},
    content:{title:'Content',components:['Logo','NavItem','Dish','Paragraph']},
  },
  root:{render:({children})=><div style={{...frame,minHeight:'100vh'}}>{children}</div>},
  components:{
    Header:{
      label:'Header',
      fields:{logo:{type:'slot',allow:['Logo']},navigation:{type:'slot',allow:['NavItem']},
        compact:{type:'radio',label:'Stack on mobile',options:[{label:'Yes',value:'yes'},{label:'No',value:'no'}]}},
      defaultProps:{logo:[],navigation:[],compact:'yes'},
      render:({logo:Logo,navigation:Navigation,compact})=><header style={{padding:'18px clamp(16px,4vw,48px)',borderBottom:'1px solid '+colors.line,display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:compact==='yes'?'wrap':'nowrap',gap:16}}>
        <Logo style={{minWidth:90}}/><Navigation style={{display:'flex',gap:12,flexWrap:'wrap'}}/>
      </header>,
    },
    Logo:{label:'Brand name',fields:{name:{type:'text'}},defaultProps:{name:'Copperleaf'},render:({name})=><div style={{fontSize:23,fontWeight:800,letterSpacing:'-0.06em',color:colors.accent}}>{name}</div>},
    NavItem:{label:'Navigation item',fields:{label:{type:'text'}},defaultProps:{label:'New link'},render:({label})=><span style={{fontSize:14,fontWeight:600,padding:'8px 4px',display:'inline-block'}}>{label}</span>},
    Hero:{
      fields:{eyebrow:{type:'text'},title:{type:'textarea'},description:{type:'textarea'}},
      defaultProps:{eyebrow:'WELCOME',title:'Your headline',description:'Add a short description.'},
      render:({eyebrow,title,description})=><section style={{background:'#f2e6d7',padding:'clamp(28px,7vw,86px) clamp(18px,5vw,64px)'}}>
        <div style={{letterSpacing:'.12em',fontSize:10,fontWeight:700,color:colors.accent}}>{eyebrow}</div>
        <h1 style={{fontFamily:'Georgia,serif',fontWeight:500,letterSpacing:'-.06em',fontSize:'clamp(38px,6.5vw,74px)',lineHeight:1.04,margin:'20px 0',overflowWrap:'anywhere',maxWidth:'12ch'}}>{title}</h1>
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
      render:({name,description,price})=><article style={{border:'1px solid '+colors.line,borderRadius:14,padding:18,background:'#fffdf8',minWidth:0,overflowWrap:'anywhere'}}>
        <h3 style={{margin:'0 0 6px',fontSize:18}}>{name}</h3><p style={{fontSize:13,margin:'0 0 14px',opacity:.85}}>{description}</p><strong style={{color:colors.accent}}>{new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(price)}</strong>
      </article>,
    },
    Paragraph:{fields:{text:{type:'textarea'}},defaultProps:{text:'Add your text.'},render:({text})=><p style={{margin:20,lineHeight:1.7,overflowWrap:'anywhere'}}>{text}</p>},
  },
};
const storageKey='mwb-editor-lab-v1';
function load():{data:TrialData;status:string}{
  try{const raw=localStorage.getItem(storageKey);return raw?{data:validateTrial(JSON.parse(raw)),status:'Restored local draft'}:{data:sample,status:'Sample project'};}
  catch{return {data:sample,status:'Could not restore draft. Original storage left unchanged.'};}
}
function App(){
  const [initial]=useState(load);
  const [status,setStatus]=useState(initial.status);
  function save(data:TrialData){
    try{const valid=validateTrial(data);localStorage.setItem(storageKey,JSON.stringify(valid));setStatus('Draft saved locally');}
    catch(e){setStatus('Draft not saved: '+(e instanceof Error?e.message:'storage error'));}
  }
  return <div className="app-shell">
    <div className="topline"><div className="brand"><span className="mark" aria-hidden="true">M</span><div><strong>Master Website Builder</strong><span className="subtitle">Editor lab · Copperleaf Café</span></div></div><div role="status" className="status">{status}</div></div>
    <Puck config={config} data={initial.data} onChange={save} onPublish={save} headerTitle="Café prototype" headerPath="/" height="calc(100vh - 54px)" viewports={[{width:390,height:'auto',label:'Mobile'},{width:768,height:'auto',label:'Tablet'},{width:1440,height:'auto',label:'Desktop'}]}
      renderHeaderActions={({state})=><button className="save" onClick={()=>save(state.data as TrialData)}>Save trial draft</button>}/>
  </div>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
