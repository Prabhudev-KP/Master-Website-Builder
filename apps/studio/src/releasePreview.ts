// Only standalone preview builds mark release changes. Pass the actual release
// version(s) on each new control AND every collapsed parent that reveals it.
import {version as appVersion} from '../package.json';
export const isReleasePreview=import.meta.env.VITE_MWB_RELEASE_PREVIEW==='true';
export function newFeature(...versions:string[]){
 const matched=versions.includes(appVersion)?appVersion:appVersion==='0.0.24'&&versions.includes('0.0.23')?'0.0.23':undefined;
 return isReleasePreview&&matched?{'data-release-new':matched}:{};
}
