import {defaultMotion,entranceIds,hoverIds,type Motion,motionCss} from '../../../packages/design/index.ts';
import {contrast,mix,type Palette} from './branding.ts';

const entrances=['None','Fade in','Rise in','Gentle zoom','Kinetic headline'];
const hovers=['None','Lift on hover','Press feedback','Underline on interaction'];
export function MotionPicker({value,onChange,onReplay}:{value?:Motion;onChange:(v:Motion|undefined)=>void;onReplay:()=>void}){
 const motion=value??defaultMotion;
 const change=(patch:Partial<Motion>)=>onChange({...motion,...patch});
 const bytes=new TextEncoder().encode(motionCss(value)).length;
 return <section className="motion-studio">
  <div className="section-title"><h2>Motion & interaction</h2><span className="pill">CSS only</span></div>
  <p className="muted">Add movement to the website without changing its layout or brand.</p>
  <label>Entrance animation<select aria-label="Entrance animation" value={motion.entrance} onChange={e=>change({entrance:e.target.value as Motion['entrance']})}>{entranceIds.map((id,i)=><option key={id} value={id}>{entrances[i]}</option>)}</select></label>
  <label>Micro-interaction<select aria-label="Micro-interaction" value={motion.hover} onChange={e=>change({hover:e.target.value as Motion['hover']})}>{hoverIds.map((id,i)=><option key={id} value={id}>{hovers[i]}</option>)}</select></label>
  <label>Entrance duration · {motion.duration} ms<input aria-label="Entrance duration" type="range" min={150} max={1000} step={50} value={motion.duration} onChange={e=>change({duration:Number(e.target.value)})}/></label>
  <label className="design-lock"><input type="checkbox" checked={motion.scroll} onChange={e=>change({scroll:e.target.checked})}/> Scroll-linked card entry</label>
  <p className="muted">Scroll effects work in browsers that support CSS view timelines. Otherwise content remains static. All motion respects the device's reduced-motion preference.</p>
  <div className="inline-options"><button type="button" className="secondary" onClick={onReplay} disabled={motion.entrance==='none'}>Replay entrance</button><button type="button" className="secondary" onClick={()=>onChange(undefined)} disabled={!value}>Reset motion</button></div>
  <small className="muted">Motion CSS: {(bytes/1024).toFixed(2)} KB · No added JavaScript</small>
 </section>;
}
export function ContrastReview({palette}:{palette:Palette}){
 const hero=mix(palette.background,palette.secondary,.12);
 const checks=[['Body text',contrast(palette.foreground,palette.background)],['Hero text',contrast(palette.foreground,hero)],['Accent on page',contrast(palette.accent,palette.background)],['Accent on hero',contrast(palette.accent,hero)],['Secondary on page',contrast(palette.secondary,palette.background)]] as const;
 return <section><div className="section-title"><h2>Accessibility check</h2><span className="pill">Live palette</span></div>
  <div className="contrast-results">{checks.map(([name,ratio])=><div key={name}><span>{name}</span><b className={ratio>=4.5?'contrast-pass':'contrast-warn'}>{ratio.toFixed(2)}:1 · {ratio>=4.5?'Pass':'Review'}</b></div>)}</div>
  <p className="muted">Normal text target: 4.5:1. These checks use the effective palette, not every component or texture; they are not a complete accessibility audit.</p>
 </section>;
}
