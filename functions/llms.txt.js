import {SITE,LANGS,STATIC_ROUTES,pageInfo,localizedPath} from '../src/content/seoContent.js';
const GROUPS=[
 ['Alojamientos','accommodations','hotel','name','description','active'],
 ['Motos','motorcycles','moto','name','description','active'],
 ['Experiencias','experiences','experiencia','name','description','active'],
 ['Destinos','destinations','destino','name','short_description','active'],
 ['Guías','travel_guides','guia','title','description','active'],
 ['Blog','blog_posts','blog','title','excerpt','published'],
 ['Eventos vigentes','events','evento','title','description','active']
];
const clean=s=>String(s??'').replace(/<[^>]*>/g,' ').replace(/[\r\n\t]+/g,' ').replace(/\s+/g,' ').trim().replace(/[\[\]\\]/g,'');
const day=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Managua',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d));
async function rows(env,table,select,filters={}){
 const all=[],base=env.VITE_SUPABASE_URL,key=env.VITE_SUPABASE_ANON_KEY;
 if(!base||!key)throw Error('No catalog credentials');
 for(let offset=0;offset<20000;offset+=500){
  const url=new URL('/rest/v1/'+table,base);
  for(const [k,v] of Object.entries({select,...filters,limit:'500',offset:String(offset)}))url.searchParams.set(k,v);
  const response=await fetch(url,{headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})}});
  if(!response.ok)throw Error('Catalog unavailable');
  const batch=await response.json();all.push(...batch);if(batch.length<500)break;
 }
 return all;
}
export async function onRequestGet({env,request}){
 try{
  const translations=await rows(env,'content_translations','entity_type,entity_id,lang,title,description',{active:'eq.true'});
  const available=new Map();
  for(const row of translations){
   const key=row.entity_type+':'+row.entity_id;
   if(!available.has(key))available.set(key,[]);
   available.get(key).push(row);
  }
  const sections=await Promise.all(GROUPS.map(async([label,table,route,name,desc,state])=>{
   const fields=['id','slug',name,desc,...(table==='events'?['starts_at','ends_at']:[]),...(table==='accommodations'?['archived_at']:[])];
   const filters=state==='published'?{status:'eq.published'}:{active:'eq.true'};
   if(table==='accommodations')filters.archived_at='is.null';
   const records=await rows(env,table,fields.join(','),filters);
   const lines=[];
   for(const item of records){
    if(typeof item.slug!=='string'||!item.slug||item.slug.includes('/'))continue;
    if(table==='events'&&(item.ends_at||item.starts_at)&&day(item.ends_at||item.starts_at)<day(Date.now()))continue;
    const title=clean(item[name]);
    if(!title)continue;
    const url=SITE+'/'+route+'/'+encodeURIComponent(item.slug);
    lines.push('- ['+title+']('+url+'): '+clean(item[desc]).slice(0,240));
    const translated=available.get(table+':'+item.id)||[];
    for(const tr of translated){
     if(!['en','de'].includes(tr.lang))continue;
     lines.push('  - '+tr.lang.toUpperCase()+': ['+clean(tr.title)+']('+SITE+localizedPath(tr.lang,route+'/'+encodeURIComponent(item.slug))+') — '+clean(tr.description).slice(0,200));
    }
   }
   return lines.length?'## '+label+'\n\n'+lines.join('\n'):'';
  }));
  const heading=['# Ometepe Travel — catálogo público','',
   '> Información de Ometepe, Nicaragua. Las tarifas, disponibilidad, horarios y condiciones deben verificarse con los respectivos operadores.',
   '',
   '## Idiomas y páginas generales',''];
  for(const route of STATIC_ROUTES){
   const label=pageInfo(route,'es')?.heading||'Ometepe Travel';
   heading.push('- '+clean(label)+': '+LANGS.map(l=>'['+l.toUpperCase()+']('+SITE+localizedPath(l,route)+')').join(' | '));
  }
  const assets=await env.ASSETS.fetch(new Request(new URL('/llms.txt',request.url)));
  const base=assets.ok?(await assets.text()).trim():'';
  const output=[heading.join('\n'),base?'## Referencia de navegación\n\n'+base:'',...sections.filter(Boolean)].join('\n\n')+'\n';
  return new Response(output,{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public,max-age=300'}});
 }catch{
  return new Response('Catalog temporarily unavailable',{status:503,headers:{'Cache-Control':'no-store','Retry-After':'300'}});
 }
}
