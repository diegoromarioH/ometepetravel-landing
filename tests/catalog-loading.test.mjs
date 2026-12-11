import test from 'node:test';
import assert from 'node:assert/strict';
import {HOME_CATALOG_KEYS,CATALOG_KEYS,catalogKeysForRoute,shouldFetchCatalogTranslations} from '../src/services/catalogRouting.js';

test('homepage loads only datasets displayed before/near first viewport',()=>{
 assert.deepEqual(catalogKeysForRoute('inicio'),HOME_CATALOG_KEYS);
 assert.deepEqual(catalogKeysForRoute(''),HOME_CATALOG_KEYS);
 assert.ok(!catalogKeysForRoute('inicio').includes('gallery'));
 assert.ok(catalogKeysForRoute('inicio').length<=4);
});
test('every published catalog route loads the correct dataset',()=>{
 const examples={
  'hoteles':['hotels'], 'hotel/congos-lodge':['hotelDetails'], 'favoritos':['hotels'],
  'motos':['motos'], 'moto/scooter':['motos'],
  'actividades':['experiences'], 'experiencia/kayak':['experiences'],
  'destinos':['destinations'], 'destino/centro-puma':['destinations'],
  'guias':['guides','tourGuides'], 'guia/travel':['guides'],
  'blog':['posts'], 'blog/como-llegar':['posts'],
  'eventos-y-promociones':['events'], 'evento/ejemplo':['events'],
  'horario-barcos':['ferry','boatOperators'],
  'transporte-terrestre':['transport'],
  'contacto':[], 'privacidad':[]
 };
 for(const [route,keys] of Object.entries(examples))assert.deepEqual(catalogKeysForRoute(route),keys,route);
});
test('booking wizard fetches only the necessary source when the type is locked',()=>{
 assert.deepEqual(catalogKeysForRoute('reservar','?hotel=congos-lodge'),['hotelDetails']);
 assert.deepEqual(catalogKeysForRoute('reservar','?moto=scooter'),['motos']);
 assert.deepEqual(catalogKeysForRoute('reservar','?experience=kayak'),['experiences']);
 assert.deepEqual(catalogKeysForRoute('reservar','?actividad=kayak'),['experiences']);
 assert.deepEqual(catalogKeysForRoute('reservar'),['hotels','motos','experiences']);
});
test('translation payload is deferred for Spanish lists and required for detail language links',()=>{
 assert.equal(shouldFetchCatalogTranslations('inicio','es'),false);
 assert.equal(shouldFetchCatalogTranslations('hoteles','es'),false);
 assert.equal(shouldFetchCatalogTranslations('hotel/congos-lodge','es'),true);
 assert.equal(shouldFetchCatalogTranslations('hoteles','en'),true);
 assert.equal(shouldFetchCatalogTranslations('blog/guia','de'),true);
});
test('route mapping refers exclusively to registered catalog datasets',()=>{
 for(const route of ['inicio','hoteles','motos','actividades','guias','horario-barcos','reservar'])
  for(const key of catalogKeysForRoute(route))assert.ok(CATALOG_KEYS.includes(key),key);
});
