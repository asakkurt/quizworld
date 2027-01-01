const fs=require('fs'), vm=require('vm'), assert=require('node:assert/strict');
const root=require('node:path').resolve(__dirname,'..');
const html=fs.readFileSync(root+'/index.html','utf8');
for(const [,path] of html.matchAll(/(?:src|href)="([^"#]+\.(?:js|css))"/g)) assert(fs.existsSync(root+'/'+path),path);
const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
function makeEl(){
 const classes=new Set(),handlers={};
 return {children:[],style:{},textContent:'',disabled:false, classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)}, addEventListener:(name,fn)=>handlers[name]=fn,click(){if(!this.disabled)handlers.click?.()},appendChild(el){this.children.push(el)},set innerHTML(value){this.children=[]}, get innerHTML(){return ''}};
}
const elements=Object.fromEntries(ids.map(id=>[id,makeEl()]));
elements.quiz.classList.add('hidden');elements.result.classList.add('hidden');elements['next-btn'].classList.add('hidden');
const localStorage=new Map();let tick=null,confirmExit=true;
const context=vm.createContext({window:{confirm:()=>confirmExit},document:{getElementById:id=>elements[id],createElement:makeEl},localStorage:{getItem:k=>localStorage.get(k),setItem:(k,v)=>localStorage.set(k,v)},setInterval:fn=>{tick=fn;return 1},clearInterval:()=>{tick=null}});
for(const path of ['js/questions.js','js/app.js']) vm.runInContext(fs.readFileSync(root+'/'+path,'utf8'),context);
const data=vm.runInContext('QUIZ_DATA',context);
const hidden=id=>elements[id].classList.contains('hidden');
const click=(id,i)=>i===undefined?elements[id].click():elements[id].children[i].click();
assert.equal(Object.keys(data).length,7);assert.equal(elements.categories.children.length,7);
assert(!hidden('home')&&hidden('quiz')&&hidden('result'));
Object.entries(data).forEach(([name,cat],i)=>{
 assert.equal(cat.questions.length,5);click('categories',i);assert(!hidden('quiz'));
 for(const [j,[question,answers,correct]] of cat.questions.entries()){
  assert.equal(answers.length,4);assert(correct>=0&&correct<4);
  assert.equal(elements.question.textContent,question);
  assert.equal(elements.progress.textContent,`${j+1} / 5`);
  assert.equal(elements.timer.textContent,15);assert(hidden('next-btn'));assert(!elements.timer.classList.contains('urgent'));
  assert.equal(elements['current-score'].textContent,j*10);
  click('answers',correct);assert.equal(elements['current-score'].textContent,(j+1)*10);
  assert(elements.answers.children.every(b=>b.disabled));
  assert(elements.answers.children[correct].classList.contains('correct'));
  assert(!hidden('next-btn'));click('next-btn');
 }
 assert(!hidden('result'));assert.equal(elements['final-score'].textContent,50);assert.equal(elements['best-score'].textContent,50);
 click('home-btn');assert(!hidden('home'));
});
assert.equal(localStorage.get('quizworld-best-score-v1'),'50');
click('categories',0);click('answers',0);assert(elements.answers.children[0].classList.contains('wrong'));click('next-btn');
for(let i=0;i<10;i++)tick();assert(elements.timer.classList.contains('urgent'));
for(let i=0;i<5;i++)tick();
assert.equal(elements.timer.textContent,0);assert(elements.feedback.textContent.includes('Süre doldu'));assert(elements.answers.children.every(b=>b.disabled));click('next-btn');
for(let i=0;i<3;i++){click('answers',data['Genel Kültür'].questions[i+2][2]);click('next-btn');}
assert.equal(elements['final-score'].textContent,30);click('again-btn');assert.equal(elements.progress.textContent,'1 / 5');
assert.equal(vm.runInContext('score',context),0);
confirmExit=false;click('exit-quiz');assert(!hidden('quiz'));assert(tick);
confirmExit=true;click('brand-home');assert(!hidden('home'));assert.equal(tick,null);
click('quick-play');assert(!hidden('quiz'));assert(Object.keys(data).includes(elements['category-label'].textContent));assert.equal(elements['current-score'].textContent,0);
click('exit-quiz');assert(!hidden('home'));assert.equal(tick,null);
console.log('PASS: all script/CSS paths; 7 categories, 35 questions; full quizzes; scoring; record storage; wrong answer; timer expiry; replay; home navigation; live score; random category; exit confirmation and timer shutdown.');
