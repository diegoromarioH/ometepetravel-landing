import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluatePublicSeo} from '../src/server/seoDiagnostics.js';

test('crawl diagnostics distinguish accessible public files from actual search-console indexing',()=>{
 const sitemap='<?xml version="1.0"?><urlset xmlns:xhtml="http://www.w3.org/1999/xhtml"><url><loc>https://ometepetravel.com/</loc><lastmod>2026-12-10</lastmod><xhtml:link rel="alternate" hreflang="en" href="https://ometepetravel.com/en"/></url></urlset>';
 const result=evaluatePublicSeo({
  robotsStatus:200,sitemapStatus:200,keyStatus:200,
  robots:'User-agent: *\nAllow: /\nSitemap: https://ometepetravel.com/sitemap.xml',
  sitemap
 });
 assert.equal(result.healthy,true);
 assert.equal(result.counts.urls,1);
 assert.equal(result.counts.lastmod,1);
 assert.equal(result.counts.alternate,1);
});
test('missing robots directive, inaccessible sitemap and key are surfaced as warnings/errors',()=>{
 const result=evaluatePublicSeo({robots:'User-agent: *',robotsStatus:200,sitemapStatus:503,keyStatus:404});
 assert.equal(result.healthy,false);
 assert.equal(result.checks.find(x=>x.id==='sitemap').status,'error');
 assert.equal(result.checks.find(x=>x.id==='directive').status,'warning');
 assert.equal(result.checks.find(x=>x.id==='indexnow').status,'warning');
});
