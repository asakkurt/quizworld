/* Pure game rules. No DOM or storage dependency. */
const LEVELS = { mixed: "Karma", easy: "Kolay", medium: "Orta", hard: "Zor" };
const ROUND_SIZE = 5;
const XP_PER_LEVEL = 100;
function shuffled(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function makeRound(pool, difficulty, previous = [], random = Math.random) {
  const take = (rows, n) => {
    const unseen = shuffled(rows.filter(q => !previous.includes(q[0])), random);
    const seen = shuffled(rows.filter(q => previous.includes(q[0])), random);
    return [...unseen, ...seen].slice(0, n);
  };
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
function emptyProfile() { return { rounds:0, answered:0, correct:0, xp:0, bestStreak:0, categories:{} }; }
function safeCount(value) { return Number.isSafeInteger(value) && value >= 0 ? value : 0; }
function parseProfile(raw) {
  const fresh = emptyProfile();
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object") return fresh;
    for (const key of ["rounds", "answered", "correct", "xp", "bestStreak"]) fresh[key] = safeCount(value[key]);
    fresh.correct = Math.min(fresh.correct, fresh.answered);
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
function recordRound(profile, category, correctCount, total, streak) {
  const old = profile.categories[category] || {rounds:0,answered:0,correct:0};
  return {
    rounds: profile.rounds + 1,
    answered: profile.answered + total,
    correct: profile.correct + correctCount,
    xp: profile.xp + 10 * correctCount,
    bestStreak: Math.max(profile.bestStreak, streak),
    categories: { ...profile.categories, [category]: { rounds:old.rounds+1, answered:old.answered+total, correct:old.correct+correctCount } }
  };
}
