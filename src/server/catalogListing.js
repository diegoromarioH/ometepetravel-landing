// Server-only HTML index for published catalog entries.
import {SITE,localizedPath} from '../content/seoContent.js';
const CONFIG={
 hoteles:['accommodations','hotel','name','description'],
 alquiler:['motorcycles','moto','name','description'],
 actividades:['experiences','experiencia','name','description'],
 destinos:['destinations','destino','name','short_description'],
 guias:['travel_guides','guia','title','description'],
 blog:['blog_posts','blog','title','excerpt'],
 'eventos-y-promociones':['events','evento','title','description']
};
const clean=s=>String(s??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function catalogListHtml({env,category,lang,load,isFuture}){
 const config=CONFIG[category];
 if(!config)return {markup:'',schema:null};
 const [table,detail,nameField,descriptionField]=config;
 const select=['id','slug',nameField,descriptionField,...(table==='events'?['starts_at','ends_at']:[])].join(',');
 const query={select,limit:'150'};
 if(table==='accommodations')query.archived_at='is.null';
 query[table==='blog_posts'?'status':'active']=table==='blog_posts'?'eq.published':'eq.true';
 const rows=await load(env,table,query);
 let translated=new Map();
 if(lang!=='es'&&rows.length){
  const localRows=await load(env,'content_translations',{select:'entity_id,title,description',
   entity_type:'eq.'+table,lang:'eq.'+lang,active:'eq.true',limit:'500'});
  translated=new Map(localRows.map(t=>[t.entity_id,t]));
 }
 const items=[];
 for(const row of rows){
  if(!row.slug||typeof row.slug!=='string'||row.slug.includes('/'))continue;
  if(table==='events'&&!isFuture(row.ends_at||row.starts_at))continue;
  const local=translated.get(row.id),localLanguage=local?lang:'es';
  const name=clean(local?.title||row[nameField]).slice(0,220);
  const desc=clean(local?.description||row[descriptionField]).slice(0,500);
  if(!name)continue;
  items.push({name,desc,url:SITE+localizedPath(localLanguage,detail+'/'+encodeURIComponent(row.slug))});
 }
 if(!items.length)return {markup:'',schema:null};
 const label={es:'Publicaciones disponibles',en:'Published listings',de:'Veröffentlichte Angebote'}[lang];
 const note={es:'Confirma condiciones y disponibilidad con el proveedor antes de viajar.',
  en:'Confirm conditions and availability with the provider before travelling.',
  de:'Bitte Bedingungen und Verfügbarkeit vor der Reise beim Anbieter bestätigen.'}[lang];
 const markup='<section class="seo-catalog" aria-labelledby="seo-listing"><h2 id="seo-listing">'+esc(label)+'</h2><p>'+esc(note)+'</p><ul>'+
  items.map(item=>'<li><h3><a href="'+esc(item.url)+'">'+esc(item.name)+'</a></h3>'+
   (item.desc?'<p>'+esc(item.desc)+'</p>':'')+'</li>').join('')+'</ul></section>';
 return {markup,schema:{'@type':'ItemList',name:label,
  itemListElement:items.map((item,i)=>({'@type':'ListItem',position:i+1,url:item.url,name:item.name}))}};
}
