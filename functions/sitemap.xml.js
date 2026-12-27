import {publicCatalogConfig} from '../src/content/publicCatalogConfig.js';
import {SITE,LANGS,STATIC_ROUTES,DETAIL_ROUTES,localizedPath} from '../src/content/seoContent.js';
import {seoTarget} from '../src/content/seoOverrides.js';
import {PAGE_SLUG_BY_ROUTE} from '../src/content/publicPageVisibility.js';
const CATALOG=Object.entries(DETAIL_ROUTES).map(([route,table])=>({route,table}));
const xml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const day=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Managua',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d));
async function getRows(env,table,select,filters={}) {
 const {url:base,key}=publicCatalogConfig(env);
 if(!base||!key)throw Error('No public Supabase connection');
 const all=[];
 for(let offset=0;offset<20000;offset+=500){
  const url=new URL('/rest/v1/'+table,base);
  for(const [k,v] of Object.entries({select,...filters,order:table==='content_translations'?'entity_id.asc':table==='seo_entries'?'target_slug.asc':'slug.asc',limit:'500',offset:String(offset)}))url.searchParams.set(k,v);
  const res=await fetch(url,{headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})}});
  if(!res.ok)throw Error('Catalog unavailable');
  const rows=await res.json();
  all.push(...rows);if(rows.length<500)break;
 }
 return all;
}
const alternates=(route,languages)=>languages.map(lang=>({lang,url:SITE+localizedPath(lang,route)}));
const latestDay=(...values)=>{
 const stamps=values.map(v=>v?Date.parse(v):NaN).filter(Number.isFinite);
 return stamps.length?new Date(Math.max(...stamps)).toISOString().slice(0,10):null;
};
function linkTags(items){
 if(items.length===1)return '';
 const full=[...items,{lang:'x-default',url:items.find(a=>a.lang==='es')?.url||items[0].url}];
 return full.map(a=>'<xhtml:link rel="alternate" hreflang="'+xml(a.lang)+'" href="'+xml(a.url)+'"/>').join('');
}
export async function onRequestGet({env}){
 try {
  const publishedPages=new Set((await getRows(env,'pages','slug',{status:'eq.published'})).map(row=>row.slug));
  const translations=await getRows(env,'content_translations','entity_type,entity_id,lang,updated_at',{active:'eq.true'});
  const translationMap=new Map();
  for(const row of translations){
   const key=row.entity_type+':'+row.entity_id;
   if(!translationMap.has(key))translationMap.set(key,new Map());
   if(LANGS.includes(row.lang))translationMap.get(key).set(row.lang,row.updated_at);
  }
  const noindex=await getRows(env,'seo_entries','target_type,target_slug,language,robots,updated_at',{active:'eq.true'});
  const seoDates=new Map(noindex.map(row=>[
   row.target_type+':'+row.target_slug+':'+row.language,
   row.updated_at
  ]));
  const blocked=new Set(noindex.filter(row=>/noindex/i.test(row.robots||''))
   .map(row=>row.target_type+':'+row.target_slug+':'+row.language));
  const urls=[];
  function add(route,languages,updatedAt=null){
   const variants=alternates(route,languages.filter(lang=>{
    const target=seoTarget(route,lang);
    return target&&!blocked.has(target.target_type+':'+target.target_slug+':'+target.language);
   }));
   if(!variants.length)return;
   for(const a of variants){
    const target=seoTarget(route,a.lang);
    const metaDate=target?seoDates.get(target.target_type+':'+target.target_slug+':'+target.language):null;
    const timestamp=latestDay(typeof updatedAt==='function'?updatedAt(a.lang):updatedAt,metaDate);
    urls.push('<url><loc>'+xml(a.url)+'</loc>'+(timestamp?'<lastmod>'+timestamp+'</lastmod>':'')+linkTags(variants)+'</url>');
   }
  }
  for(const route of STATIC_ROUTES){
   const managed=PAGE_SLUG_BY_ROUTE[route];
   if(managed&&!publishedPages.has(managed))continue;
   add(route,LANGS);
  }
  const results=await Promise.all(CATALOG.map(async ({route,table})=>{
   const fields=table==='events'?'id,slug,starts_at,ends_at,updated_at':'id,slug,updated_at';
   const filters=table==='blog_posts'?{status:'eq.published'}:{active:'eq.true'};
   if(table==='accommodations')filters.archived_at='is.null';
   return {route,table,rows:await getRows(env,table,fields,filters)};
  }));
  const now=day(Date.now());
  for(const {route,table,rows} of results){
   if(route==='blog'&&!publishedPages.has('blog'))continue;
   for(const row of rows){
    if(!row.slug||typeof row.slug!=='string'||row.slug.includes('/'))continue;
    if(table==='events'&&(row.ends_at||row.starts_at)&&day(row.ends_at||row.starts_at)<now)continue;
    const t=translationMap.get(table+':'+row.id)||new Map();
    const langs=['es',...t.keys()];
    add(route+'/'+encodeURIComponent(row.slug),langs,lang=>latestDay(row.updated_at,t.get(lang)));
   }
  }
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+urls.join('\n')+'\n</urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public,max-age=300'}});
 }catch{
  return new Response('Sitemap temporarily unavailable',{status:503,headers:{'Cache-Control':'no-store','Retry-After':'300'}});
 }
}

