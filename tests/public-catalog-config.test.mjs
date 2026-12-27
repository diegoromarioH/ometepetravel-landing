import test from 'node:test';
import assert from 'node:assert/strict';
import {publicCatalogConfig} from '../src/content/publicCatalogConfig.js';
import {onRequestGet} from '../functions/[[path]].js';

test('preview uses existing public catalog when environment bindings are missing',async()=>{
 const expected=publicCatalogConfig();
 assert.match(expected.url,/\.supabase\.co$/);
 assert.match(expected.key,/^sb_publishable_/);
 assert.deepEqual(publicCatalogConfig({VITE_SUPABASE_URL:'https://test.supabase.co',VITE_SUPABASE_ANON_KEY:'sample'}),{url:'https://test.supabase.co',key:'sample'});
 const fetchBefore=globalThis.fetch;
 try{
  globalThis.fetch=async (url,options)=>{
   assert.equal(new URL(url).origin,expected.url);
   assert.equal(options.headers.apikey,expected.key);
   return Response.json(new URL(url).pathname.endsWith('/pages')?[{slug:'inicio'}]:[]);
  };
  const env={ASSETS:{fetch:async()=>new Response('<html lang="es"><head></head><body><div id="root"></div></body></html>')}};
  for(const path of ['/','/en','/de']){
   const r=await onRequestGet({request:new Request('https://preview.pages.dev'+path),env,next:()=>new Response('unexpected')});
   assert.equal(r.status,200,path);
   assert.match(await r.text(),/seo-catalog/);
  }
 }finally{globalThis.fetch=fetchBefore;}
});
