const SITE='https://ometepetravel.com';
const routes={
 hotel:['accommodations','name','description','main_image_url','LodgingBusiness','hoteles','active'],
 moto:['motorcycles','name','description','main_image_url','Product','motos','active'],
 experiencia:['experiences','name','description','main_image_url','TouristTrip','actividades','active'],
 destino:['destinations','name','description','main_image_url','TouristAttraction','destinos','active'],
 guia:['travel_guides','title','description','main_image_url','Article','guias','active'],
 blog:['blog_posts','title','excerpt','cover_image_url','BlogPosting','blog','published'],
 evento:['events','title','description','main_image_url','Event','eventos-y-promociones','active']
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plain=s=>String(s??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
function errorPage(status,message,parent=''){
 return new Response('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="robots" content="noindex"><title>'+esc(message)+'</title><main><h1>'+esc(message)+'</h1><a href="/'+esc(parent)+'">Volver a Ometepe Travel</a></main></html>',{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',...(status===503?{'Retry-After':'60'}:{})}});
}
export async function onRequestGet(context){
 const {request,env,next}=context;
 const path=new URL(request.url).pathname;
 const parts=path.split('/').filter(Boolean);
 if(parts.length!==2||!Object.hasOwn(routes,parts[0]))return next();
 const [table,name,desc,img,type,parent,state]=routes[parts[0]];
 let slug;try{slug=decodeURIComponent(parts[1]);}catch{return errorPage(404,'Página no encontrada',parent);}
 if(!slug||slug.includes('/'))return errorPage(404,'Página no encontrada',parent);
 const base=env.VITE_SUPABASE_URL,key=env.VITE_SUPABASE_ANON_KEY;
 if(!base||!key)return errorPage(503,'Catálogo temporalmente no disponible',parent);
 try{
 const fields=['slug',name,desc,img,...(type==='Event'?['starts_at','ends_at']:[])];
 const api=new URL('/rest/v1/'+table,base);
 api.searchParams.set('select',fields.join(','));
 api.searchParams.set('slug','eq.'+slug);
 api.searchParams.set(state==='published'?'status':'active',state==='published'?'eq.published':'eq.true');
 api.searchParams.set('limit','1');
 const response=await fetch(api,{headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})}});
 if(!response.ok)throw Error('catalog');
 const [row]=await response.json();
 if(!row)return errorPage(404,'Contenido no disponible',parent);
 const day=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Managua',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d));
 if(type==='Event'&&(row.ends_at||row.starts_at)&&day(row.ends_at||row.starts_at)<day(Date.now()))return errorPage(404,'Evento no disponible',parent);
 const canonical=SITE+'/'+parts[0]+'/'+encodeURIComponent(slug);
 const title=plain(row[name])+' | Ometepe Travel';
 const description=plain(row[desc]);
 let image=SITE+'/RO.png';
 try{const u=new URL(row[img]||image,SITE);if(u.protocol==='https:')image=u.href;}catch{}
 const schema={'@context':'https://schema.org','@type':type,name:plain(row[name]),description,url:canonical,image,...(type==='Event'&&row.starts_at?{startDate:row.starts_at,...(row.ends_at?{endDate:row.ends_at}:{})}:{})};
 const html=await env.ASSETS.fetch(new Request(new URL('/index.html',request.url)));
 if(!html.ok)throw Error('html');
 const source=await html.text();
 const head='<title>'+esc(title)+'</title><meta name="description" content="'+esc(description.slice(0,320))+'"><link rel="canonical" href="'+esc(canonical)+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description.slice(0,320))+'"><meta property="og:url" content="'+esc(canonical)+'"><meta property="og:image" content="'+esc(image)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+esc(title)+'"><meta name="twitter:description" content="'+esc(description.slice(0,320))+'"><meta name="twitter:image" content="'+esc(image)+'"><script type="application/ld+json" data-ro-schema="true">'+JSON.stringify(schema).replace(/</g,'\\u003c')+'</script>';
 const body='<main class="page"><a href="/'+parent+'">Ometepe Travel</a><h1>'+esc(plain(row[name]))+'</h1><img src="'+esc(image)+'" alt="'+esc(plain(row[name]))+'" style="max-width:100%;height:auto"><p>'+esc(description)+'</p><a href="/'+parent+'">Ver más opciones</a></main>';
 const result=source.replace(/<title>[^]*?<\/title>/i,'').replace(/<meta\s+(?:name="description"|property="og:(?:title|description|url|image)")[^>]*>/gi,'').replace(/<link\s+rel="canonical"[^>]*>/gi,'').replace('</head>',()=>head+'</head>').replace('<div id="root"></div>',()=>'<div id="root">'+body+'</div>');
 return new Response(result,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}});
 }catch{return errorPage(503,'Catálogo temporalmente no disponible',parent);}
}
