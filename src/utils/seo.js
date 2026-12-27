import {SITE,LANGS,STATIC_ROUTES,pageInfo,pageFaq,localizedPath,splitLanguage} from '../content/seoContent.js';
import {supabase} from '../services/supabaseClient.js';
import {seoTarget,seoMetadata,seoImage,DEFAULT_SOCIAL_IMAGE} from '../content/seoOverrides.js';
const DEFAULT_OG = DEFAULT_SOCIAL_IMAGE;
const NON_INDEXABLE_ROUTES=new Set(['reservar','favoritos','privacidad','terminos','cookies','iniciar-sesion','mis-viajes']);

export function applySeo(options={}) {
 const {title,description,image=DEFAULT_OG,canonical,schema,alternates,robots='index,follow',seoEntry=null,skipLookup=false}=options;
 const parsed=splitLanguage(location.pathname);
 const lang=LANGS.includes(options.lang)?options.lang:parsed.lang;
 const staticInfo=STATIC_ROUTES.includes(parsed.route)?pageInfo(parsed.route,lang):null;
 const isNonIndexable=NON_INDEXABLE_ROUTES.has(parsed.route);
 const defaults={title:staticInfo?.title||title||'Ometepe Travel',
  description:staticInfo?.description||description||'',image,robots};
 const metaData=seoMetadata(defaults,seoEntry);
 const finalTitle=metaData.title,finalDescription=metaData.description;
 const url=canonical||SITE+location.pathname;
 const imageUrl=seoImage(metaData.image)||DEFAULT_OG;
 document.documentElement.lang=lang;
 document.title=finalTitle;
 const ensure=(selector,create)=>{
  let el=document.querySelector(selector);
  if(!el){el=create();document.head.appendChild(el);}return el;
 };
 const meta=(attribute,key,content)=>{
  if(!content)return;
  ensure('meta['+attribute+'="'+key+'"]',()=>{const m=document.createElement('meta');m.setAttribute(attribute,key);return m;}).setAttribute('content',content);
 };
 meta('name','description',finalDescription);
 meta('name','robots',isNonIndexable?'noindex,follow':metaData.robots||robots);
 ensure('link[rel="canonical"]',()=>{const l=document.createElement('link');l.rel='canonical';return l;}).setAttribute('href',url);
 meta('property','og:title',metaData.ogTitle||finalTitle);
 meta('property','og:description',metaData.ogDescription||finalDescription);
 meta('property','og:type','website');
 meta('property','og:url',url);
 meta('property','og:image',imageUrl);
 if(imageUrl===DEFAULT_OG){meta('property','og:image:width','1200');meta('property','og:image:height','630')}else document.querySelectorAll('meta[property="og:image:width"],meta[property="og:image:height"]').forEach(x=>x.remove());
 meta('property','og:locale',({es:'es_NI',en:'en_US',de:'de_DE'})[lang]);
 meta('name','twitter:card','summary_large_image');
 meta('name','twitter:title',metaData.ogTitle||finalTitle);
 meta('name','twitter:description',metaData.ogDescription||finalDescription);
 meta('name','twitter:image',imageUrl);
 document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach(n=>n.remove());
 const languageUrls=isNonIndexable?[]:(alternates|| (staticInfo?LANGS.map(code=>({lang:code,url:SITE+localizedPath(code,parsed.route)})) : [{lang,url}]));
 for(const alternate of languageUrls){
  if(!LANGS.includes(alternate.lang)||!alternate.url?.startsWith(SITE+'/'))continue;
  const link=document.createElement('link');link.rel='alternate';link.hreflang=alternate.lang;link.href=alternate.url;document.head.appendChild(link);
 }
 if(languageUrls.length>1){
  const link=document.createElement('link');link.rel='alternate';link.hreflang='x-default';link.href=languageUrls.find(x=>x.lang==='es')?.url||languageUrls[0].url;document.head.appendChild(link);
 }
 const coreSchema={'@type':'WebPage',name:finalTitle,description:finalDescription,url,inLanguage:lang,isPartOf:{'@id':SITE+'/#website'}};
 const graph=[
  {'@type':'Organization','@id':SITE+'/#organization',name:'Ometepe Travel',url:SITE},
  {'@type':'WebSite','@id':SITE+'/#website',name:'Ometepe Travel',url:SITE,publisher:{'@id':SITE+'/#organization'}},
  ...(Array.isArray(schema)?schema:[schema||coreSchema]).map(x=>({...x,url:x?.url||url,inLanguage:lang}))
 ];
 if(staticInfo){
  const faqs=pageFaq(parsed.route,lang);
  if(faqs.length)graph.push({'@type':'FAQPage','@id':url+'#faq',inLanguage:lang,
    mainEntity:faqs.map(f=>({'@type':'Question',name:f.question,acceptedAnswer:{'@type':'Answer',text:f.answer}}))});
 }
 document.head.querySelectorAll('script[data-ro-schema="true"]').forEach(x=>x.remove());
 const script=document.createElement('script');script.type='application/ld+json';script.dataset.roSchema='true';
 script.textContent=JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c');
 document.head.appendChild(script);
 if(!skipLookup && supabase){
  const target=seoTarget(parsed.route,lang),originalPath=location.pathname;
  if(target){
   supabase.from('seo_entries').select('title,description,og_title,og_description,og_image,robots,active')
    .eq('target_type',target.target_type).eq('target_slug',target.target_slug)
    .eq('language',target.language).eq('active',true).maybeSingle()
    .then(({data,error})=>{
     if(!error&&data?.active&&location.pathname===originalPath){
      applySeo({...options,lang,seoEntry:data,skipLookup:true});
     }
    }).catch(()=>{});
  }
 }
}

export function touristDestinationSchema({title,description,url,image}){
 const home=new URL(url||SITE).pathname==='/';
 return home?{'@type':'TouristDestination',name:title||'Isla de Ometepe',description,url,image,
  touristType:['naturaleza','cultura','aventura'],address:{'@type':'PostalAddress',addressLocality:'Isla de Ometepe',addressCountry:'NI'}}
  :{'@type':'WebPage',name:title||'Ometepe Travel',description,url,image};
}
