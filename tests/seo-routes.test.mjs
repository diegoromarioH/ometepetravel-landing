import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {SITE,STATIC_ROUTES,LANGS,pageInfo,pageFaq,localizedPath,splitLanguage} from '../src/content/seoContent.js';
import {onRequestGet as routeHandler} from '../functions/[[path]].js';
import {onRequestGet as sitemapHandler} from '../functions/sitemap.xml.js';
import {renderEditorialHTML} from '../src/content/editorial.js';
import {seoMetadata,seoTarget} from '../src/content/seoOverrides.js';

const hotel={id:'11111111-1111-4111-8111-111111111111',slug:'congos-lodge',name:'Congos Lodge',
 description:'Alojamiento en Ometepe con disponibilidad sujeta a confirmación.',
 main_image_url:'https://example.com/lodge.jpg',active:true,archived_at:null,updated_at:'2026-12-01T00:00:00Z'};
const blog={id:'22222222-2222-4222-8222-222222222222',slug:'llegar-ometepe',title:'Cómo llegar a Ometepe',
 excerpt:'Planificación del viaje por barco.',cover_image_url:'https://example.com/blog.jpg',
 content_html:'<h2>Antes de viajar</h2><p>Confirma el horario con el operador.</p><p>Consulta las condiciones del lago.</p>',
 content:[],author_name:'Ometepe Travel',published_at:'2026-11-01T00:00:00Z',updated_at:'2026-12-01T00:00:00Z',status:'published'};
const translation={entity_type:'accommodations',entity_id:hotel.id,lang:'en',title:'Congos Lodge on Ometepe',
 description:'Stay on Ometepe Island with availability subject to confirmation by the property.',
 body:'Property facilities and booking details are confirmed by the host.',active:true};
const template='<!doctype html><html lang="es"><head><title>Original</title><meta name="description" content="original"><link rel="canonical" href="https://ometepetravel.com/"></head><body><div id="root"></div></body></html>';
const env={VITE_SUPABASE_URL:'https://sample.supabase.co',VITE_SUPABASE_ANON_KEY:'sample-publishable',
 ASSETS:{fetch:async()=>new Response(template,{status:200,headers:{'Content-Type':'text/html'}})}};
