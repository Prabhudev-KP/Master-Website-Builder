import {hasImageEdit} from '../../../packages/media/index.ts';
import {childSlots,validateTrial,walkTrial,type TrialBlock,type TrialData} from './trial.ts';
import {connectorLayout,defaultGroup,nodeClass,placementCss,placementRegion,effectivePlacement,PlacementSchema,defaultPlacement,BoxSchema,ComponentStyleSchema,type Box,type Placement,type GroupLayout,type Breakpoint} from '../../../packages/design/index.ts';
import {pageList,siteOf} from './pages.ts';
import type {WorkspaceProject} from './projects.ts';
export type LayerEntry={block:TrialBlock;id:string;depth:number;parent:string;index:number;count:number;position:string;ancestorLocked:boolean;ancestorHidden:boolean};
export function layerEntries(data:TrialData):LayerEntry[]{
 const result:LayerEntry[]=[];
 function walk(items:TrialData['content'],parent:string,depth:number,ancestorLocked:boolean,ancestorHidden:boolean,position:string){
  items.forEach((block,index)=>{
   const here=position+'/'+index+':'+block.props.id;
   result.push({block,id:block.props.id,depth,parent,index,count:items.length,position:here,ancestorLocked,ancestorHidden});
   for(const slot of childSlots(block))walk(slot.items,block.props.id+':'+slot.name,depth+1,ancestorLocked||!!block.props.locked,ancestorHidden||!!block.props.hidden,here+':'+slot.name);
  });
 }
 walk(data.content,'root',0,false,false,'root');return result;
}
const comparable=(x:unknown):unknown=>Array.isArray(x)?x.map(comparable):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,comparable(v)])):x;
export function assertLocked(before:TrialData,after:TrialData){
 const next=new Map(layerEntries(after).map(e=>[e.id,e]));
 for(const old of layerEntries(before))if(old.block.props.locked){
  const n=next.get(old.id);
  if(!n||n.position!==old.position||JSON.stringify(comparable(n.block))!==JSON.stringify(comparable(old.block)))throw new Error('Unlock the protected '+old.block.type+' layer before changing or moving it.');
 }
}
export function assertProjectLocks(before:WorkspaceProject,after:WorkspaceProject){
 const pages=new Map(pageList(after).map(p=>[p.id,p.data]));
 for(const page of pageList(before))assertLocked(page.data,pages.get(page.id)??{root:{props:{}},content:[]});
 assertLocked(siteOf(before).layout,siteOf(after).layout);
}
export function toggleLayer(input:TrialData,id:string,flag:'hidden'|'locked'):TrialData{
 const data=validateTrial(input),entry=layerEntries(data).find(e=>e.id===id);
 if(!entry||entry.ancestorLocked||flag==='hidden'&&entry.block.props.locked)throw new Error('Unlock the protected parent or layer first.');
 const b=entry.block;if(b.props[flag])delete b.props[flag];else b.props[flag]=true;
 return validateTrial(data);
}
const groupable=new Set(['Group','Hero','Menu','Paragraph','Feature','Testimonial','FAQ','CTA','Image','Shape','Table','Chart','Drawing']);
export function groupSelection(input:TrialData,ids:string[],layout:GroupLayout=defaultGroup):TrialData{
 const data=validateTrial(input),selected=new Set(ids),rows=layerEntries(data),chosen=rows.filter(r=>selected.has(r.id));
 if(selected.size<2||chosen.length!==selected.size||chosen.some(r=>r.parent!==chosen[0]!.parent||r.ancestorLocked))throw new Error('Choose at least two adjacent layers in the same unlocked container.');
 const parent=chosen[0]!.parent;
 const owner=rows.find(r=>r.block.type==='Group'&&parent===r.id+':children');
 const items=parent==='root'?data.content:owner?.block.type==='Group'?owner.block.props.children:undefined;
 if(!items)throw new Error('Grouping is supported in the page or a layout container.');
 const positions=items.flatMap((b,i)=>selected.has(b.props.id)?[i]:[]);
 if(positions.length!==selected.size||positions.at(-1)!-positions[0]!+1!==positions.length)throw new Error('Choose adjacent layers in the same container.');
 const children=items.slice(positions[0]!,positions.at(-1)!+1);
 if(children.some(b=>!groupable.has(b.type))||walkTrial(children).some(b=>b.props.locked))throw new Error('Only unlocked body components can be grouped.');
 items.splice(positions[0]!,children.length,{type:'Group',props:{id:'group-'+crypto.randomUUID(),layout,children}});
 return validateTrial(data);
}
export function ungroup(input:TrialData,id:string):TrialData{
 const data=validateTrial(input);
 function apply(items:TrialData['content']):boolean{
  const index=items.findIndex(b=>b.props.id===id);if(index>=0){const b=items[index]!;if(b.type!=='Group'||b.props.locked||walkTrial(b.props.children).some(x=>x.props.locked))throw new Error('Unlock this group and its children first.');if(b.props.hidden)throw new Error('Show the group before ungrouping.');items.splice(index,1,...b.props.children);return true;}
  return items.some(b=>childSlots(b).some(s=>apply(s.items)));
 }
 if(!apply(data.content))throw new Error('Group not found');return validateTrial(data);
}
export function canGroup(b:TrialBlock){return groupable.has(b.type);}

