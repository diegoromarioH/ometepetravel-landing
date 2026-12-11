// Metadata shared by server-rendered listings and the interactive catalog.
// Keep language-specific copy consistent so hydration cannot replace translated SEO with Spanish.
const LABELS={
 hotel:{es:'Alojamiento en Ometepe',en:'Accommodation on Ometepe',de:'Unterkunft auf Ometepe'},
 moto:{es:'Alquiler en Ometepe',en:'Rental on Ometepe',de:'Verleih auf Ometepe'},
 experiencia:{es:'Experiencia en Ometepe',en:'Experience on Ometepe',de:'Erlebnis auf Ometepe'}
};
const CTA={
 hotel:{es:'Consulta habitaciones y disponibilidad.',en:'Enquire about rooms and availability.',de:'Frage Zimmer und Verfügbarkeit an.'},
 moto:{es:'Consulta condiciones y disponibilidad.',en:'Check rental terms and availability.',de:'Prüfe Mietbedingungen und Verfügbarkeit.'},
 experiencia:{es:'Consulta fechas y disponibilidad.',en:'Check dates and availability.',de:'Frage Termine und Verfügbarkeit an.'}
};
function clean(value){return String(value||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();}
function shorten(value,max){
 const str=clean(value);
 if(str.length<=max)return str;
 const candidate=str.slice(0,max-1);
 const cut=candidate.lastIndexOf(' ');
 return (cut>max*0.60?candidate.slice(0,cut):candidate).trimEnd()+'…';
}
export function detailSeoMeta(type,{name,description}={},lang='es'){
 const language=['es','en','de'].includes(lang)?lang:'es';
 const safeName=clean(name)||'Ometepe Travel';
 const text=clean(description);
 const section=LABELS[type]?.[language];
 const title=shorten(type==='hotel'?safeName+' | '+section:safeName+' | Ometepe Travel',60);
 const addition=CTA[type]?.[language]||'';
 const descriptionText=text?text+(addition&&text.length<118?' '+addition:''):(section||safeName);
 return {title,description:shorten(descriptionText,155)};
}