const originalFetch=globalThis.fetch;
let seoOverrides=[];
let publishedBlog=true;
function fakeFetch(url) {
 const u=new URL(url);
 const table=u.pathname.split('/').pop();
 if(table==='seo_entries'){
  const field=(k)=>u.searchParams.get(k)?.replace(/^eq\./,'');
  return Promise.resolve(Response.json(seoOverrides.filter(x=>x.active&&(!field('target_type')||x.target_type===field('target_type'))&&(!field('target_slug')||x.target_slug===field('target_slug'))&&(!field('language')||x.language===field('language')))));
 }

 if(table==='pages'){
  const slug=(u.searchParams.get('slug')||'').replace(/^eq\./,'');
  const allowed=['inicio','alojamientos','experiencias','horarios',...(publishedBlog?['blog']:[])];
  return Promise.resolve(Response.json(allowed.filter(x=>!slug||x===slug).map(x=>({slug:x,status:'published'}))));
 }
 if(table==='destinations')return Promise.resolve(Response.json([{id:'33333333-3333-4333-8333-333333333333',slug:'centro-puma',name:'Centro PUMA',description:'Un lugar para explorar en Ometepe.',main_image_url:null,active:true,short_description:null,updated_at:'2026-12-01T00:00:00Z'}]));
 if(table==='content_translations'){
  const selected=u.searchParams.get('select')||'';
  return Promise.resolve(Response.json(selected.includes('entity_type')?[translation]:(u.searchParams.get('entity_id')==='eq.'+hotel.id || (u.searchParams.get('entity_type')==='eq.accommodations'&&u.searchParams.get('lang')==='eq.en'))?[translation]:[]));
 }
 if(table==='accommodations'){
  const rows=u.searchParams.get('slug')?[hotel]:[hotel];
  return Promise.resolve(Response.json(rows));
 }
 if(table==='blog_posts')return Promise.resolve(Response.json([blog]));
 return Promise.resolve(Response.json([]));
}
const invoke=async path=>routeHandler({request:new Request(SITE+path),env,next:async()=>new Response('FALLTHROUGH')});
test('locales, static HTML, FAQ, page schemas and published translated catalog',async t=>{
 globalThis.fetch=fakeFetch;
 try{
  await t.test('www hostname permanently redirects to one canonical domain without dropping query',async()=>{
   const response=await routeHandler({
    request:new Request('https://www.ometepetravel.com/en/hoteles?utm_source=test'),
    env,next:async()=>new Response('FALLTHROUGH')
   });
   assert.equal(response.status,301);
   assert.equal(response.headers.get('location'),'https://ometepetravel.com/en/hoteles?utm_source=test');
   const root=await routeHandler({
    request:new Request('https://www.ometepetravel.com/'),env,next:async()=>new Response('FALLTHROUGH')
   });
   assert.equal(root.status,301);
   assert.equal(root.headers.get('location'),'https://ometepetravel.com/');
  });
  await t.test('missing route returns a real 404 instead of SPA HTTP 200',async()=>{
   const res=await invoke('/not-a-real-page');
   assert.equal(res.status,404);
   assert.match(await res.text(),/noindex,nofollow/);
  });
  await t.test('language 301 redirects, canonical aliases, and trailing slashes are permanent',async()=>{
   const scenarios=[
    ['/es/hoteles','/hoteles'],
    ['/motos','/alquiler'],['/en/motos','/en/alquiler'],['/de/motos/','/de/alquiler'],['/es/motos','/alquiler'],
    ['/en/hoteles/','/en/hoteles'],
    ['/de/inicio','/de'],
    ['/experiencias','/actividades'],
    ['/en/actividad/kayak','/en/experiencia/kayak']
   ];
   for(const [path,destination] of scenarios){
    const r=await invoke(path);
    assert.equal(r.status,301,path);
    assert.equal(r.headers.get('location'),SITE+destination,path);
   }
  });
  await t.test('rental migration preserves queries, canonical alternates, sitemap and legacy SEO editor records',async()=>{
   const redirect=await routeHandler({request:new Request('https://www.ometepetravel.com/en/motos/?utm_source=legacy'),env,next:()=>new Response('unexpected')});
   assert.equal(redirect.status,301);
   assert.equal(redirect.headers.get('location'),SITE+'/en/alquiler?utm_source=legacy');
   for(const lang of LANGS){
    const route=localizedPath(lang,'alquiler');
    const response=await invoke(route);
    assert.equal(response.status,200,route);
    const html=await response.text();
    assert.ok(html.includes('rel="canonical" href="'+SITE+route+'"'));
    assert.ok(html.includes('href="'+SITE+localizedPath('en','alquiler')+'"'));
    assert.deepEqual(seoTarget('alquiler',lang),{target_type:'page',target_slug:'/motos',language:lang});
   }
   const xml=await (await sitemapHandler({env})).text();
   for(const lang of LANGS){assert.ok(xml.includes('<loc>'+SITE+localizedPath(lang,'alquiler')+'</loc>'));assert.ok(!xml.includes('<loc>'+SITE+localizedPath(lang,'motos')+'</loc>'));}
  });
  await t.test('booking and account pages are accessible but noindex',async()=>{
   for(const route of ['/reservar','/en/reservar','/mis-viajes','/de/privacidad']){
    const res=await invoke(route);
    assert.equal(res.status,200,route);
    const html=await res.text();
    assert.ok(html.includes('noindex,follow'),route);
    assert.ok(!html.includes('hreflang='),route);
   }
  });
  await t.test('static assets keep their original delivery routes',async()=>{
   for(const route of ['/robots.txt','/sitemap.xml','/optimized/ometepe-hero-960.webp','/assets/index-abc.js']){
    const res=await invoke(route);
    assert.equal(res.status,200);
    assert.equal(await res.text(),'FALLTHROUGH');
   }
  });
  await t.test('draft page returns 404 and is excluded from the published sitemap',async()=>{
   publishedBlog=false;
   try{
    const hidden=await invoke('/blog');
    assert.equal(hidden.status,404);
    const hiddenPost=await invoke('/blog/llegar-ometepe');
    assert.equal(hiddenPost.status,404);
    const xml=await (await sitemapHandler({env})).text();
    assert.ok(!xml.includes('<loc>'+SITE+'/blog</loc>'));
    assert.ok(!xml.includes('<loc>'+SITE+'/blog/llegar-ometepe</loc>'));
   }finally{publishedBlog=true}
  });
  await t.test('plural destinations and uppercase slugs canonicalize before catalog loading',async()=>{
   for(const [path,target] of [
    ['/destinos/centro-PUMA','/destino/centro-puma'],
    ['/destino/CENTRO-PUMA','/destino/centro-puma'],
    ['/en/destinos/centro-puma','/en/destino/centro-puma']]){
    const r=await invoke(path);
    assert.equal(r.status,301,path);
    assert.equal(r.headers.get('location'),SITE+target);
   }
   const canonical=await invoke('/destino/centro-puma');
   assert.equal(canonical.status,200);
   assert.ok((await canonical.text()).includes('Centro PUMA'));
  });
  await t.test('static ES/EN/DE routes provide metadata and reciprocal alternate URLs',async()=>{
   for(const lang of LANGS){
    const path=localizedPath(lang,'hoteles');
    const res=await invoke(path);
    assert.equal(res.status,200);
    const html=await res.text();
    assert.match(html,new RegExp('<html lang="'+lang+'"'));
    assert.ok(html.includes('hreflang="x-default"'));
    assert.ok(html.includes('hreflang="en"'));
    assert.ok(html.includes('hreflang="de"'));
    assert.ok(html.includes(pageInfo('hoteles',lang).heading));
    assert.ok(html.includes(pageFaq('hoteles',lang)[0].question));
    assert.ok(html.includes('"@type":"FAQPage"'));
    assert.ok(html.includes('rel="canonical" href="'+SITE+path+'"'));
   }
  });
  await t.test('all language homes have a real social image, useful crawl links and public security headers',async()=>{
   for(const lang of LANGS){
    const response=await invoke(localizedPath(lang,''));
    assert.equal(response.status,200);
    assert.match(response.headers.get('strict-transport-security'),/max-age=31536000/);
    assert.equal(response.headers.get('x-content-type-options'),'nosniff');
    assert.match(response.headers.get('content-security-policy-report-only'),/object-src 'none'/);
    const html=await response.text();
    assert.ok(html.includes(SITE+'/optimized/ometepe-share.jpg'));
    assert.ok(html.includes('class="ot-startup-hero" aria-hidden="true"'));
    assert.ok(html.includes('html.ot-home-starting #root>:is(.seo-static,.seo-detail){display:none}'));
    assert.ok(html.includes('class="page white seo-static"'));
    assert.ok(html.includes("classList.remove('ot-home-starting')"));
    assert.ok(html.includes('og:image:width" content="1200"'));
    assert.ok(html.includes('href="'+SITE+localizedPath(lang,'destinos')+'"'));
    assert.ok(html.includes('href="'+SITE+localizedPath(lang,'actividades')+'"'));
   }
  });
  await t.test('all public shell types hide only the fallback during startup',async()=>{
   for(const lang of LANGS){
    for(const path of ['hoteles',...(lang==='de'?[]:['hotel/congos-lodge']),'reservar','privacidad']){
     const response=await invoke(localizedPath(lang,path));
     assert.equal(response.status,200,path);
     const html=await response.text();
     assert.ok(html.includes('class="ot-startup-page" aria-hidden="true"'),path);
     assert.ok(html.includes('html.ot-home-starting #root>:is(.seo-static,.seo-detail){display:none}'),path);
     assert.ok(html.includes("root.classList.remove('ot-home-starting')"),path);
     assert.ok(html.includes("root.classList.add('ot-home-starting')"),path);
     if(path==='hoteles')assert.ok(html.includes('class="page white seo-static"'),path);
     if(path.startsWith('hotel/'))assert.ok(html.includes('class="page white seo-detail"'),path);
    }
   }
  });
  await t.test('third-party module failures never reveal the SEO fallback',async()=>{
   const html=await (await invoke('/hoteles')).text();
   const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(code=>code.includes("root.classList.add('ot-home-starting')"));
   assert.ok(script);
   const classes=new Set(),handlers={};
   vm.runInNewContext(script,{URL,location:{href:SITE+'/hoteles',origin:SITE},document:{documentElement:{classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)}}},window:{addEventListener:(name,fn)=>handlers[name]=fn,setTimeout:()=>{}}});
   assert.ok(classes.has('ot-home-starting'));
   handlers.error({target:{tagName:'SCRIPT',type:'module',src:'https://static.cloudflareinsights.com/beacon.min.js'}});
   assert.ok(classes.has('ot-home-starting'));
   handlers.error({target:{tagName:'SCRIPT',type:'module',src:SITE+'/assets/index-example.js'}});
   assert.ok(!classes.has('ot-home-starting'));
  });
  await t.test('category HTML includes live catalog items and translated source links',async()=>{
   const en=await invoke('/en/hoteles');
   assert.equal(en.status,200);
   const enHtml=await en.text();
   assert.ok(enHtml.includes('Published listings'));
   assert.ok(enHtml.includes('Congos Lodge on Ometepe'));
   assert.ok(enHtml.includes('href="https://ometepetravel.com/en/hotel/congos-lodge"'));
   assert.ok(enHtml.includes('"@type":"ItemList"'));
   const es=await invoke('/hoteles');
   const esHtml=await es.text();
   assert.ok(esHtml.includes('href="https://ometepetravel.com/hotel/congos-lodge"'));
   assert.ok(esHtml.includes('Congos Lodge'));
  });
  await t.test('published SEO overrides change HTML and noindex removes one sitemap language version',async()=>{
   seoOverrides=[{
    target_type:'page',target_slug:'/hoteles',language:'es',active:true,
    title:'Hoteles en Ometepe | Meta administrada',
    description:'Descripción de hoteles editada desde el panel de operaciones con información del catálogo.',
    og_title:'Publicar en Ometepe Travel',og_description:'Imagen y descripción para compartir.',
    og_image:'https://example.com/og.jpg',robots:'noindex,follow'
   }];
   try {
    const response=await invoke('/hoteles');
    assert.equal(response.status,200);
    const html=await response.text();
    assert.ok(html.includes('<title>Hoteles en Ometepe | Meta administrada</title>'));
    assert.ok(html.includes('content="noindex,follow"'));
    assert.ok(html.includes('content="Publicar en Ometepe Travel"'));
    assert.ok(html.includes('https://example.com/og.jpg'));
    assert.ok(!html.includes('hreflang="es" href="'+SITE+'/hoteles"'));
    const sitemap=await sitemapHandler({env});
    const xml=await sitemap.text();
    assert.ok(!xml.includes('<loc>'+SITE+'/hoteles</loc>'));
    assert.ok(xml.includes('<loc>'+SITE+'/en/hoteles</loc>'));
    assert.ok(xml.includes('<loc>'+SITE+'/de/hoteles</loc>'));
   }finally{seoOverrides=[];}
  });
  await t.test('translated detail has self canonical and full Spanish English alternates',async()=>{
   const res=await invoke('/en/hotel/congos-lodge');
   assert.equal(res.status,200);
   const html=await res.text();
   assert.ok(html.includes(translation.title));
   assert.ok(html.includes('rel="canonical" href="'+SITE+'/en/hotel/congos-lodge"'));
   assert.ok(html.includes('hreflang="es"'));
   assert.ok(html.includes('hreflang="en"'));
   assert.ok(!html.includes('hreflang="de"'));
  });
  await t.test('missing German translation does not create a duplicate indexed page',async()=>{
   const res=await invoke('/de/hotel/congos-lodge');
   assert.equal(res.status,302);
   assert.equal(res.headers.get('location'),SITE+'/hotel/congos-lodge');
  });
  await t.test('long-form blog content is present in first HTML response',async()=>{
   const res=await invoke('/blog/llegar-ometepe');
   assert.equal(res.status,200);
   const html=await res.text();
   assert.ok(html.includes('Antes de viajar'));
   assert.ok(html.includes('<h2>Antes de viajar</h2>'));
   assert.ok(html.includes('Confirma el horario con el operador.'));
   assert.ok(html.includes('Consulta las condiciones del lago.'));
   assert.ok(html.includes('"@type":"BlogPosting"'));
  });
  await t.test('sitemap lists all localized static pages but only published translations',async()=>{
   const res=await sitemapHandler({env});
   assert.equal(res.status,200);
   const text=await res.text();
   assert.equal((text.match(/<loc>/g)||[]).length,STATIC_ROUTES.length*LANGS.length+2+1+1);
   assert.ok(text.includes(SITE+'/en/hotel/congos-lodge'));
   assert.ok(!text.includes(SITE+'/de/hotel/congos-lodge'));
   assert.ok(text.includes('xmlns:xhtml='));
   assert.ok(text.includes('hreflang="x-default"'));
   assert.ok(text.includes('<lastmod>2026-12-01</lastmod>'));
  });
  await t.test('canonical language paths have no duplicate slashes',()=>{
   assert.deepEqual(splitLanguage('/en/hoteles'),{lang:'en',route:'hoteles'});
   assert.equal(localizedPath('es','/hoteles/'),'/hoteles');
   assert.equal(localizedPath('de','/hotel/congos-lodge/'),'/de/hotel/congos-lodge');
  });
 }finally{globalThis.fetch=originalFetch;}
});