// Cross-slot moves append to a compatible destination; sibling buttons handle subsequent ordering.
function slotsFor(data:TrialData,entry:LayerEntry){
 const result:{key:string;label:string;items:TrialData['content']}[]=[{key:'root',label:'Page root',items:data.content}];
 const descendants=new Set(walkTrial([entry.block]).map(b=>b.props.id));
 for(const row of layerEntries(data)){
  if(descendants.has(row.id)||row.ancestorLocked||row.block.props.locked)continue;
  for(const slot of childSlots(row.block)){
   const accepted=row.block.type==='Group'?groupable.has(entry.block.type):row.block.type==='Header'?slot.name==='logo'?entry.block.type==='Logo':entry.block.type==='NavItem':row.block.type==='Menu'&&entry.block.type==='Dish';
   if(accepted)result.push({key:row.id+':'+slot.name,label:row.block.type+' · '+slot.name+' · '+row.id,items:slot.items});
  }
 }
 return result.filter(s=>s.key!==entry.parent);
}
export function layerDestinations(input:TrialData,id:string){
 const entry=layerEntries(input).find(r=>r.id===id);
 if(!entry||entry.ancestorLocked||walkTrial([entry.block]).some(b=>b.props.locked))return [];
 return slotsFor(input,entry).map(({key,label})=>({key,label}));
}
export function reparentLayer(input:TrialData,id:string,destination:string):TrialData{
 const data=validateTrial(input),entry=layerEntries(data).find(r=>r.id===id);
 if(!entry||entry.ancestorLocked||walkTrial([entry.block]).some(b=>b.props.locked))throw new Error('Unlock the protected layer and its descendants first.');
 const target=slotsFor(data,entry).find(s=>s.key===destination);if(!target)throw new Error('Choose a compatible destination outside the selected layer.');
 function remove(items:TrialData['content']):boolean{
  const i=items.findIndex(b=>b.props.id===id);if(i>=0){items.splice(i,1);return true;}
  return items.some(b=>childSlots(b).some(s=>remove(s.items)));
 }
 if(!remove(data.content))throw new Error('Layer not found');
 target.items.push(entry.block);
 const next=validateTrial(data);assertLocked(input,next);return next;
}

