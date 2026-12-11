import {SITE,evaluatePublicSeo} from '../../src/server/seoDiagnostics.js';
const ALLOWED_ORIGIN='https://superadmin.ometepetravel.com';
const headers={
 'Content-Type':'application/json; charset=utf-8',
 'Access-Control-Allow-Origin':ALLOWED_ORIGIN,
 'Vary':'Origin',
 'Cache-Control':'public,max-age=180',
 'X-Content-Type-Options':'nosniff'
};
async function get(url){
 const ctrl=new AbortController();
 const timer=setTimeout(()=>ctrl.abort(),7000);
 try{
  const result=await fetch(url,{signal:ctrl.signal,headers:{'Accept':'text/plain,application/xml;q=0.9,*/*;q=0.7'}});
  const body=result.ok?await result.text():'';
  return {status:result.status,body:body.slice(0,500000)};
 }catch{return {status:0,body:''};}
 finally{clearTimeout(timer);}
}
export async function onRequestGet(){
 const [robots,sitemap,key]=await Promise.all([
  get(SITE+'/robots.txt'),get(SITE+'/sitemap.xml'),get(SITE+'/indexnow-key.txt')
 ]);
 const result=evaluatePublicSeo({
  robots:robots.body,sitemap:sitemap.body,
  robotsStatus:robots.status,sitemapStatus:sitemap.status,keyStatus:key.status
 });
 return new Response(JSON.stringify({...result,checkedAt:new Date().toISOString(),source:'public-http',
  note:'Estas pruebas confirman acceso HTTP y formato; no verifican indexación en Google ni Bing.'}),{headers});
}
export async function onRequestOptions({request}){
 if(request.headers.get('origin')!==ALLOWED_ORIGIN)return new Response(null,{status:403});
 return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'Content-Type'}});
}
