// Read-only public crawl diagnostics. No private credentials, search-console data or index-coverage claims.
export const SITE='https://ometepetravel.com';
const matchCount=(text,regex)=>[...text.matchAll(regex)].length;
export function evaluatePublicSeo({robots='',sitemap='',keyStatus=0,robotsStatus=0,sitemapStatus=0}){
 const urls=matchCount(sitemap,/<loc>/g);
 const lastmod=matchCount(sitemap,/<lastmod>/g);
 const alternate=matchCount(sitemap,/<xhtml:link\s/g);
 const hasSitemap=robots.includes('Sitemap: '+SITE+'/sitemap.xml');
 const validXml=sitemap.trimStart().startsWith('<?xml')&&sitemap.includes('<urlset')&&sitemap.includes('</urlset>');
 const checks=[
  {id:'robots',label:'robots.txt',status:robotsStatus===200?'ok':'error',
   description:robotsStatus===200?'Disponible para rastreadores':'No disponible (HTTP '+robotsStatus+')'},
  {id:'sitemap',label:'Sitemap XML',status:sitemapStatus===200&&validXml&&urls>0?'ok':'error',
   description:sitemapStatus===200&&validXml?urls+' URLs declaradas':'XML no disponible o inválido'},
  {id:'directive',label:'Sitemap en robots.txt',status:hasSitemap?'ok':'warning',
   description:hasSitemap?'Directiva correcta':'No se encontró la directiva Sitemap'},
  {id:'hreflang',label:'Alternativas de idioma',status:alternate>0?'ok':'warning',
   description:alternate>0?alternate+' referencias hreflang en XML':'No se encontraron versiones alternativas'},
  {id:'lastmod',label:'Fechas de actualización',status:lastmod>0?'ok':'warning',
   description:lastmod>0?lastmod+' URLs con lastmod':'El sitemap no indica fechas de edición'},
  {id:'indexnow',label:'Verificación IndexNow',status:keyStatus===200?'ok':'warning',
   description:keyStatus===200?'Archivo accesible públicamente':'No se pudo comprobar el archivo'},
 ];
 return {checks,counts:{urls,alternate,lastmod},healthy:checks.every(c=>c.status==='ok')};
}
