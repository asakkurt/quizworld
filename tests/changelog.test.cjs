const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const html=fs.readFileSync(path.resolve(__dirname,"../index.html"),"utf8");
const start=html.indexOf('<section id="changelog"'),end=html.indexOf("</section>",start);
assert(start>html.indexOf('id="categories"')&&end<html.indexOf('<section id="quiz"'));
const block=html.slice(start,end);
const versions=[...block.matchAll(/<span class="release-version">(v0\.\d+)<\/span>/g)].map(m=>m[1]);
assert.deepEqual(versions,["v0.9","v0.8","v0.7","v0.6","v0.5","v0.4","v0.3","v0.2","v0.1"]);
const details=[...block.matchAll(/<details class="release"(?: open)?>([\s\S]*?)<\/details>/g)];
assert.equal(details.length,9);
for(const [,entry] of details) {
 assert.match(entry,/<summary>/);assert.match(entry,/<time datetime="2027-01-0[12]">/);
 assert((entry.match(/<li>/g)||[]).length>=2);
}
assert.match(block,/v0\.5 ile birlikte yayınlandı/);assert.match(html,/css\/style\.css\?v=09/);
console.log("PASS changelog: 9 versions, release dates, details, correct order and home placement.");
