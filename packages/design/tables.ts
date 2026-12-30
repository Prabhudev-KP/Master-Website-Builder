import {z} from 'zod';
export const tableLimits={rows:30,columns:12,text:1000,import:100000} as const;
const int=(min:number,max:number)=>z.number().int().min(min).max(max);
const color=z.string().regex(/^#[0-9a-f]{6}$/i);
export const TableCellStyleSchema=z.strictObject({fill:color.optional(),color:color.optional(),border:color.optional(),borderWidth:int(0,6).optional(),borderStyle:z.enum(['solid','dashed','dotted']).optional(),padding:int(0,36).optional(),align:z.enum(['left','center','right']).optional(),vertical:z.enum(['top','middle','bottom']).optional(),bold:z.boolean().optional(),italic:z.boolean().optional(),size:int(10,48).optional()});
const CellSchema=z.strictObject({r:int(0,29),c:int(0,11),rs:int(1,30),cs:int(1,12),text:z.string().max(tableLimits.text),style:TableCellStyleSchema});
export const TableSchema=z.strictObject({rows:int(1,30),columns:int(1,12),cells:z.array(CellSchema).min(1).max(360),widths:z.array(int(60,600)).min(1).max(12),heights:z.array(int(24,240)).min(1).max(30),caption:z.string().max(240),headerRow:z.boolean(),headerColumn:z.boolean(),width:int(25,100),align:z.enum(['left','center','right']),responsive:z.enum(['scroll','stack'])}).superRefine((t,ctx)=>{
 const fail=(message:string)=>ctx.addIssue({code:'custom',message});if(t.widths.length!==t.columns||t.heights.length!==t.rows)fail('Table track count does not match dimensions');
 const occupied=new Set<string>();for(const a of t.cells){if(a.r+a.rs>t.rows||a.c+a.cs>t.columns){fail('Cell extends beyond table');continue;}if(t.headerRow&&a.r===0&&a.rs>1||t.headerColumn&&a.c===0&&a.cs>1)fail('Merges cannot cross header boundaries');for(let r=a.r;r<a.r+a.rs;r++)for(let c=a.c;c<a.c+a.cs;c++){const key=r+':'+c;if(occupied.has(key))fail('Overlapping table cells');occupied.add(key);}}
 if(occupied.size!==t.rows*t.columns)fail('Table contains an uncovered cell');
});
export type TableSettings=z.infer<typeof TableSchema>;
export type TableCell=TableSettings['cells'][number];
export type TableCellStyle=z.infer<typeof TableCellStyleSchema>;
export type TableAxis='row'|'column';
export type CellRange={r:number;c:number;endR:number;endC:number};
const cell=(r:number,c:number,text=''):TableCell=>({r,c,rs:1,cs:1,text,style:{}});
export function makeTable(rows=3,columns=3):TableSettings{
 return TableSchema.parse({rows,columns,cells:Array.from({length:rows},(_,r)=>Array.from({length:columns},(_,c)=>cell(r,c,r===0?'Column '+(c+1):''))).flat(),widths:Array(columns).fill(150),heights:Array(rows).fill(36),caption:'',headerRow:true,headerColumn:false,width:100,align:'left',responsive:'scroll'});
}
export function tableCellAt(t:TableSettings,r:number,c:number){return t.cells.find(a=>a.r<=r&&r<a.r+a.rs&&a.c<=c&&c<a.c+a.cs);}
function normalized(t:TableSettings){t.cells.sort((a,b)=>a.r-b.r||a.c-b.c);return TableSchema.parse(t);}
export function tableCellUpdate(t:TableSettings,r:number,c:number,patch:Partial<Pick<TableCell,'text'|'style'>>){const d=structuredClone(t),a=tableCellAt(d,r,c);if(!a)throw Error('Choose a valid cell');Object.assign(a,patch);return normalized(d);}
function fillGaps(d:TableSettings){for(let r=0;r<d.rows;r++)for(let c=0;c<d.columns;c++)if(!tableCellAt(d,r,c))d.cells.push(cell(r,c));return normalized(d);}
export function tableTrack(t:TableSettings,axis:TableAxis,op:'insert'|'delete'|'move-up'|'move-down',index:number){
 const d=structuredClone(t),row=axis==='row',pos=row?'r':'c',span=row?'rs':'cs',dim=row?'rows':'columns',tracks=row?'heights':'widths',n=d[dim];if(!Number.isInteger(index)||index<0||index>(op==='insert'?n:n-1))throw Error('Choose a valid track');
 if(op==='insert'){if(n>=(row?tableLimits.rows:tableLimits.columns))throw Error('Table size limit reached');d[dim]++;d[tracks].splice(index,0,row?36:150);for(const a of d.cells){if(a[pos]>=index)a[pos]++;else if(a[pos]+a[span]>index)a[span]++;}return fillGaps(d);}
 if(op==='delete'){if(n<=1)throw Error('Keep at least one row and column');d[dim]--;d[tracks].splice(index,1);d.cells=d.cells.filter(a=>!(a[pos]===index&&a[span]===1));for(const a of d.cells){if(a[pos]>index)a[pos]--;else if(a[pos]+a[span]>index)a[span]--;}return normalized(d);}
 const other=index+(op==='move-up'?-1:1);if(other<0||other>=n)throw Error('No adjacent track');if(d.cells.some(a=>a[span]>1&&(a[pos]<=index&&index<a[pos]+a[span]||a[pos]<=other&&other<a[pos]+a[span])))throw Error('Split merged cells in these tracks before moving them');for(const a of d.cells){if(a[pos]===index)a[pos]=other;else if(a[pos]===other)a[pos]=index;}[d[tracks][index],d[tracks][other]]=[d[tracks][other]!,d[tracks][index]!];return normalized(d);
}
export function mergeTableCells(t:TableSettings,range:CellRange){
 const d=structuredClone(t),r=Math.min(range.r,range.endR),c=Math.min(range.c,range.endC),er=Math.max(range.r,range.endR),ec=Math.max(range.c,range.endC);
 if(![r,c,er,ec].every(Number.isInteger)||r<0||c<0||er>=d.rows||ec>=d.columns||r===er&&c===ec)throw Error('Choose a rectangular multi-cell range');
 const selected=d.cells.filter(a=>a.r<=er&&a.r+a.rs>r&&a.c<=ec&&a.c+a.cs>c);if(selected.some(a=>a.r<r||a.c<c||a.r+a.rs>er+1||a.c+a.cs>ec+1))throw Error('Select the entire merged cell first');
 selected.sort((a,b)=>a.r-b.r||a.c-b.c);const text=selected.map(a=>a.text).filter(Boolean).join('\n');if(text.length>tableLimits.text)throw Error('Merged content exceeds the cell text limit');
 d.cells=d.cells.filter(a=>!selected.includes(a));d.cells.push({r,c,rs:er-r+1,cs:ec-c+1,text,style:{...selected[0]!.style}});return normalized(d);
}
export function splitTableCell(t:TableSettings,r:number,c:number){const d=structuredClone(t),a=tableCellAt(d,r,c);if(!a)throw Error('Choose a cell');a.rs=1;a.cs=1;return fillGaps(d);}
export function tableCanStack(t:TableSettings){return t.rows>1&&t.headerRow&&!t.cells.some(a=>a.rs!==1||a.cs!==1);}
// CSV/TSV is parsed as bounded literal text, never formulas, URLs or HTML.
export function parseTabularText(input:string,delimiter:','|'\t'):string[][]{
 if(!input.trim()||input.length>tableLimits.import)throw Error('Paste 1–100,000 characters of table data');
 const rows:string[][]=[];let row:string[]=[],field='',quoted=false,closed=false;const pushField=()=>{if(field.length>tableLimits.text)throw Error('Cell text exceeds 1,000 characters');row.push(field);if(row.length>tableLimits.columns)throw Error('Maximum 12 columns');field='';closed=false;};const pushRow=()=>{pushField();rows.push(row);if(rows.length>tableLimits.rows)throw Error('Maximum 30 rows');row=[];};
 for(let i=0;i<input.length;i++){const ch=input[i]!;if(quoted){if(ch==='"'){if(input[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=ch;continue;}if(ch===delimiter){pushField();continue;}if(ch==='\r'||ch==='\n'){if(ch==='\r'&&input[i+1]==='\n')i++;pushRow();continue;}if(closed)throw Error('Unexpected text after a closing quote');if(ch==='"'&&!field){quoted=true;continue;}field+=ch;}
 if(quoted)throw Error('Unclosed quoted cell');if(row.length||field||closed||!rows.length)pushRow();const cols=Math.max(...rows.map(a=>a.length));return rows.map(a=>Array.from({length:cols},(_,i)=>a[i]??''));
}
export function tableFromText(t:TableSettings,text:string,delimiter:','|'\t'){const rows=parseTabularText(text,delimiter),d=makeTable(rows.length,rows[0]!.length);return normalized({...d,caption:t.caption,headerRow:t.headerRow,headerColumn:t.headerColumn,width:t.width,align:t.align,responsive:t.responsive,cells:rows.flatMap((a,r)=>a.map((text,c)=>cell(r,c,text)))});}
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function tableMarkup(t:TableSettings){
 const stack=t.responsive==='stack'&&tableCanStack(t);
 const row=(r:number)=>'<tr role="row" class="mwb-row-'+r+'">'+t.cells.filter(a=>a.r===r).sort((a,b)=>a.c-b.c).map(a=>{const header=t.headerRow&&r===0?'col':t.headerColumn&&a.c===0?'row':'',tag=header?'th':'td',label=stack&&r>0?tableCellAt(t,0,a.c)?.text||'Column '+(a.c+1):'';return '<'+tag+' role="'+(header==='col'?'columnheader':header==='row'?'rowheader':'cell')+'" class="mwb-cell-'+a.r+'-'+a.c+'"'+(header?' scope="'+header+'"':'')+(a.rs>1?' rowspan="'+a.rs+'"':'')+(a.cs>1?' colspan="'+a.cs+'"':'')+(label?' data-column-label="'+esc(label)+'"':'')+'>'+esc(a.text)+'</'+tag+'>';}).join('')+'</tr>';
 return '<div class="mwb-table-scroll'+(stack?' mwb-table-stack':'')+'" role="region" tabindex="0" aria-label="'+esc(t.caption||'Data table')+'"><table role="table"'+(!t.caption?' aria-label="Data table"':'')+'>'+(t.caption?'<caption>'+esc(t.caption)+'</caption>':'')+'<colgroup>'+t.widths.map((_,i)=>'<col class="mwb-col-'+i+'">').join('')+'</colgroup>'+(t.headerRow?'<thead role="rowgroup">'+row(0)+'</thead>':'')+'<tbody role="rowgroup">'+Array.from({length:t.rows-(t.headerRow?1:0)},(_,i)=>row(i+(t.headerRow?1:0))).join('')+'</tbody></table></div>';
}
export function tableCss(cls:string,t:TableSettings){const s='.'+cls,margin=t.align==='left'?'0 auto 0 0':t.align==='right'?'0 0 0 auto':'0 auto',min=t.widths.reduce((n,x)=>n+x,0);
 const cellRules=t.cells.map(a=>{const v=a.style;return s+' .mwb-cell-'+a.r+'-'+a.c+'{'+[v.fill?'background:'+v.fill:'',v.color?'color:'+v.color:'',v.border?'border-color:'+v.border:'',v.borderWidth!==undefined?'border-width:'+v.borderWidth+'px':'',v.borderStyle?'border-style:'+v.borderStyle:'',v.padding!==undefined?'padding:'+v.padding+'px':'',v.align?'text-align:'+v.align:'',v.vertical?'vertical-align:'+v.vertical:'',v.bold!==undefined?'font-weight:'+(v.bold?'700':'400'):'',v.italic!==undefined?'font-style:'+(v.italic?'italic':'normal'):'',v.size?'font-size:'+v.size+'px':''].filter(Boolean).join(';')+'}';}).join('');
 return s+'{min-width:0;max-width:100%;padding:8px;box-sizing:border-box}'+s+' .mwb-table-scroll{width:'+t.width+'%;max-width:100%;margin:'+margin+';overflow-x:auto;outline-offset:2px}'+s+' table{width:100%;min-width:'+min+'px;border-collapse:collapse;table-layout:fixed;margin:0}'+s+' caption{font-weight:600;text-align:left;padding:8px;caption-side:top}'+s+' :is(th,td){border:1px solid #94a3b8;padding:8px;text-align:left;vertical-align:middle;white-space:pre-wrap;overflow-wrap:anywhere}'+s+' th{background:#e2e8f0;color:#172033;font-weight:700}'+t.widths.map((w,i)=>s+' .mwb-col-'+i+'{width:'+w+'px}').join('')+t.heights.map((h,i)=>s+' .mwb-row-'+i+'{height:'+h+'px}').join('')+cellRules+
 '@media(max-width:767px){'+s+' .mwb-table-stack table{min-width:0;display:block}'+s+' .mwb-table-stack thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}'+s+' .mwb-table-stack colgroup{display:none}'+s+' .mwb-table-stack :is(tbody,tr){display:block;width:100%;height:auto!important}'+s+' .mwb-table-stack tr{margin:0 0 12px}'+s+' .mwb-table-stack :is(td,tbody th){display:block;min-width:0;width:100%}'+s+' .mwb-table-stack [data-column-label]::before{content:attr(data-column-label);display:block;font-weight:700;margin-bottom:4px}}';
}
