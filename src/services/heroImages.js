// The currently published hero photo has pre-optimized WebP derivatives.
// Never rewrite a replacement uploaded by the administrator without matching it.
export const HERO_ORIGINAL='https://nnhhdxknriatpzzvuglq.supabase.co/storage/v1/object/public/home/site_settings/1787986469101-0e20b4-49772ca751614714bb63bea6785e3e99-mv2.png';
const WEBP_SMALL='/optimized/ometepe-hero-960.webp';
const WEBP_LARGE='/optimized/ometepe-hero-1920.webp';
export function heroImageAssets(src){
 const original=String(src||HERO_ORIGINAL);
 if(original!==HERO_ORIGINAL)return {src:original,srcSet:null,original,optimized:false};
 return {
  src:WEBP_LARGE,
  srcSet:WEBP_SMALL+' 960w, '+WEBP_LARGE+' 1920w',
  original,optimized:true
 };
}
