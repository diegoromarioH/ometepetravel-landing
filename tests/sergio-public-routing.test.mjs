import test from 'node:test';
import assert from 'node:assert/strict';
import {isPublishedRoute,normalizePublicRoute,toSlug,defaultPublishedPages} from '../src/content/publicPageVisibility.js';
import {parseDayMonthYear,displayDate} from '../src/utils/dateLocale.js';
test('draft blog cannot be reached or advertised, publishing restores it',()=>{
 const published=defaultPublishedPages();
 assert.equal(isPublishedRoute('blog',published),false);
 assert.equal(isPublishedRoute('blog/entrada',published),false);
 assert.equal(isPublishedRoute('hoteles',published),true);
 published.add('blog');
 assert.equal(isPublishedRoute('/blog/',published),true);
 assert.equal(isPublishedRoute('blog/entrada',published),true);
});
test('singular canonical destination, lowercase slug, and experiences alias',()=>{
 assert.equal(normalizePublicRoute('destinos/centro-PUMA'),'destino/centro-puma');
 assert.equal(normalizePublicRoute('destino/CENTRO-PUMA'),'destino/centro-puma');
 assert.equal(normalizePublicRoute('experiencias'),'actividades');
 assert.equal(toSlug('  Centro PUMA  '),'centro-puma');
 assert.equal(toSlug('Danza Nicaragüense'),'danza-nicaraguense');
});
test('Spanish date placeholder maps to the same ISO date used by booking services',()=>{
 assert.equal(parseDayMonthYear('10/12/2026'),'2026-12-10');
 assert.equal(displayDate('2026-12-10'),'10/12/2026');
 for(const value of ['31/02/2026','00/12/2026','29/02/2025','12/13/2026','2026-12-10'])assert.equal(parseDayMonthYear(value),'',value);
 assert.equal(parseDayMonthYear('29/02/2028'),'2028-02-29');
});
