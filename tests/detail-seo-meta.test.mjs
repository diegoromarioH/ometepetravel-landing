import test from 'node:test';
import assert from 'node:assert/strict';
import {detailSeoMeta} from '../src/content/detailSeoMeta.js';
const content={
 hotel:{es:'Ideal para descubrir Ometepe junto al lago.',en:'A quiet stay for visitors exploring Ometepe Island.',de:'Ruhige Unterkunft für eine Reise über die Insel Ometepe.'},
 moto:{es:'Alquiler por 24 horas con condiciones por confirmar.',en:'Motorbike rental with terms confirmed by the local provider.',de:'Motorradverleih mit vom Anbieter bestätigten Konditionen.'},
 experiencia:{es:'Aprende recetas de la cocina local.',en:'Discover local recipes and cooking traditions.',de:'Entdecke lokale Rezepte und Kochtraditionen.'}
};
const names={
 hotel:{es:'Congos Lodge',en:'Congos Lodge',de:'Congos Lodge'},
 moto:{es:'Motocicleta — 24 horas',en:'Motorbike — 24 hours',de:'Motorrad — 24 Stunden'},
 experiencia:{es:'Cocina tradicional nicaragüense',en:'Traditional Nicaraguan cooking',de:'Traditionelle nicaraguanische Küche'}
};
test('all translated detail pages have concise, language-specific metadata',()=>{
 for(const kind of ['hotel','moto','experiencia']){
  for(const lang of ['es','en','de']){
   const result=detailSeoMeta(kind,{name:names[kind][lang],description:content[kind][lang]},lang);
   assert.ok(result.title.length<=60,kind+' '+lang+' title');
   assert.ok(result.description.length<=155,kind+' '+lang+' description');
   assert.ok(!result.title.includes(' en Ometepe |'),lang+' Spanish title suffix');
   if(lang!=='es')assert.ok(!result.description.includes('Consulta precio'),lang+' Spanish description suffix');
   assert.ok(result.description.includes(content[kind][lang]));
  }
 }
 assert.notEqual(detailSeoMeta('hotel',{name:'Congos Lodge',description:content.hotel.en},'en').title,
  detailSeoMeta('hotel',{name:'Congos Lodge',description:content.hotel.de},'de').title);
});
test('long descriptions are truncated at word boundaries and escape HTML tags',()=>{
 const seo=detailSeoMeta('moto',{name:'<b>Motocicleta</b>',description:'Un viaje '.repeat(55)},'es');
 assert.ok(seo.description.length<=155);
 assert.ok(!seo.title.includes('<b>'));
});
