const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const root = require('node:path').resolve(__dirname, '..');
const html = fs.readFileSync(root+'/index.html','utf8');
for (const [,path] of html.matchAll(/(?:src|href)="([^"#?]+\.(?:js|css))(?:\?[^"]*)?"/g)) assert(fs.existsSync(root+'/'+path),path);
const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]); assert.equal(new Set(ids).size,ids.length);
function makeEl() {
  const classes=new Set(),handlers={};
  return {children:[],style:{},textContent:'',value:'',disabled:false, classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)}, addEventListener:(name,fn)=>handlers[name]=fn,click(){if(!this.disabled)handlers.click?.()},appendChild(el){this.children.push(el)},set innerHTML(value){this.children=[]}, get innerHTML(){return ''}};
}
function boot(storage = new Map(), unavailable = false) {
  const elements=Object.fromEntries(ids.map(id=>[id,makeEl()]));
  elements.quiz.classList.add('hidden');elements.result.classList.add('hidden');elements['next-btn'].classList.add('hidden');elements.difficulty.value='mixed';
  let tick=null,confirmExit=true;
  const context=vm.createContext({
    window:{confirm:()=>confirmExit},
    document:{getElementById:id=>elements[id],createElement:makeEl},
    localStorage:{getItem:k=>{if(unavailable)throw Error('disabled');return storage.get(k)},setItem:(k,v)=>{if(unavailable)throw Error('disabled');storage.set(k,v)}},
    setInterval:fn=>{tick=fn;return 1},clearInterval:()=>{tick=null}
  });
  for(const [,path] of html.matchAll(/<script src="([^"?]+\.js)(?:\?[^"]*)?"/g)) if(!path.startsWith("js/vendor/")&&path!=="js/members.js")vm.runInContext(fs.readFileSync(root+'/'+path,'utf8'),context);
  return {elements,context,storage,eval:code=>vm.runInContext(code,context),hidden:id=>elements[id].classList.contains('hidden'),click:(id,i)=>i===undefined?elements[id].click():elements[id].children[i].click(),tick:()=>tick?.(),running:()=>!!tick,confirm:v=>{confirmExit=v}};
}
const storage=new Map([['quizworld-best-score-v1','40']]), game=boot(storage);
const {elements,eval:run,hidden,click}=game;
const data=run('QUIZ_DATA');assert.equal(Object.keys(data).length,7);
assert.equal(elements.categories.children.length,7);assert.equal(elements['best-score'].textContent,40);
const allNames=new Set();
for(const [name,cat] of Object.entries(data)) {
  assert.equal(cat.questions.length,500);
  const levels={easy:0,medium:0,hard:0};
  for(const [q,answers,correct,level] of cat.questions) {
    assert(!allNames.has(q),q);allNames.add(q);
    assert.equal(answers.length,4);assert.equal(new Set(answers).size,4);
    assert(Number.isInteger(correct)&&correct>=0&&correct<4);assert(Object.hasOwn(levels,level));levels[level]++;
  }
  assert(Object.values(levels).every(n=>n>=70));
  for(const mode of ['mixed','easy','medium','hard']) {
    const source=cat.questions;
    const getRound=previous=>run(`makeRound(QUIZ_DATA[${JSON.stringify(name)}].questions,${JSON.stringify(mode)},${JSON.stringify(previous)})`);
    const first=getRound([]), second=getRound(first.map(q=>q[0]));
    for(const round of [first,second]) {
      assert.equal(round.length,5);assert.equal(new Set(round.map(q=>q[0])).size,5);
      const distribution={easy:0,medium:0,hard:0};
      for(const row of round) {
        const original=source.find(q=>q[0]===row[0]);assert(original);
        assert.equal(row[1][row[2]],original[1][original[2]]);
        assert.equal(new Set(row[1]).size,4);distribution[row[3]]++;
      }
      if(mode==='mixed')assert.deepEqual(distribution,{easy:2,medium:2,hard:1});
      else assert.equal(distribution[mode],5);
    }
    const overlap=second.filter(q=>first.some(f=>f[0]===q[0])).length;
    assert.equal(overlap,0);
  }
}
assert.equal(allNames.size,3500);
assert(!hidden('home')&&hidden('quiz')&&hidden('result'));
function playCorrect(i,mode) {
  elements.difficulty.value=mode;click('categories',i);assert(!hidden('quiz'));
  const round=run('questions');
  for(const [j,[question,answers,correct,level]] of round.entries()) {
    assert.equal(elements.question.textContent,question);
    assert.equal(elements.progress.textContent,`${j+1} / 5`);
    assert.equal(elements.timer.textContent,15);assert(hidden('next-btn'));assert(!elements.timer.classList.contains('urgent'));
    assert.equal(elements['current-score'].textContent,j*10);
    assert.equal(elements['question-level'].textContent,run('LEVELS')[level]);
    click('next-btn');assert.equal(run('index'),j);
    click('answers',correct);assert.equal(elements['current-score'].textContent,(j+1)*10);
    assert.equal(elements['current-streak'].textContent,j+1);
    assert(elements.answers.children.every(b=>b.disabled));assert(elements.answers.children[correct].classList.contains('correct'));
    assert(!hidden('next-btn'));click('next-btn');
  }
  assert(!hidden('result'));assert.equal(elements['final-score'].textContent,50);assert.equal(elements['best-score'].textContent,50);
  assert.equal(elements['result-correct'].textContent,5);assert.equal(elements['result-wrong'].textContent,0);assert.equal(elements['result-timeout'].textContent,0);
  assert.equal(elements['result-xp'].textContent,'+50 XP');
  click('home-btn');assert(!hidden('home'));
}
Object.keys(data).forEach((_,i)=>playCorrect(i,['mixed','easy','medium','hard'][i%4]));
assert.equal(elements['player-level'].textContent,4);
assert.equal(elements['total-rounds'].textContent,7);assert.equal(elements['total-accuracy'].textContent,'100%');assert.equal(elements['total-streak'].textContent,5);
let stored=JSON.parse(storage.get('quizworld-profile-v1'));assert.equal(stored.xp,350);assert.equal(stored.correct,35);assert.equal(Object.keys(stored.categories).length,7);
elements.difficulty.value='hard';click('categories',0);let q=run('questions[0]');click('answers',(q[2]+1)%4);assert(elements.answers.children[(q[2]+1)%4].classList.contains('wrong'));click('next-btn');
for(let i=0;i<10;i++)game.tick();assert(elements.timer.classList.contains('urgent'));
for(let i=0;i<5;i++)game.tick();assert.equal(elements.timer.textContent,0);assert(elements.feedback.textContent.includes('Süre doldu'));click('next-btn');
for(let i=0;i<3;i++){click('answers',run('questions[index][2]'));click('next-btn');}
assert.equal(elements['final-score'].textContent,30);assert.equal(elements['result-correct'].textContent,3);assert.equal(elements['result-wrong'].textContent,1);assert.equal(elements['result-timeout'].textContent,1);
stored=JSON.parse(storage.get('quizworld-profile-v1'));assert.equal(stored.xp,380);assert.equal(stored.rounds,8);assert.equal(stored.answered,40);assert.equal(stored.correct,38);
click('next-btn');assert.equal(JSON.parse(storage.get('quizworld-profile-v1')).rounds,8);
click('again-btn');assert.equal(elements.progress.textContent,'1 / 5');assert.equal(run('score'),0);assert.equal(run('difficulty'),'hard');
game.confirm(false);click('exit-quiz');assert(!hidden('quiz'));assert(game.running());
game.confirm(true);click('brand-home');assert(!hidden('home'));assert(!game.running());
assert.equal(JSON.parse(storage.get('quizworld-profile-v1')).rounds,8);
elements.difficulty.value='medium';click('quick-play');assert(!hidden('quiz'));assert(Object.keys(data).includes(run('category')));assert.equal(run('difficulty'),'medium');click('exit-quiz');
const reload=boot(storage);assert.equal(reload.elements['best-score'].textContent,50);assert.equal(reload.elements['total-rounds'].textContent,8);assert.equal(reload.elements['player-level'].textContent,4);assert.equal(reload.elements['player-xp'].textContent,'80 / 100 XP');assert.equal(reload.elements['total-accuracy'].textContent,'95%');
const corrupt=boot(new Map([['quizworld-profile-v1','not json']]));assert.equal(corrupt.elements['player-level'].textContent,1);
const blocked=boot(new Map(),true);blocked.click('quick-play');for(let i=0;i<5;i++){blocked.click('answers',blocked.eval('questions[index][2]'));blocked.click('next-btn');}assert(blocked.elements['storage-note'].textContent.includes('kaydedemedi'));
console.log('PASS: 3500 unique questions; seven categories × three levels; randomized questions/choices and correct answer mapping; no repeats in rounds; no repeated questions between consecutive classic rounds; 7 complete quizzes; wrong answer and timeout; streak, XP, level and accuracy; backward record compatibility; exit and replay; persistence, corrupted and blocked storage.');

