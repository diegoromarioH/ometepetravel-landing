import {publicCatalogConfig} from '../src/content/publicCatalogConfig.js';
import { SITE, LANGS, STATIC_ROUTES, DETAIL_ROUTES, PARENT_ROUTE, pageInfo, pageFaq, faqTitle, localizedPath, splitLanguage } from '../src/content/seoContent.js';
import {catalogListHtml} from '../src/server/catalogListing.js';
import {renderEditorialHTML} from '../src/content/editorial.js';
import {seoTarget,seoMetadata,seoImage,DEFAULT_SOCIAL_IMAGE} from '../src/content/seoOverrides.js';
import {PAGE_SLUG_BY_ROUTE,normalizePublicRoute} from '../src/content/publicPageVisibility.js';
import {detailSeoMeta} from '../src/content/detailSeoMeta.js';
import {localFerryDate,departuresForDate} from '../src/utils/ferryExceptions.js';

// Public assets and endpoint routes are handled by their own Cloudflare functions/assets.
// All other unknown paths must return an actual 404, not the SPA shell with a 200.
const PASS_THROUGH = /^\/(?:api|assets|brand|optimized|cdn-cgi|\.well-known)(?:\/|$)/;
const FILE_ASSET = /^\/(?:indexnow-key\.txt|llms\.txt|robots\.txt|sitemap\.xml|favicon\.ico|manifest\.(?:webmanifest|json)|sw\.js|RO\.png)$/;
// Client-side routes that must receive the SPA shell on direct navigation.\n// Email verification links land directly on /confirmar-solicitud, so this\n// route cannot be treated as an unknown path by the Pages function.\nconst UTILITY_ROUTES = new Set(['reservar','favoritos','privacidad','terminos','cookies','iniciar-sesion','mis-viajes','confirmar-solicitud']);
const ROUTE_ALIASES = {'inicio':'','experiencias':'actividades','eventos':'eventos-y-promociones'};
const PRIVATE_TITLES = {
 es:'Ometepe Travel | Área de servicio',en:'Ometepe Travel | Service area',de:'Ometepe Travel | Servicebereich'
};
const DETAILS = {
 hotel:{table:'accommodations',name:'name',desc:'description',image:'main_image_url',type:'LodgingBusiness',extra:['short_description','archived_at','updated_at']},
 moto:{table:'motorcycles',name:'name',desc:'description',image:'main_image_url',type:'Product',extra:['updated_at']},
 experiencia:{table:'experiences',name:'name',desc:'description',image:'main_image_url',type:'TouristTrip',extra:['short_description','updated_at']},
 destino:{table:'destinations',name:'name',desc:'description',image:'main_image_url',type:'TouristAttraction',extra:['short_description','updated_at']},
 guia:{table:'travel_guides',name:'title',desc:'description',image:'main_image_url',type:'Article',extra:['body','updated_at']},
 blog:{table:'blog_posts',name:'title',desc:'excerpt',image:'cover_image_url',type:'BlogPosting',extra:['content_html','content','author_name','published_at','updated_at']},
 evento:{table:'events',name:'title',desc:'description',image:'main_image_url',type:'Event',extra:['starts_at','ends_at','updated_at']}
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const strip=s=>String(s??'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const decode=s=>String(s??'').replace(/&(?:amp|lt|gt|quot|apos|nbsp|#(\d+)|#x([0-9a-f]+));/gi,(m,d,h)=>d?String.fromCodePoint(Number(d)):h?String.fromCodePoint(parseInt(h,16)):({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&nbsp;':' '})[m.toLowerCase()]||m);
function textOnly(s){return decode(strip(s));}
function fullArticle(row,detail,translation){
 if(translation?.body?.trim())return translation.body.trim();
 if(detail.table==='travel_guides')return String(row.body||'');
 if(detail.table==='blog_posts'){
  if(row.content_html)return decode(String(row.content_html)
   .replace(/<h2\b[^>]*>/gi,'\n\n## ')
   .replace(/<h3\b[^>]*>/gi,'\n\n### ')
   .replace(/<(?:br|hr)\b[^>]*\/?>/gi,'\n')
   .replace(/<\/(?:h[1-6]|p|li|div|blockquote|section)>/gi,'\n\n')
   .replace(/<li\b[^>]*>/gi,'• ')
   .replace(/<[^>]*>/g,'').replace(/\n{3,}/g,'\n\n')).trim();
  if(Array.isArray(row.content))return row.content.map(b=>String(b.text||b.content||'')).filter(Boolean).join('\n\n');
 }
 if(detail.table==='destinations')return String(row.description||'');
 return '';
}
const articleHtml = renderEditorialHTML;

