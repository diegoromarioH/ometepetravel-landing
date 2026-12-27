import {SITE,STATIC_ROUTES,DETAIL_ROUTES} from './seoContent.js';

// Keep the stored SEO editor key stable across public URL migrations. /alquiler uses the existing /motos record.
export function seoTarget(route,lang='es'){
 const clean=String(route||'').replace(/^\/+|\/+$/g,'');
 if(STATIC_ROUTES.includes(clean))return {target_type:'page',target_slug:clean==='alquiler'?'/motos':'/'+clean,language:lang};
 const parts=clean.split('/');
 if(parts.length===2 && DETAIL_ROUTES[parts[0]]){
  try {
   const slug=decodeURIComponent(parts[1]);
   if(slug && slug.length<401 && !slug.includes('/'))return {target_type:parts[0],target_slug:slug,language:lang};
  }catch{}
 }
 return null;
}
const text=(v,max)=>String(v??'').trim().slice(0,max);
export const DEFAULT_SOCIAL_IMAGE=SITE+'/optimized/ometepe-share.jpg';
export function seoImage(v){
 if(!String(v??'').trim())return null;
 try{const u=new URL(String(v),SITE);return u.protocol==='https:'&&/\.(?:png|jpe?g|webp|avif|gif)(?:$)/i.test(u.pathname)?u.href:null;}catch{return null;}
}
export function seoRobots(v){
 return String(v??'').toLowerCase().includes('noindex')?'noindex,follow':'index,follow';
}
export function seoMetadata(defaults={},entry=null){
 if(!entry||entry.active!==true)return {...defaults};
 const title=text(entry.title,170)||defaults.title;
 const description=text(entry.description,500)||defaults.description;
 const image=seoImage(entry.og_image)||defaults.image;
 return {...defaults,title,description,image,
  ogTitle:text(entry.og_title,170)||title,
  ogDescription:text(entry.og_description,500)||description,
  robots:seoRobots(entry.robots)
 };
}
// Canonicals stay tied to the actual language URL; an editor cannot accidentally redirect indexing elsewhere.