// v0.4: deterministic daily questions, seven-category marathon and compatible persistent profiles.
const dailyA=JSON.stringify(run('makeDailyRound("2027-01-01")'));
const dailyB=JSON.stringify(reload.eval('makeDailyRound("2027-01-01")'));
assert.equal(dailyA,dailyB);
assert.notEqual(dailyA,JSON.stringify(run('makeDailyRound("2027-01-02")')));
assert.equal(run('dateKey(new Date("2027-01-01T20:59:59Z"))'),'2027-01-01');
assert.equal(run('dateKey(new Date("2027-01-01T21:00:00Z"))'),'2027-01-02');
assert.equal(run('dailyStreak({"2026-12-31":{},"2027-01-01":{}},"2027-01-02")'),2);
assert.equal(run('dailyStreak({"2026-12-31":{},"2027-01-01":{}},"2027-01-03")'),0);
for(let n=0;n<40;n++) {
 const rows=run('makeMultiRound()');
 assert.equal(rows.length,10);assert.equal(new Set(rows.map(q=>q[0])).size,10);
 assert.equal(new Set(rows.map(q=>q[4])).size,7);
 const counts={easy:0,medium:0,hard:0};
 for(const row of rows) {
   const original=data[row[4]].questions.find(q=>q[0]===row[0]);
   assert.equal(original[1][original[2]],row[1][row[2]]);
   counts[row[3]]++;
 }
 assert.deepEqual(counts,{easy:4,medium:4,hard:2});
}
const oldProfile=JSON.stringify({rounds:2,answered:10,correct:8,xp:80,bestStreak:4,categories:{"Bilim":{rounds:2,answered:10,correct:8}}});
const legacyStore=new Map([['quizworld-profile-v1',oldProfile],['quizworld-best-score-v1','40']]);
const multi=boot(legacyStore), m=multi.elements;
assert.equal(multi.eval('profile.modes.classic.rounds'),2);assert.equal(m['best-score'].textContent,40);
function completeMulti(game){
 for(let i=0;i<10;i++){
  assert.equal(game.elements.progress.textContent,`${i+1} / 10`);
  game.click('answers',game.eval('questions[index][2]'));
  game.click('next-btn');
 }
 assert(!game.hidden('result'));
}
multi.click('marathon-btn');assert.equal(multi.eval('mode'),'marathon');completeMulti(multi);
assert.equal(m['final-score'].textContent,100);assert.equal(m['best-score'].textContent,40);
assert.equal(m['marathon-record'].textContent,'Rekor: 100 puan');
assert.equal(m['result-xp'].textContent,'+100 XP');
assert.equal(multi.eval('profile.xp'),180);
assert.equal(multi.eval('profile.modes.marathon.rounds'),1);
assert.equal(multi.eval('profile.answered'),20);
assert.equal(multi.eval('Object.values(profile.categories).reduce((n,c)=>n+c.answered,0)'),20);
multi.click('again-btn');assert.equal(multi.eval('mode'),'marathon');multi.click('exit-quiz');assert.equal(multi.eval('profile.xp'),180);
multi.click('daily-btn');assert.equal(multi.eval('mode'),'daily');completeMulti(multi);
assert.equal(m['result-xp'].textContent,'+120 XP');assert.equal(multi.eval('profile.xp'),300);
assert.equal(multi.eval('profile.modes.daily.rounds'),1);
assert(multi.hidden('again-btn'));
multi.click('home-btn');assert(m['daily-status'].textContent.includes('100 / 100'));assert(m['daily-streak'].textContent.includes('1 gün'));
multi.click('daily-btn');assert(!multi.hidden('result'));assert.equal(m['result-heading'].textContent,'Bugünkü yarışman');
assert.equal(multi.eval('profile.xp'),300);
const multiReload=boot(legacyStore);
assert.equal(multiReload.elements['marathon-record'].textContent,'Rekor: 100 puan');
assert.equal(multiReload.elements['best-score'].textContent,40);
multiReload.click('daily-btn');assert.equal(multiReload.eval('profile.modes.daily.rounds'),1);assert.equal(multiReload.eval('profile.xp'),300);
multiReload.click('home-btn');multiReload.elements.difficulty.value='easy';multiReload.click('categories',0);assert.equal(multiReload.eval('mode'),'classic');assert.equal(multiReload.eval('questions.length'),5);
console.log('PASS v0.4: deterministic daily set and Istanbul midnight; 40 marathon samples cover 7 categories without duplicates; classic migration and separate records; 10-question rounds; daily +20 XP exactly once; archived daily result; streak and persistence.');

