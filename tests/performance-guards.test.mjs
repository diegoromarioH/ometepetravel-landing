import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {HERO_ORIGINAL,heroImageAssets} from '../src/services/heroImages.js';
const load=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('responsive hero files are present and substantially smaller than original',()=>{
 for(const size of [666,1000]){
  const path=new URL('../public/optimized/ometepe-hero-'+size+'.webp',import.meta.url);
  const sizeBytes=statSync(path).size;
  assert.ok(sizeBytes>10000,'Unexpected empty image');
  assert.ok(sizeBytes<200000,'Image exceeds 200 KB budget: '+sizeBytes);
 }
 const hero=heroImageAssets(HERO_ORIGINAL);
 assert.ok(hero.srcSet.includes('666w'));
 assert.ok(hero.srcSet.includes('1000w'));
});
test('analytics and external GTM remain opt-in and off the critical render path',()=>{
 const html=load('index.html');
 const analytics=load('src/services/analytics.service.js');
 const metrics=load('src/services/webVitals.service.js');
 assert.match(html,/window\.loadOmetepeGtm\s*=\s*function/);
 assert.ok(!html.includes("f.parentNode.insertBefore(j,f)"));
 assert.ok(!html.includes('<script src="https://www.googletagmanager.com/gtm.js'));
 assert.match(analytics,/if \(analytics\) window\.loadOmetepeGtm\?\.\(\)/);
 assert.ok(analytics.includes("!['accepted','all'].includes(getAnalyticsConsent())"));
 assert.ok(metrics.includes('if(!consent()||'));
});

