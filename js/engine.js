/* Pure game rules. No DOM or storage dependency. */
const LEVELS = { mixed: "Karma", easy: "Kolay", medium: "Orta", hard: "Zor" };
const ROUND_SIZE = 5;
const XP_PER_LEVEL = 100;
const MODE_NAMES = { classic:"Klasik", marathon:"Maraton", daily:"Günlük Yarışma" };
const MULTI_SIZE = 10, DAILY_BONUS = 20;
function makeMultiRound(random = Math.random, previous = [], bank = QUIZ_DATA) {
  const names = Object.keys(bank);
  const categories = [];
  while (categories.length < MULTI_SIZE) categories.push(...shuffled(names,random).slice(0,MULTI_SIZE-categories.length));
  const levels = shuffled(["easy","easy","easy","easy","medium","medium","medium","medium","hard","hard"], random);
  const used = new Set();
  return categories.map((name,i) => {
    const pool = bank[name].questions.filter(q => q[3] === levels[i] && !used.has(q[0]));
    const [question,answers,correct,level] = prioritizeUnseen(pool, previous, random)[0];
    used.add(question);
    const options = shuffled(answers.map((answer,j)=>({answer,correct:j===correct})),random);
    return [question,options.map(x=>x.answer),options.findIndex(x=>x.correct),level,name];
  });
}
function dateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone:"Europe/Istanbul", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(date);
  const get = type => parts.find(x=>x.type===type).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