const normalized = s => s.normalize('NFKC').toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]+/gu,'');
const normalizedQuestions = new Set();
for (const [name,category] of Object.entries(data)) {
  for (const [q,options,correct,level] of category.questions) {
    assert(!normalizedQuestions.has(normalized(q)),q);
    normalizedQuestions.add(normalized(q));
    assert(q.trim().endsWith('?') || q.includes('?'),q);
    assert(options.every(x=>typeof x==='string' && x.trim().length));
    assert.equal(new Set(options.map(normalized)).size,4,q);
    assert(options[correct],q);
  }
  for(const mode of ['mixed','easy','medium','hard']) {
    let last=[];
    for(let i=0;i<20;i++) {
      const current=run(`makeRound(QUIZ_DATA[${JSON.stringify(name)}].questions,${JSON.stringify(mode)},${JSON.stringify(last)})`);
      assert.equal(current.length,5);
      assert(current.every(q=>!last.includes(q[0])));
      for(const row of current) {
        const original=category.questions.find(q=>q[0]===row[0]);
        assert.equal(original[1][original[2]],row[1][row[2]]);
      }
      last=current.map(q=>q[0]);
    }
  }
}
assert.equal(normalizedQuestions.size,3500);
console.log('PASS v0.5: 3,500 normalized unique questions; four distinct choices and valid answer index; 560 sampled classic rounds across all modes, no adjacent-round overlaps.');

