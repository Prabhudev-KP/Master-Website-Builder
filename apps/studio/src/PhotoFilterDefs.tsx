import type {photoSpec} from '../../../packages/media/index.ts';
export function PhotoFilterDefs({id,spec:s}:{id:string;spec:ReturnType<typeof photoSpec>}){
 if(!s.needsSvg)return null;
 return <svg className="mwb-photo-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><filter id={id} colorInterpolationFilters="sRGB" x="-20%" y="-20%" width="140%" height="140%">{s.matrix&&<feColorMatrix type="matrix" values={s.matrix}/>}
 {s.tones&&<feComponentTransfer><feFuncR type="table" tableValues={s.tones}/><feFuncG type="table" tableValues={s.tones}/><feFuncB type="table" tableValues={s.tones}/></feComponentTransfer>}
 {s.kernel&&<feConvolveMatrix order="3" kernelMatrix={s.kernel} divisor="1" edgeMode="duplicate" preserveAlpha="true"/>}</filter></defs></svg>;
}
