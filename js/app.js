const $ = id => document.getElementById(id);
const home = $("home"), quiz = $("quiz"), result = $("result");
const BEST_KEY = "quizworld-best-score-v1", PROFILE_KEY = "quizworld-profile-v1";
function readStorage(key) { try { return localStorage.getItem(key); } catch { return null; } }
function saveStorage(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } }
let profile = parseProfile(readStorage(PROFILE_KEY));
let best = safeCount(Number(readStorage(BEST_KEY) || 0));
let category = "", difficulty = "mixed", questions = [], index = 0, score = 0, correctCount = 0, timeoutCount = 0;
let streak = 0, bestStreak = 0, timerId = null, seconds = 15, locked = true, roundRecorded = false;
const recent = new Map();

function show(section) {
  [home, quiz, result].forEach(el => el.classList.add("hidden"));
  section.classList.remove("hidden");
}
function renderProfile() {
  const level = Math.floor(profile.xp / XP_PER_LEVEL) + 1, xp = profile.xp % XP_PER_LEVEL;
  $("best-score").textContent = best;
  $("player-level").textContent = level;
  $("player-xp").textContent = `${xp} / ${XP_PER_LEVEL} XP`;
  $("xp-fill").style.width = `${xp / XP_PER_LEVEL * 100}%`;
  $("total-rounds").textContent = profile.rounds;
  $("total-accuracy").textContent = profile.answered ? `${Math.round(profile.correct / profile.answered * 100)}%` : "—";
  $("total-streak").textContent = profile.bestStreak;
}
function renderCategories() {
  const wrap = $("categories");
  $("category-count").textContent = `${Object.keys(QUIZ_DATA).length} kategori · ${Object.values(QUIZ_DATA).reduce((n,c)=>n+c.questions.length,0)} soru`;
  Object.entries(QUIZ_DATA).forEach(([name,data]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "category";
    btn.innerHTML = `<span class="category-icon" aria-hidden="true">${data.icon}</span><span class="category-name">${name}</span><span class="category-detail">${data.questions.length} soru</span><span class="category-arrow" aria-hidden="true">→</span>`;
    btn.addEventListener("click", () => startQuiz(name, $("difficulty").value));
    wrap.appendChild(btn);
  });
}
function startQuiz(name, selected = "mixed") {
  difficulty = Object.hasOwn(LEVELS, selected) ? selected : "mixed";
  category = name;
  const recentKey = `${category}|${difficulty}`;
  questions = makeRound(QUIZ_DATA[name].questions, difficulty, recent.get(recentKey) || []);
  recent.set(recentKey, questions.map(q => q[0]));
  index = score = correctCount = timeoutCount = streak = bestStreak = 0;
  roundRecorded = false;
  $("category-label").textContent = `${name} · ${LEVELS[difficulty]}`;
  $("current-score").textContent = 0;
  $("current-streak").textContent = 0;
  show(quiz);
  renderQuestion();
}
function renderQuestion() {
  locked = false;
  seconds = 15;
  $("timer").classList.remove("urgent");
  $("timer").textContent = seconds;
  $("feedback").textContent = "";
  $("next-btn").classList.add("hidden");
  $("progress").textContent = `${index+1} / ${questions.length}`;
  $("progress-bar").style.width = `${index/questions.length*100}%`;
  const [q, answers, , level] = questions[index];
  $("question").textContent = q;
  $("question-level").textContent = LEVELS[level];
  const wrap = $("answers");
  wrap.innerHTML = "";
  answers.forEach((answer,i) => {
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "answer";
    btn.textContent = `${String.fromCharCode(65+i)}. ${answer}`;
    btn.addEventListener("click", () => chooseAnswer(i));
    wrap.appendChild(btn);
  });
  clearInterval(timerId);
  timerId = setInterval(() => {
    seconds--;
    $("timer").textContent = seconds;
    if (seconds <= 5) $("timer").classList.add("urgent");
    if (seconds <= 0) { clearInterval(timerId); chooseAnswer(-1); }
  }, 1000);
}
function chooseAnswer(choice) {
  if (locked || quiz.classList.contains("hidden")) return;
  locked = true; clearInterval(timerId);
  const correct = questions[index][2], buttons = [...$("answers").children];
  buttons.forEach((b,i) => { b.disabled = true; if (i===correct) b.classList.add("correct"); else if (i===choice) b.classList.add("wrong"); });
  if (choice === correct) {
    score += 10; correctCount++; streak++; bestStreak = Math.max(bestStreak, streak);
    $("current-score").textContent = score;
    $("feedback").textContent = streak >= 2 ? `🔥 ${streak} doğru üst üste! +10 puan` : "🎉 Doğru cevap! +10 puan";
    $("feedback").style.color = "#116747";
  } else {
    streak = 0;
    if (choice === -1) timeoutCount++;
    $("feedback").textContent = choice === -1 ? "⏰ Süre doldu!" : "🙂 Bu kez olmadı. Doğru cevap işaretlendi.";
    $("feedback").style.color = "#a72c48";
  }
  $("current-streak").textContent = streak;
  $("progress-bar").style.width = `${(index+1)/questions.length*100}%`;
  $("next-btn").textContent = index === questions.length-1 ? "Sonucu gör →" : "Sonraki soru →";
  $("next-btn").classList.remove("hidden");
}
$("next-btn").addEventListener("click", () => {
  if (!locked || quiz.classList.contains("hidden")) return;
  if (index < questions.length-1) { index++; renderQuestion(); } else finishQuiz();
});
function finishQuiz() {
  if (roundRecorded) return;
  roundRecorded = true;
  clearInterval(timerId);
  const oldLevel = Math.floor(profile.xp / XP_PER_LEVEL) + 1;
  best = Math.max(best, score);
  const bestSaved = saveStorage(BEST_KEY, String(best));
  profile = recordRound(profile, category, correctCount, questions.length, bestStreak);
  const profileSaved = saveStorage(PROFILE_KEY, JSON.stringify(profile));
  renderProfile();
  $("final-score").textContent = score;
  $("result-heading").textContent = correctCount === questions.length ? "Mükemmel sonuç!" : correctCount === 0 ? "Bir sonraki yarışmada daha iyisi!" : "Yarışma tamamlandı!";
  $("result-detail").textContent = `${category} · ${LEVELS[difficulty]} · ${questions.length} soru`;
  $("result-correct").textContent = correctCount;
  $("result-wrong").textContent = questions.length - correctCount - timeoutCount;
  $("result-timeout").textContent = timeoutCount;
  $("result-xp").textContent = `+${score} XP`;
  const newLevel = Math.floor(profile.xp / XP_PER_LEVEL) + 1;
  $("level-up").textContent = newLevel > oldLevel ? `🎉 Seviye ${newLevel} açıldı!` : "";
  $("storage-note").textContent = bestSaved && profileSaved ? "" : "Bu tarayıcı ilerlemeyi kaydedemedi. Puanın yalnızca bu oturumda saklanıyor.";
  show(result);
}
$("again-btn").addEventListener("click", () => startQuiz(category, difficulty));
function goHome() {
  if (!quiz.classList.contains("hidden") && !window.confirm("Yarışmadan çıkarsan bu turdaki puanın ve XP'n kaydedilmez. Çıkmak istiyor musun?")) return;
  clearInterval(timerId); locked = true; show(home);
}
$("home-btn").addEventListener("click", goHome);
$("brand-home").addEventListener("click", goHome);
$("exit-quiz").addEventListener("click", goHome);
$("quick-play").addEventListener("click", () => {
  const names = Object.keys(QUIZ_DATA);
  startQuiz(names[Math.floor(Math.random()*names.length)], $("difficulty").value);
});
renderProfile();
renderCategories();