test('SEO target identification and canonical fallback',()=>{
 assert.deepEqual(seoTarget('hotel/congos-lodge','en'),{target_type:'hotel',target_slug:'congos-lodge',language:'en'});
 assert.deepEqual(seoTarget('','es'),{target_type:'page',target_slug:'/',language:'es'});
 assert.equal(seoTarget('api/something','es'),null);
 const meta=seoMetadata({title:'Original',description:'Original description',image:SITE+'/RO.png'},{
  active:true,title:'Cambiado',description:'Nueva descripción',robots:'noindex,follow',og_image:'javascript:alert(1)'
 });
 assert.equal(meta.title,'Cambiado');
 assert.equal(meta.image,SITE+'/RO.png');
 assert.equal(meta.robots,'noindex,follow');
});
test('editorial Markdown headings and lists render as escaped semantic HTML',()=>{
 const html=renderEditorialHTML('## ¿Cómo llegar?\n\n- Primer paso\n- <script>alert(1)</script>\n\n### Más información\n\nVerifica los horarios.');
 assert.ok(html.includes('<h2>¿Cómo llegar?</h2>'));
 assert.ok(html.includes('<ul><li>Primer paso</li>'));
 assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
 assert.ok(html.includes('<h3>Más información</h3>'));
 assert.ok(!html.includes('<script>'));
});

