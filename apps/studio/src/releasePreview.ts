// Only the standalone preview build sets this flag. Never part of page data or exported site markup.
export const isReleasePreview=import.meta.env.VITE_MWB_RELEASE_PREVIEW==='true';
export function newFeature(version='0.0.24'){return isReleasePreview?{'data-release-new':version}:{};}
