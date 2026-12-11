const SITE = 'https://ometepetravel.com';
const STATIC = ['','hoteles','horario-barcos','motos','transporte-terrestre','actividades','guias','destinos','eventos-y-promociones','blog','contacto'];
const CATALOG = [
 ['accommodations','hotel','active=eq.true'],
 ['motorcycles','moto','active=eq.true'],
 ['experiences','experiencia','active=eq.true'],
 ['destinations','destino','active=eq.true'],
 ['travel_guides','guia','active=eq.true'],
 ['blog_posts','blog','status=eq.published'],
 ['events','evento','active=eq.true']
];
const xml = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export async function onRequestGet({env}) {
 const base=env.VITE_SUPABASE_URL;
 const key=env.VITE_SUPABASE_ANON_KEY;
 if(!base||!key) return new Response('Sitemap temporarily unavailable',{status:503,headers:{'Retry-After':'300'}});
 try {
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Managua',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const groups=await Promise.all(CATALOG.map(async ([table,route,filter])=>{
 const paths=[];
 for(let offset=0;;offset+=500){
 const fields=table==='events'?'slug,starts_at,ends_at':'slug';
 const url=new URL('/rest/v1/'+table,base);
 url.search='select='+fields+'&'+filter+'&order=slug.asc&limit=500&offset='+offset;
 const res=await fetch(url,{headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})}});
 if(!res.ok)throw Error('Catalog unavailable');
 const rows=await res.json();
 for(const row of rows){
 if(!row.slug||typeof row.slug!=='string'||row.slug.includes('/'))continue;
 if(table==='events'&&(row.ends_at||row.starts_at)&&new Intl.DateTimeFormat('en-CA',{timeZone:'America/Managua',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(row.ends_at||row.starts_at))<today)continue;
 paths.push(route+'/'+encodeURIComponent(row.slug));
 }
 if(rows.length<500)break;
 }
 return paths;
 }));
 const paths=[...new Set([...STATIC,...groups.flat()])];
 return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+paths.map(p=>'<url><loc>'+xml(SITE+'/'+p)+'</loc></url>').join('\n')+'\n</urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300'}});
 }catch{return new Response('Sitemap temporarily unavailable',{status:503,headers:{'Retry-After':'300'}});}
}
