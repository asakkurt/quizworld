const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const html=fs.readFileSync(path.resolve(__dirname,"../index.html"),"utf8");
const start=html.indexOf('<section id="changelog"'),end=html.indexOf("</section>",start);
assert(start>html.indexOf('id="categories"')&&end<html.indexOf('<section id="quiz"'));
const block=html.slice(start,end);
assert.match(block,/<details class="changelog-disclosure">/);
assert.equal((block.match(/<details\b/g)||[]).length,1);
assert.match(block,/<summary class="changelog-toggle"><span class="changelog-title" id="changelog-title">Güncelleme notları<\/span>/);
assert.match(block,/<table class="release-table" aria-labelledby="changelog-title">/);
assert.match(block,/<th scope="col">Sürüm \/ tarih<\/th>/);
const rows=[...block.matchAll(/<tr><th scope="row">([\s\S]*?)<\/tr>/g)];
assert.equal(rows.length,14);
const versions=rows.map(([,row])=>row.match(/<span class="release-version">(v0\.\d+)<\/span>/)[1]);
assert.deepEqual(versions,["v0.14","v0.13","v0.12","v0.11","v0.10","v0.9","v0.8","v0.7","v0.6","v0.5","v0.4","v0.3","v0.2","v0.1"]);
for(const [,row] of rows) {
 assert.match(row,/<time datetime="2027-01-0[12]">/);
 assert((row.match(/<li>/g)||[]).length>=2);
}
assert.match(block,/v0\.5 ile birlikte yayınlandı/);assert.match(html,/css\/style\.css\?v=012/);
console.log("PASS changelog: 14 release rows in a single collapsed table with dates, correct order and home placement.");
