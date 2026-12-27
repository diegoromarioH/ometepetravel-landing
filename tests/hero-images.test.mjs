import test from 'node:test';
import assert from 'node:assert/strict';
import {HERO_ORIGINAL,heroImageAssets} from '../src/services/heroImages.js';

test('original hero uses lightweight responsive versions with a safe fallback',()=>{
 const asset=heroImageAssets(HERO_ORIGINAL);
 assert.equal(asset.optimized,true);
 assert.match(asset.src,/1000\.webp$/);
 assert.match(asset.srcSet,/666\.webp 666w/);
 assert.equal(asset.original,HERO_ORIGINAL);
});
test('an administrator-uploaded replacement remains untouched',()=>{
 const custom='https://example.com/custom-ometepe-hero.jpg';
 const asset=heroImageAssets(custom);
 assert.equal(asset.optimized,false);
 assert.equal(asset.src,custom);
 assert.equal(asset.srcSet,null);
});