function priorDay(key) {
  const date = new Date(key + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate()-1);
  return date.toISOString().slice(0,10);
}
function seededRandom(seed) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0),16777619) >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let n = Math.imul(state ^ state >>> 15,1 | state);
    n = (n + Math.imul(n ^ n >>> 7,61 | n)) ^ n;
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}
function makeDailyRound(key) {
  // Published daily rounds through Jan 2 retain the original catalogue/order.
  const legacy = key < "2027-01-03";
  const bank = legacy ? Object.fromEntries(Object.entries(QUIZ_DATA).map(([name,cat])=>[
    name,{...cat,questions:cat.questions.slice(0,name==="Sinema & Dizi"?142:143)}
  ])) : QUIZ_DATA;
  return makeMultiRound(seededRandom((legacy?"quizworld-daily-v1:":"quizworld-daily-v2:")+key),[],bank);
}
function dailyStreak(results, key) {
  let day = Object.hasOwn(results,key) ? key : priorDay(key), count=0;
  while (Object.hasOwn(results,day)) { count++; day=priorDay(day); }
  return count;
}
function shuffled(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
// Shared history is oldest first. Unseen questions always precede repeated ones.
function prioritizeUnseen(rows, previous, random=Math.random) {
  const ranks=new Map(previous.map((text,i)=>[text,i]));
  const unseen=rows.filter(q=>!ranks.has(q[0]));
  const seen=rows.filter(q=>ranks.has(q[0])).sort((a,b)=>ranks.get(a[0])-ranks.get(b[0]));
  // Avoid consuming random numbers for an empty list; legacy daily remains deterministic.
  return [...shuffled(unseen,random),...seen];
}
const validQuestionTexts=()=>new Set(Object.values(QUIZ_DATA).flatMap(cat=>cat.questions.map(q=>q[0])));
function parseQuestionHistory(raw) {
  try {
    const value=JSON.parse(raw);
    if(!Array.isArray(value))return [];
    const valid=validQuestionTexts();
    return [...new Set(value.filter(q=>typeof q==="string"&&valid.has(q)))];
  } catch{return [];}
}
function rememberQuestions(history,questions) {
  const next=questions.map(q=>q[0]), seen=new Set(next);
  return [...history.filter(q=>!seen.has(q)),...next];
}
function makeRound(pool, difficulty, previous = [], random = Math.random) {
  const take = (rows, n) => prioritizeUnseen(rows,previous,random).slice(0,n);
  let chosen = difficulty === "mixed"
    ? [...take(pool.filter(q => q[3] === "easy"), 2),
       ...take(pool.filter(q => q[3] === "medium"), 2),
       ...take(pool.filter(q => q[3] === "hard"), 1)]
    : take(pool.filter(q => q[3] === difficulty), ROUND_SIZE);
  if (chosen.length !== ROUND_SIZE) throw new Error("Bu zorlukta yeterli soru bulunamadı.");
  return shuffled(chosen, random).map(([question, answers, correct, level]) => {
    const options = shuffled(answers.map((answer, i) => ({ answer, correct: i === correct })), random);
    return [question, options.map(x => x.answer), options.findIndex(x => x.correct), level];
  });
}
function emptyProfile() {
  return { rounds:0, answered:0, correct:0, xp:0, bestStreak:0, categories:{},
    modes:{classic:{rounds:0,best:0},marathon:{rounds:0,best:0},daily:{rounds:0,best:0}}, dailyResults:{} };
}
function safeCount(value) { return Number.isSafeInteger(value) && value >= 0 ? value : 0; }
function parseProfile(raw) {
  const fresh = emptyProfile();
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object") return fresh;
    for (const key of ["rounds", "answered", "correct", "xp", "bestStreak"]) fresh[key] = safeCount(value[key]);
    fresh.correct = Math.min(fresh.correct, fresh.answered);
    // Migrate completed v0.3 rounds to classic mode, retaining all XP and statistics.
    fresh.modes.classic.rounds = fresh.rounds;
    for (const mode of Object.keys(MODE_NAMES)) {
      const stats = value.modes?.[mode];
      if (!stats || typeof stats !== "object") continue;
      fresh.modes[mode] = { rounds:safeCount(stats.rounds),best:Math.min(mode==="classic"?50:100,safeCount(stats.best)) };
    }
    if (value.dailyResults && typeof value.dailyResults === "object") {
      for (const [day,row] of Object.entries(value.dailyResults)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !row || typeof row !== "object") continue;
        const stamp = new Date(day+"T00:00:00Z");
        if (!Number.isFinite(stamp.getTime()) || stamp.toISOString().slice(0,10)!==day) continue;
        const correct = Math.min(MULTI_SIZE,safeCount(row.correct));
        fresh.dailyResults[day] = {correct,timeout:Math.min(MULTI_SIZE-correct,safeCount(row.timeout)),score:correct*10};
      }
    }
    for (const name of Object.keys(QUIZ_DATA)) {
      if (!value.categories || typeof value.categories !== "object" || !Object.hasOwn(value.categories,name)) continue;
      const data = value.categories[name];
      if (!data || typeof data !== "object") continue;
      const answered = safeCount(data.answered);
      fresh.categories[name] = { rounds:safeCount(data.rounds), answered, correct:Math.min(answered,safeCount(data.correct)) };
    }
  } catch { /* Missing or corrupted storage starts a new profile. */ }
  return fresh;
}
function recordRound(profile, mode, responses, streak, bonus=0) {
  const correctCount = responses.filter(r=>r.correct).length;
  const categories = {...profile.categories};
  const touched = new Set();
  for (const response of responses) {
    const name = response.category;
    const old = categories[name] || {rounds:0,answered:0,correct:0};
    categories[name] = {rounds:old.rounds+(touched.has(name)?0:1),answered:old.answered+1,correct:old.correct+(response.correct?1:0)};
    touched.add(name);
  }
  const oldMode = profile.modes[mode];
  return {
    ...profile,
    rounds: profile.rounds+1, answered:profile.answered+responses.length,
    correct:profile.correct+correctCount, xp:profile.xp+10*correctCount+bonus,
    bestStreak:Math.max(profile.bestStreak,streak),categories,
    modes:{...profile.modes,[mode]:{rounds:oldMode.rounds+1,best:Math.max(oldMode.best,correctCount*10)}}
  };
}
