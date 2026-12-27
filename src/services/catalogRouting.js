// Select only the datasets required by the active page.
// Always re-check this mapping when adding a page or a new homepage section.
export const HOME_CATALOG_KEYS = Object.freeze(['ferry','experiences','hotels','destinations']);
export const CATALOG_KEYS = Object.freeze([
  'hotels','hotelDetails','motos','experiences','events','posts','ferry','transport',
  'gallery','tourGuides','boatOperators','destinations','guides'
]);
const single = {
  hoteles:['hotels'],favoritos:['hotels'],hotel:['hotelDetails'],
  alquiler:['motos'],motos:['motos'],moto:['motos'],
  actividades:['experiences'],experiencias:['experiences'],
  actividad:['experiences'],experiencia:['experiences'],
  destinos:['destinations'],destino:['destinations'],
  guias:['guides','tourGuides'],guia:['guides'],
  blog:['posts'],
  eventos:['events'],'eventos-y-promociones':['events'],evento:['events'],
  'horario-barcos':['ferry','boatOperators'],
  'transporte-terrestre':['transport']
};
export function catalogKeysForRoute(route,search=''){
  const section=String(route||'inicio').replace(/^\/+|\/+$/g,'').split('/')[0]||'inicio';
  if(section==='inicio'||section==='iniciar-sesion'||section==='mis-viajes')return [...HOME_CATALOG_KEYS];
  if(section==='reservar'){
    const query=new URLSearchParams(String(search||'').replace(/^\?/,''));
    if(query.has('hotel'))return ['hotelDetails'];
    if(query.has('moto'))return ['motos'];
    if(query.has('experience')||query.has('actividad'))return ['experiences'];
    return ['hotels','motos','experiences'];
  }
  return [...(single[section]||[])];
}
export function isPublicDetailRoute(route){
  return /^(hotel|moto|experiencia|actividad|destino|guia|evento|blog)\/[^/]+$/.test(String(route||''));
}
export function shouldFetchCatalogTranslations(route,lang){
  return lang!=='es'||isPublicDetailRoute(route);
}
