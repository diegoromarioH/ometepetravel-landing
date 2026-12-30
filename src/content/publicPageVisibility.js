// Keep published navigation and direct routes consistent with the Operations page manager.
// These aliases reflect the rows currently managed in public.pages.
export const PAGE_SLUG_BY_ROUTE=Object.freeze({
  '':'inicio',hoteles:'alojamientos',actividades:'experiencias',
  'horario-barcos':'horarios',blog:'blog'
});
// Keep the public blog reachable while the page-manager query is loading or
// temporarily unavailable. The blog itself still renders its own empty state
// when there are no published posts, so this does not expose unpublished data.
const DEFAULT_PUBLISHED=['inicio','alojamientos','experiencias','horarios','blog'];
export function defaultPublishedPages(){return new Set(DEFAULT_PUBLISHED);}
export function isPublishedRoute(route,published=defaultPublishedPages()){
 const key=String(route||'').replace(/^\/+|\/+$/g,'');
 // Blog is a public content area, not a page-manager toggle. Keep direct
 // /blog URLs reachable even while the visibility query is loading or when
 // the page-manager table has not yet been seeded with a blog row. The Blog
 // screen already renders its own empty state when there are no published
 // articles, so this never exposes unpublished post content.
 if(key==='blog'||key.startsWith('blog/'))return true;
 const page=PAGE_SLUG_BY_ROUTE[key]||(key.startsWith('blog/')?'blog':null);
 return page?published.has(page):true;
}
export function toSlug(value){
 return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .trim().toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'');
}
export function normalizePublicRoute(route){
 const parts=String(route||'').replace(/^\/+|\/+$/g,'').split('/');
 parts[0]=parts[0].toLowerCase();
 if(parts.length===1&&parts[0]==='motos')parts[0]='alquiler';
 if(parts[0]==='experiencias')parts[0]='actividades';
 if(parts[0]==='destinos'&&parts.length===2)parts[0]='destino';
 if(['destino','hotel','moto','experiencia','guia','blog','evento'].includes(parts[0])&&parts.length===2)parts[1]=parts[1].toLowerCase();
 return parts.join('/');
}