function issue(status,message,lang='es') {
 return new Response('<!doctype html><html lang="'+esc(lang)+'"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>'+esc(message)+'</title></head><body><main><h1>'+esc(message)+'</h1><a href="/">Ometepe Travel</a></main></body></html>',{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',...(status===503?{'Retry-After':'300'}:{})}});
}
async function catalogGet(env,table,query){
 const {url:base,key}=publicCatalogConfig(env);
 if(!base||!key)throw Error('Catalog unavailable');
 const url=new URL('/rest/v1/'+table,base);
 for(const [k,v] of Object.entries(query))url.searchParams.set(k,v);
 const res=await fetch(url,{headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})}});
 if(!res.ok)throw Error('Catalog unavailable');
 return res.json();
}
async function seoForRoute(env,route,lang){
 const target=seoTarget(route,lang);
 if(!target)return {entry:null,excluded:[]};
 const rows=await catalogGet(env,'seo_entries',{
  select:'language,title,description,og_title,og_description,og_image,robots,active',
  target_type:'eq.'+target.target_type,
  target_slug:'eq.'+target.target_slug,
  active:'eq.true',limit:'5'
 });
 return {entry:rows.find(r=>r.language===lang)||null,
  excluded:rows.filter(r=>/noindex/i.test(r.robots||'')).map(r=>r.language)};
}
function sameDayOrFuture(value) {
 if(!value)return true;
 const day=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Managua',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d));
 return day(value)>=day(Date.now());
}
function alternates(route,languages){
 return [...new Set(languages)].filter(l=>LANGS.includes(l)).map(lang=>({lang,url:SITE+localizedPath(lang,route)}));
}
function breadcrumb(route,locale,title) {
 const parent=route.split('/')[0],link=PARENT_ROUTE[parent];
 const parents=[{'@type':'ListItem',position:1,name:'Ometepe Travel',item:SITE+localizedPath(locale,'')}];
 if(link)parents.push({'@type':'ListItem',position:2,name:link,item:SITE+localizedPath(locale,link)});
 parents.push({'@type':'ListItem',position:parents.length+1,name:title,item:SITE+localizedPath(locale,route)});
 return {'@type':'BreadcrumbList',itemListElement:parents};
}
async function timetableHtml(env,lang){
 try{
  const [routes,schedules,vessels,settings]=await Promise.all([
   catalogGet(env,'boat_routes',{select:'id,name',active:'eq.true'}),
   catalogGet(env,'boat_schedules',{select:'route_id,vessel_id,vessel_name,departure_time,days',active:'eq.true'}),
   catalogGet(env,'boat_vessels',{select:'id,name',active:'eq.true'}),
   catalogGet(env,'site_settings',{select:'metadata',id:'eq.main',limit:'1'})
  ]);
  const routeById=new Map(routes.map(r=>[r.id,r.name])),vesselById=new Map(vessels.map(r=>[r.id,r.name]));
  const regular=schedules.filter(r=>routeById.has(r.route_id)&&(!r.vessel_id||vesselById.has(r.vessel_id))).map(r=>({route:routeById.get(r.route_id),boat:vesselById.get(r.vessel_id)||r.vessel_name||'',time:String(r.departure_time||'').slice(0,5),days:r.days||[]}));
  const today=localFerryDate(),rows=departuresForDate(regular,settings[0]?.metadata?.ferry_schedule_exceptions,today);
  if(!rows.length)return '';
  const title=({es:'Salidas programadas de hoy',en:'Today’s scheduled departures',de:'Heute geplante Abfahrten'})[lang];
  const label=({es:'Hora local de Nicaragua · confirma con el operador.',en:'Nicaragua local time · confirm with the operator.',de:'Ortszeit Nicaragua · bitte beim Betreiber bestätigen.'})[lang];
  return '<section class="seo-catalog"><h2>'+esc(title)+' · '+esc(today)+'</h2><p>'+esc(label)+'</p>'+[...new Set(rows.map(r=>r.route))].map(route=>'<h3>'+esc(route)+'</h3><ul>'+rows.filter(r=>r.route===route).map(r=>'<li><time>'+esc(r.time)+'</time> · '+esc(r.boat)+'</li>').join('')+'</ul>').join('')+'</section>';
 }catch{return '';}
}
function documentHead({url,lang,title,description,image,alternate,structured,robots,ogTitle,ogDescription}) {
 const links=[...alternate.map(a=>'<link rel="alternate" hreflang="'+a.lang+'" href="'+esc(a.url)+'">'),...(alternate.length>1?['<link rel="alternate" hreflang="x-default" href="'+esc(alternate.find(a=>a.lang==='es')?.url||alternate[0].url)+'">']:[])];
 const schema={'@context':'https://schema.org','@graph':[
  {'@type':'Organization','@id':SITE+'/#organization',name:'Ometepe Travel',url:SITE},
  {'@type':'WebSite','@id':SITE+'/#website',name:'Ometepe Travel',url:SITE,publisher:{'@id':SITE+'/#organization'}},
  ...structured
 ]};
 return '<title>'+esc(title)+'</title>'+
 '<meta name="description" content="'+esc(description.slice(0,300))+'">'+
 '<meta name="robots" content="'+esc(robots||'index,follow')+'">'+
 '<link rel="canonical" href="'+esc(url)+'">'+links.join('')+
 '<meta property="og:type" content="website">'+
 '<meta property="og:locale" content="'+({es:'es_NI',en:'en_US',de:'de_DE'}[lang])+'">'+
 '<meta property="og:title" content="'+esc(ogTitle||title)+'">'+
 '<meta property="og:description" content="'+esc((ogDescription||description).slice(0,300))+'">'+
 '<meta property="og:url" content="'+esc(url)+'">'+
 '<meta property="og:image" content="'+esc(seoImage(image)||DEFAULT_SOCIAL_IMAGE)+'">'+
 ((seoImage(image)||DEFAULT_SOCIAL_IMAGE)===DEFAULT_SOCIAL_IMAGE?'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">':'')+
 '<meta name="twitter:card" content="summary_large_image">'+
 '<meta name="twitter:title" content="'+esc(title)+'">'+
 '<meta name="twitter:description" content="'+esc(description.slice(0,300))+'">'+
 '<meta name="twitter:image" content="'+esc(seoImage(image)||DEFAULT_SOCIAL_IMAGE)+'">'+
 '<script type="application/ld+json" data-ro-schema="true">'+JSON.stringify(schema).replace(/</g,'\\u003c')+'</script>';
}
// Keep indexable fallback markup out of the first painted frame while React starts.
const PUBLIC_STARTUP_HEAD = `<style>
.ot-startup-hero,.ot-startup-page{display:none}
html.ot-home-starting #root>:is(.seo-static,.seo-detail){display:none}
html.ot-home-starting #root>.ot-startup-page{display:block;position:relative;box-sizing:border-box;min-height:100svh;background:#f8f7f4;color:#101210;padding:104px max(5vw,calc((100% - 1240px)/2)) 32px;font-family:"Plus Jakarta Sans",system-ui,sans-serif}
.ot-startup-page .ot-startup-brand{background:#202320;color:#fff}
.ot-startup-page .ot-startup-progress{display:block;margin:0 0 24px;font-size:14px;color:#505950}
.ot-startup-page .ot-startup-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:20px}
.ot-startup-page .ot-startup-card{padding:12px;border:1px solid #e8eae6;border-radius:24px;background:#fff}
.ot-startup-page .ot-startup-card>div,.ot-startup-page .ot-startup-card>span{display:block;background:#e8eae6;border-radius:14px}
.ot-startup-page .ot-startup-card>div{aspect-ratio:4/3}
.ot-startup-page .ot-startup-card>span{height:16px;margin:14px 4px;width:80%}
.ot-startup-page .ot-startup-card>span:last-child{width:50%}
@media(max-width:720px){html.ot-home-starting #root>.ot-startup-page{padding:90px 17px 26px}.ot-startup-page .ot-startup-grid{gap:12px;grid-template-columns:repeat(2,minmax(0,1fr))}.ot-startup-page .ot-startup-card{padding:8px;border-radius:18px}.ot-startup-page .ot-startup-card>span{height:12px;margin:10px 3px}}
html.ot-home-starting #root>.ot-startup-hero{display:block;position:relative;min-height:92svh;box-sizing:border-box;isolation:isolate;overflow:hidden;background:#101210;color:#fff;padding:clamp(120px,15vh,174px) max(5vw,calc((100% - 1240px)/2)) 48px;font-family:"Plus Jakarta Sans",system-ui,sans-serif}
.ot-startup-image,.ot-startup-shade{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
.ot-startup-image{object-fit:cover;object-position:center}
.ot-startup-shade{background:linear-gradient(90deg,#0d0f0e9e,transparent 85%),linear-gradient(180deg,#0d0f0e80,transparent 35%,#0d0f0edc)}
.ot-startup-brand{position:absolute;top:12px;left:5%;right:5%;height:64px;display:flex;align-items:center;gap:10px;padding:0 22px;background:#101210a8;border:1px solid #ffffff26;border-radius:999px;box-sizing:border-box;backdrop-filter:blur(12px);font-size:20px;font-weight:750}
.ot-startup-brand img{width:46px;height:42px;object-fit:contain}
.ot-startup-copy{max-width:760px}
.ot-startup-location{display:inline-flex;align-items:center;gap:8px;border:1px solid #ffffff3b;background:#ffffff16;padding:8px 14px;border-radius:999px;font-size:12px;color:white}
.ot-startup-title{font-size:clamp(3.25rem,6vw,5.5rem);line-height:1.01;font-weight:800;letter-spacing:-.055em;margin:22px 0 16px;text-wrap:balance;color:white}
.ot-startup-title em{font-family:"Instrument Serif",Georgia,serif;color:#c8f135;font-weight:400}
.ot-startup-intro{font-size:clamp(.95rem,1.4vw,1.11rem);line-height:1.65;max-width:590px;color:#f0f1ed}
@media(max-width:720px){html.ot-home-starting #root>.ot-startup-hero{min-height:100svh;padding:106px 17px 26px}.ot-startup-title{font-size:clamp(2.8rem,11vw,4.2rem);margin:17px 0 12px;max-width:440px}.ot-startup-brand{left:12px;right:12px;height:52px;font-size:17px;padding:0 15px}}
</style><script>(function(){var root=document.documentElement;function reveal(){root.classList.remove('ot-home-starting')}root.classList.add('ot-home-starting');window.addEventListener('error',function(e){if(e.target&&e.target.tagName==='SCRIPT'&&e.target.type==='module'&&e.target.src&&new URL(e.target.src,location.href).origin===location.origin)reveal()},true);window.setTimeout(reveal,45000)})();</script>`;
const HOME_STARTUP_TEXT={
 es:['Isla de Ometepe · Nicaragua','Descubre Ometepe','a tu ritmo','Encuentra dónde hospedarte, cómo llegar y qué hacer en la isla. Todo lo que necesitas para empezar a planificar tu viaje.'],
 en:['Ometepe Island · Nicaragua','Discover Ometepe','at your own pace','Find stays, ferry schedules, transport, motorbikes, activities and local travel guides for Ometepe Island.'],
 de:['Insel Ometepe · Nicaragua','Entdecke Ometepe','in deinem Tempo','Finde Unterkünfte, Fährfahrpläne, Verkehrsmittel, Motorräder, Aktivitäten und lokale Reiseführer für die Insel Ometepe.']
};
function startupHome(lang){
 const [location,title,accent,intro]=HOME_STARTUP_TEXT[lang]||HOME_STARTUP_TEXT.es;
 return '<div class="ot-startup-hero" aria-hidden="true"><img class="ot-startup-image" src="/optimized/ometepe-hero-1000.webp" srcset="/optimized/ometepe-hero-666.webp 666w, /optimized/ometepe-hero-1000.webp 1000w" sizes="100vw" width="1000" height="667" fetchpriority="high" alt=""><div class="ot-startup-shade"></div><div class="ot-startup-brand"><img src="/brand/logo-white.svg" alt="">Ometepe Travel</div><div class="ot-startup-copy"><span class="ot-startup-location">'+esc(location)+'</span><p class="ot-startup-title">'+esc(title)+' <em>'+esc(accent)+'</em></p><p class="ot-startup-intro">'+esc(intro)+'</p></div></div>';
}
function startupPage(lang){
 const label=({es:'Cargando página…',en:'Loading page…',de:'Seite wird geladen…'})[lang]||'Cargando página…';
 return '<div class="ot-startup-page" aria-hidden="true"><div class="ot-startup-brand"><img src="/brand/logo-white.svg" alt="">Ometepe Travel</div><span class="ot-startup-progress">'+esc(label)+'</span><div class="ot-startup-grid">'+Array.from({length:6},()=>'<div class="ot-startup-card"><div></div><span></span><span></span></div>').join('')+'</div></div>';
}
function renderShell(source,{lang,head,body,preloadHero=false}){
 // Rewrite the base template SEO metadata, then insert indexable HTML for crawlers.
 const cleaned=(preloadHero?source:source.replace(/<link[^>]+rel="preload"[^>]+href="\/optimized\/ometepe-hero-1000\.webp"[^>]*>/i,'')).replace(/<title>[\s\S]*?<\/title>/i,'')
 .replace(/<meta\s+(?:name|property)="(?:description|robots|og:[^"]+|twitter:[^"]+)"[^>]*>/gi,'')
 .replace(/<link\s+rel="(?:canonical|alternate)"[^>]*>/gi,'')
 .replace(/<script\b[^>]*data-ro-schema="true"[^>]*>[\s\S]*?<\/script>/gi,'');
 return cleaned.replace(/<html\s+lang="[^"]*"/i,'<html lang="'+lang+'"')
 .replace('</head>',head+PUBLIC_STARTUP_HEAD+'</head>')
 .replace('<div id="root"></div>','<div id="root">'+(preloadHero?startupHome(lang):startupPage(lang))+body+'</div>');
}
async function htmlAsset(env,request){
 const result=await env.ASSETS.fetch(new Request(new URL('/index.html',request.url)));
 if(!result.ok)throw Error('Index unavailable');
 return result.text();
}
export async function onRequestGet(context){
 const response=await renderPublicRequest(context);
 const headers=new Headers(response.headers);
 headers.set('Strict-Transport-Security','max-age=31536000');
 headers.set('X-Content-Type-Options','nosniff');
 headers.set('Referrer-Policy','strict-origin-when-cross-origin');
 headers.set('Permissions-Policy','camera=(), microphone=(), payment=(), geolocation=(self)');
 if((headers.get('content-type')||'').includes('text/html')){
  headers.set('Content-Security-Policy-Report-Only',"default-src 'self'; img-src 'self' https: data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://www.clarity.ms https://static.cloudflareinsights.com; connect-src 'self' https: wss:; frame-src 'self' https:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
 }
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
async function renderPublicRequest({request,env,next}){
 const raw=new URL(request.url);
 // One-hop permanent migration, including www, locale aliases and trailing slashes.
 const legacy=splitLanguage(raw.pathname);
 if(legacy.route.toLowerCase()==='motos')return Response.redirect(SITE+localizedPath(legacy.lang,'alquiler')+raw.search,301);
 if(raw.hostname==='www.ometepetravel.com'){
  raw.protocol='https:';
  raw.hostname='ometepetravel.com';
  return Response.redirect(raw.toString(),301);
 }
 if(PASS_THROUGH.test(raw.pathname)||FILE_ASSET.test(raw.pathname)||/\.(?:svg|png|jpe?g|webp|avif|gif|ico|css|js|woff2?|ttf|pdf|xml|txt|json|webmanifest)$/i.test(raw.pathname))return next();
 const {lang,route}=splitLanguage(raw.pathname);
 if(raw.pathname==='/es'||raw.pathname.startsWith('/es/')){
  return Response.redirect(SITE+localizedPath('es',route)+raw.search,301);
 }
 const parts=route.split('/').filter(Boolean);
 const canonicalRoute=normalizePublicRoute(route);
 if(canonicalRoute!==route)return Response.redirect(SITE+localizedPath(lang,canonicalRoute)+raw.search,301);
 const alias=ROUTE_ALIASES[route];
 if(alias!==undefined)return Response.redirect(SITE+localizedPath(lang,alias)+raw.search,301);
 if(parts[0]==='actividad'&&parts.length===2){
  return Response.redirect(SITE+localizedPath(lang,'experiencia/'+parts[1])+raw.search,301);
 }
 const isStatic=STATIC_ROUTES.includes(route);
 const detail=parts.length===2?DETAILS[parts[0]]:null;
 const utility=UTILITY_ROUTES.has(route);
 if(!isStatic&&!detail&&!utility)return issue(404,({es:'Página no encontrada',en:'Page not found',de:'Seite nicht gefunden'})[lang],lang);
 if(raw.pathname!==localizedPath(lang,route)){
  return Response.redirect(SITE+localizedPath(lang,route)+raw.search,301);
 }
 // A draft page must be hidden from direct visits as well as the navigation.
 const managedSlug=Object.prototype.hasOwnProperty.call(PAGE_SLUG_BY_ROUTE,route)?PAGE_SLUG_BY_ROUTE[route]
  :parts[0]==='blog'?'blog':null;
 if(managedSlug){
  try{
   let visible=await catalogGet(env,'pages',{select:'slug',slug:'eq.'+managedSlug,status:'eq.published',limit:'1'});
   // The Blog is populated from blog_posts, while the page manager may not
   // have a separate `pages` row for it. A published post is enough to make
   // the public listing valid, including on direct URL loads.
   if(!visible.length&&managedSlug==='blog'){
    visible=await catalogGet(env,'blog_posts',{select:'id',status:'eq.published',limit:'1'});
   }
   if(!visible.length)return issue(404,({es:'Página no publicada',en:'Page not published',de:'Seite nicht veröffentlicht'})[lang],lang);
  }catch{return issue(503,'Contenido temporalmente no disponible',lang);}
 }
 if(utility){
  try {
   const source=await htmlAsset(env,request);
   const head='<title>'+esc(PRIVATE_TITLES[lang])+'</title><meta name="robots" content="noindex,follow">';
   return new Response(renderShell(source,{lang,head,body:''}),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  }catch{return issue(503,'Contenido temporalmente no disponible',lang);}
 }
 try {
  const source=await htmlAsset(env,request);
  if(isStatic){
   const info=pageInfo(route,lang),items=pageFaq(route,lang);
   if(!info)return next();
   const url=SITE+localizedPath(lang,route);
   const custom=await seoForRoute(env,route,lang);
   const meta=seoMetadata({title:info.title,description:info.description,image:DEFAULT_SOCIAL_IMAGE},custom.entry);
   const alternate=alternates(route,LANGS.filter(l=>!custom.excluded.includes(l)));
   const listing=await catalogListHtml({env,category:route,lang,load:catalogGet,isFuture:sameDayOrFuture});
   const timetable=route==='horario-barcos'?await timetableHtml(env,lang):'';
   const structured=[{'@type':'WebPage','@id':url+'#webpage',url,name:meta.title,description:meta.description,inLanguage:lang,
     isPartOf:{'@id':SITE+'/#website'},publisher:{'@id':SITE+'/#organization'}}];
   if(listing.schema)structured.push(listing.schema);
   if(items.length)structured.push({'@type':'FAQPage','@id':url+'#faq',inLanguage:lang,mainEntity:items.map(x=>({'@type':'Question',name:x.question,acceptedAnswer:{'@type':'Answer',text:x.answer}}))});
   const faqHTML=items.length?'<section aria-labelledby="seo-faq" class="seo-faq"><h2 id="seo-faq">'+esc(faqTitle(lang))+'</h2>'+items.map(x=>'<article><h3>'+esc(x.question)+'</h3><p>'+esc(x.answer)+'</p></article>').join('')+'</section>':'';
   const discovery=route===''?'<section class="seo-catalog"><h2>'+esc(({es:'Organiza tu visita',en:'Plan your visit',de:'Plane deinen Besuch'})[lang])+'</h2><ul>'+['hoteles','actividades','destinos','alquiler','horario-barcos','transporte-terrestre','guias'].map(key=>{const page=pageInfo(key,lang);return '<li><h3><a href="'+esc(SITE+localizedPath(lang,key))+'">'+esc(page.heading)+'</a></h3><p>'+esc(page.intro)+'</p></li>'}).join('')+'</ul></section>':'';
   const body='<main class="page white seo-static"><div class="head"><h1>'+esc(info.heading)+'</h1><p>'+esc(info.intro)+'</p></div>'+discovery+listing.markup+timetable+faqHTML+
    '<nav aria-label="Ometepe Travel"><a href="'+esc(SITE+localizedPath(lang,'hoteles'))+'">'+esc(pageInfo('hoteles',lang).heading)+'</a> · <a href="'+esc(SITE+localizedPath(lang,'horario-barcos'))+'">'+esc(pageInfo('horario-barcos',lang).heading)+'</a></nav></main>';
   const head=documentHead({url,lang,...meta,alternate,structured});
   return new Response(renderShell(source,{lang,head,body,preloadHero:route===''}),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public,max-age=300'}});
  }
  let slug;try{slug=decodeURIComponent(parts[1]);}catch{return issue(404,'Contenido no disponible',lang);}
  if(!slug||slug.includes('/')||slug.length>400)return issue(404,'Contenido no disponible',lang);
  const columns=['id','slug',detail.name,detail.desc,detail.image,...detail.extra];
  const query={select:[...new Set(columns)].join(','),slug:'ilike.'+slug,limit:'1'};
  query[detail.table==='blog_posts'?'status':'active']=detail.table==='blog_posts'?'eq.published':'eq.true';
  const rows=await catalogGet(env,detail.table,query),row=rows[0];
  if(!row || (detail.table==='accommodations'&&row.archived_at) ||
    (detail.table==='events'&&!sameDayOrFuture(row.ends_at||row.starts_at)))return issue(404,'Contenido no disponible',lang);
  const translations=await catalogGet(env,'content_translations',{select:'lang,title,description,body',entity_type:'eq.'+detail.table,entity_id:'eq.'+row.id,active:'eq.true'});
  const current=lang==='es'?null:translations.find(x=>x.lang===lang);
  if(lang!=='es'&&!current)return Response.redirect(SITE+localizedPath('es',route),302);
  const custom=await seoForRoute(env,route,lang);
  const alternate=alternates(route,['es',...translations.map(x=>x.lang)].filter(l=>!custom.excluded.includes(l)));
  const url=SITE+localizedPath(lang,route);
  const detailText={name:textOnly(current?.title||row[detail.name]),description:textOnly(current?.description||row[detail.desc]||'')};
  const localizedMeta=['hotel','moto','experiencia'].includes(parts[0])?detailSeoMeta(parts[0],detailText,lang):null;
  const title=localizedMeta?.title||detailText.name+' | Ometepe Travel';
  const description=localizedMeta?.description||detailText.description.slice(0,155);
  let image=SITE+'/RO.png';
  try{const candidate=new URL(row[detail.image]||image,SITE);if(candidate.protocol==='https:')image=candidate.href;}catch{}
  const bodyText=fullArticle(row,detail,current);
  const articleTypes=new Set(['Article','BlogPosting']);
  const structured=[{'@type':detail.type,'@id':url+'#content',name:textOnly(current?.title||row[detail.name]),headline:articleTypes.has(detail.type)?textOnly(current?.title||row[detail.name]):undefined,
   description,url,image,inLanguage:lang,
   ...(row.updated_at?{dateModified:row.updated_at}:{}),
   ...(row.published_at?{datePublished:row.published_at}:{}),
   ...(row.author_name?{author:row.author_name==='Reserva Ometepe'?{'@type':'Organization',name:'Ometepe Travel'}:{'@type':'Person',name:row.author_name}}:{}),
   ...(detail.type==='Event'&&row.starts_at?{startDate:row.starts_at,...(row.ends_at?{endDate:row.ends_at}:{})}:{})},
   breadcrumb(route,lang,textOnly(current?.title||row[detail.name]))];
  const languageLink=localizedPath(lang,PARENT_ROUTE[parts[0]]);
  const longContent=bodyText?'<section class="seo-editorial"><h2>'+esc(({es:'Información detallada',en:'Detailed information',de:'Ausführliche Informationen'})[lang])+'</h2>'+articleHtml(bodyText)+'</section>':'';
  const body='<main class="page white seo-detail"><nav><a href="'+esc(languageLink)+'">'+esc(pageInfo(PARENT_ROUTE[parts[0]],lang)?.heading||'Ometepe Travel')+'</a></nav><article><h1>'+esc(textOnly(current?.title||row[detail.name]))+'</h1>'+
   (row.updated_at?'<p><small>'+esc(({es:'Última actualización',en:'Last updated',de:'Zuletzt aktualisiert'})[lang])+': '+esc(String(row.updated_at).slice(0,10))+'</small></p>':'')+
   '<p>'+esc(description)+'</p><figure><img src="'+esc(image)+'" alt="'+esc(textOnly(current?.title||row[detail.name]))+'" loading="lazy" style="max-width:100%;height:auto"></figure>'+longContent+
   '</article><p><a href="'+esc(languageLink)+'">'+esc(({es:'Ver más opciones',en:'Explore more options',de:'Weitere Angebote'})[lang])+'</a></p></main>';
  const meta=seoMetadata({title,description,image},custom.entry);
  const head=documentHead({url,lang,...meta,alternate,structured});
  return new Response(renderShell(source,{lang,head,body}),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public,max-age=180'}});
 } catch {
  return issue(503,'Contenido temporalmente no disponible',lang);
 }
}