// v0.9: history survives reload/exit, applies across modes, and recycles oldest.
const historyStore=new Map(), firstBoot=boot(historyStore);
firstBoot.click('categories',0);
const firstTexts=firstBoot.eval('questions.map(q=>q[0])');
firstBoot.click('exit-quiz');
const secondBoot=boot(historyStore);
secondBoot.click('categories',0);
assert(secondBoot.eval('questions').every(q=>!firstTexts.includes(q[0])));
secondBoot.click('exit-quiz');
const historyBefore=JSON.parse(historyStore.get('quizworld-question-history-v1'));
secondBoot.click('marathon-btn');
assert(secondBoot.eval('questions').every(q=>!historyBefore.includes(q[0])));
assert.equal(JSON.parse(historyStore.get('quizworld-question-history-v1')).length,20);
assert.equal(secondBoot.elements['category-count'].textContent,'7 kategori');
assert.equal(run('parseQuestionHistory("bad").length'),0);
run(`(() => {
 const pool=Object.values(QUIZ_DATA)[0].questions.filter(q=>q[3]==="easy");
 let history=[];
 for(let i=0;i<Math.floor(pool.length/5);i++){
   const round=makeRound(pool,"easy",history);
   if(round.some(q=>history.includes(q[0])))throw Error("Premature repetition");
   history=rememberQuestions(history,round);
 }
 const oldest=pool.map(q=>q[0]);
 const round=makeRound(pool,"easy",oldest);
 if(round.some(q=>!oldest.slice(0,5).includes(q[0])))throw Error("Oldest priority failed");
})()`);
assert.equal(JSON.stringify(run('makeDailyRound("2027-01-03")')),JSON.stringify(reload.eval('makeDailyRound("2027-01-03")')));
console.log('PASS v0.9: shared persisted history; exit and reload; no repeats until eligible pool exhausted; oldest fallback; category labels and deterministic daily.');
