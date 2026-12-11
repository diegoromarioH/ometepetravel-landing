const SITE='https://ometepetravel.com';
const groups=[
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
export async function onRequestGet({env,request}){
 const base=env.VITE_SUPABASE_URL,key=env.VITE_SUPABASE_ANON_KEY;
 if(!base||!key)return new Response('Catálogo temporalmente no disponible',{status:503,headers:{'Retry-After':'300'}});
 try{
 const sections=await Promise.all(groups.map(async ([label,table,route,name,desc,state])=>{
 const lines=[];
 for(let offset=0;;offset+=500){
 const api=new URL('/rest/v1/'+table,base);
 api.searchParams.set('select',['slug',name,desc,...(table==='events'?['starts_at','ends_at']:[])].join(','));
 api.searchParams.set(state==='published'?'status':'active',state==='published'?'eq.published':'eq.true');
 api.searchParams.set('order','slug.asc');api.searchParams.set('limit','500');api.searchParams.set('offset',String(offset));
 const res=await fetch(api,{headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})}});
 if(!res.ok)throw Error('Catalog unavailable');
 const rows=await res.json();
 for(const row of rows){
 if(typeof row.slug!=='string'||!row.slug||row.slug.includes('/')||!clean(row[name]))continue;
 if(table==='events'&&(row.ends_at||row.starts_at)&&day(row.ends_at||row.starts_at)<day(Date.now()))continue;
 lines.push('- ['+clean(row[name])+']('+SITE+'/'+route+'/'+encodeURIComponent(row.slug)+'): '+clean(row[desc]).slice(0,240));
 }
 if(rows.length<500)break;
 }
 return lines.length?'## '+label+'\n\n'+lines.join('\n'):'';
 }));
 const fallback=await env.ASSETS.fetch(new Request(new URL('/llms.txt',request.url)));
 if(!fallback.ok)throw Error('Base directory unavailable');
 const body=(await fallback.text()).trim()+'\n\n'+sections.filter(Boolean).join('\n\n')+'\n';
 return new Response(body,{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=300'}});
 }catch{return new Response('Catálogo temporalmente no disponible',{status:503,headers:{'Retry-After':'300','Cache-Control':'no-store'}});}
}
