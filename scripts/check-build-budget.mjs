// Production size guard. Reports both transferred gzip cost and largest sync JS chunk.
// A size budget is not a Core Web Vitals score; field measurements are tracked separately.
import {readdir, readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {join} from 'node:path';

const dist='dist';
const assets=await readdir(join(dist,'assets'));
const scripts=assets.filter(name=>name.endsWith('.js'));
if(scripts.length<3)throw new Error('Expected independently cacheable vendor chunks (>=3 JS files).');
const results=[];
for(const name of scripts){
 const bytes=await readFile(join(dist,'assets',name));
 results.push({name,raw:bytes.length,gzip:gzipSync(bytes).length});
}
results.sort((a,b)=>b.raw-a.raw);
const totalGzip=results.reduce((sum,row)=>sum+row.gzip,0);
const largest=results[0]?.raw||0;
const html=(await readFile(join(dist,'index.html'))).length;
console.log('Built JS chunks (bytes):');
for(const r of results)console.log(`  ${r.name}: raw=${r.raw}, gzip=${r.gzip}`);
console.log(`Totals: JS gzip=${totalGzip}, largest raw JS=${largest}, HTML=${html}, chunks=${scripts.length}`);
const errors=[];
if(largest>430_000)errors.push('Largest JS chunk exceeds 430 KB uncompressed');
if(totalGzip>240_000)errors.push('Total initial-capable JS gzip exceeds 240 KB');
if(html>150_000)errors.push('HTML exceeds 150 KB');
if(errors.length)throw new Error(errors.join('; '));