export function updatePlacement(input:TrialData,id:string,placement?:Placement){
 const data=validateTrial(input),entry=layerEntries(data).find(r=>r.id===id);
 if(!entry||entry.ancestorLocked||walkTrial([entry.block]).some(b=>b.props.locked))throw new Error('Unlock this layer, protected parent or descendants first.');
 const design={...entry.block.props.design};if(placement)design.placement=PlacementSchema.parse(placement);else delete design.placement;
 if(Object.keys(design).length)entry.block.props.design=design;else delete entry.block.props.design;
 const next=validateTrial(data);assertLocked(input,next);return next;
}
export function placementStack(input:TrialData,id:string,command:'front'|'back'|'forward'|'backward'){
 const rows=layerEntries(input),entry=rows.find(r=>r.id===id);if(!entry)throw new Error('Layer not found');
 const p=entry.block.props.design?.placement??{...defaultPlacement,mode:'flow' as const,z:0};
 const peers=rows.filter(r=>r.parent===entry.parent).map(r=>r.block.props.design?.placement?.z??0);
 const z=command==='front'?Math.max(...peers)+1:command==='back'?Math.min(...peers)-1:command==='forward'?p.z+1:p.z-1;
 return updatePlacement(input,id,{...p,wrap:undefined,z:Math.max(-1000,Math.min(1000,z))});
}
export function supportsFloat(rows:LayerEntry[],entry:LayerEntry){
 return entry.depth===0&&entry.block.type!=='Header'&&entry.block.type!=='Footer'||rows.some(r=>r.block.type==='Group'&&r.block.props.layout.mode==='canvas'&&entry.parent===r.id+':children');
}
export function editorPlacementCss(data:TrialData,preview?:Breakpoint){
 const rules:string[]=[];const rows=layerEntries(data);
 const base=(b:TrialBlock)=>effectivePlacement(b.props.design?.placement,supportsFloat(rows,rows.find(r=>r.id===b.props.id)!),b.type==='Image'&&b.props.ratio==='auto'&&!b.props.caption&&!hasImageEdit(b.props.imageEdit)?b.props.assetId:undefined);
 const layouts=new Map(rows.filter(r=>r.block.type==='Shape'&&r.block.props.shape.kind==='connector'&&supportsFloat(rows,r)).map(r=>[r.id,connectorLayout((r.block as Extract<TrialBlock,{type:'Shape'}>).props.shape,base(r.block),rows.filter(t=>t.parent===r.parent&&t.id!==r.id).map(t=>({id:t.id,placement:base(t.block),hidden:t.ancestorHidden||t.block.props.hidden,connector:t.block.type==='Shape'&&t.block.props.shape.kind==='connector'})))]));
 const effective=(b:TrialBlock)=>layouts.get(b.props.id)?.placement??base(b);
 for(const r of rows){const p=effective(r.block);const layout=layouts.get(r.id);if(layout)rules.push(layout.css(nodeClass(r.id),preview));if(p)rules.push(placementCss(nodeClass(r.id),p,preview));if(r.block.props.hidden)rules.push('.'+nodeClass(r.id)+'{display:none!important}');}
 function region(items:TrialData['content'],selector:string){
  rules.push(placementRegion(selector,items.filter(b=>!b.props.hidden).map(effective),preview));
  for(const b of items)for(const slot of childSlots(b))region(slot.items,'.'+nodeClass(b.props.id)+'-'+(b.type==='Group'?'group':slot.name+'-slot'));
 }
 region(data.content,'.mwb-site');return rules.join('');
}

export function updateBox(input:TrialData,id:string,breakpoint:Breakpoint,box:Box|undefined){
 const data=validateTrial(input),r=layerEntries(data).find(e=>e.id===id);
 if(!r||r.ancestorLocked||walkTrial([r.block]).some(b=>b.props.locked))throw new Error('Unlock the selected layer and its descendants first.');
 const design={...r.block.props.design},target=breakpoint==='desktop'?design:{...design[breakpoint]};
 if(box&&Object.keys(box).length)target.box=BoxSchema.parse(box);else delete target.box;
 if(breakpoint!=='desktop'){if(Object.keys(target).length)design[breakpoint]=target;else delete design[breakpoint];}
 if(Object.keys(design).length)r.block.props.design=ComponentStyleSchema.parse(design);else delete r.block.props.design;
 const next=validateTrial(data);assertLocked(input,next);return next;
}
