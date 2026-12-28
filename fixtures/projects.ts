import { parseProject } from '../packages/schema/index.ts';
import type { Project } from '../packages/schema/index.ts';
const common = {
  schemaVersion:1, revision:0, catalogVersion:'1', locale:'en-IN', currency:'INR',
  target:{delivery:'static', navigation:'mpa', pwa:false}, providers:{}, excluded:[],
};
export const portfolio = parseProject({
  ...common, projectId:'portfolio-demo', preset:'personal.portfolio',title:'Asha Studio',
  requested:['portfolio','contact.email'],theme:{accent:'#234f63',background:'#f8faf9',foreground:'#183244'},
  pages:[{id:'home',path:'/',title:'Design & development',root:['welcome','description','work','email']}],
  nodes:{
    welcome:{type:'heading',text:'Design that makes things clearer.',level:1},
    description:{type:'paragraph',text:'A sample independent designer portfolio.'},
    work:{type:'projects',source:'work-items'},
    email:{type:'contact',email:'hello@example.com',label:'Get in touch'},
  },
  collections:{'work-items':{type:'projects',items:[
    {id:'one',name:'Community guide',description:'An accessible resource directory.'},
    {id:'two',name:'Studio identity',description:'A calm, reusable design system.'},
  ]}},
});
export const cafe = parseProject({
  ...common,projectId:'cafe-demo',preset:'food.cafe',title:'Copperleaf Café',
  requested:['menu'],theme:{accent:'#853214',background:'#fdf7ec',foreground:'#2a201d'},
  pages:[{id:'home',path:'/',title:'Menu',root:['welcome','description','menu']}],
  nodes:{welcome:{type:'heading',text:'Good food, slow mornings.',level:1},
    description:{type:'paragraph',text:'Sample menu · Made fresh every day.'},
    menu:{type:'menuList',source:'dishes'}},
  collections:{dishes:{type:'menu',items:[
    {id:'dosa',name:'Masala dosa',description:'Crisp rice crêpe with spiced potato.',priceMinor:12000},
    {id:'coffee',name:'Filter coffee',description:'South Indian coffee with milk.',priceMinor:6000},
  ]}},
});
export function withMessageOrder(p: Project = cafe): Project {
  return parseProject({...p,revision:p.revision+1,requested:[...new Set([...p.requested,'order.message'])],
    order:{destination:'15550100100'}});
}
