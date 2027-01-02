const $ = id => document.getElementById(id);
const home = $("home"), quiz = $("quiz"), result = $("result");
const BEST_KEY = "quizworld-best-score-v1", PROFILE_KEY = "quizworld-profile-v1";
function readStorage(key) { try { return localStorage.getItem(key); } catch { return null; } }
function saveStorage(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } }
let profile = parseProfile(readStorage(PROFILE_KEY));
let best = Math.max(safeCount(Number(readStorage(BEST_KEY) || 0)),profile.modes.classic.best);
profile.modes.classic.best=best;
let category = "", difficulty = "mixed", mode = "classic", roundDay = "", questions = [], responses = [], index = 0, score = 0, correctCount = 0, timeoutCount = 0;
let memberRound=null;
let streak = 0, bestStreak = 0, timerId = null, seconds = 15, locked = true, roundRecorded = false;
const HISTORY_KEY = "quizworld-question-history-v1";
let recent = parseQuestionHistory(readStorage(HISTORY_KEY));
function getRecentQuestions() {
  // Merge browser-tab histories without discarding in-memory history if storage is blocked.
  const saved=parseQuestionHistory(readStorage(HISTORY_KEY));
  if(saved.length)recent=rememberQuestions(recent,saved.map(q=>[q]));
  return recent;
}
function saveRecentQuestions(rows) {
  recent=rememberQuestions(getRecentQuestions(),rows);
  saveStorage(HISTORY_KEY,JSON.stringify(recent));
}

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
  const today = dateKey(), daily = profile.dailyResults[today];
  $("marathon-record").textContent = `Rekor: ${profile.modes.marathon.best} puan`;
  $("daily-status").textContent = daily ? `Bugün: ${daily.score} / 100 puan` : "Bugün hazır";
  $("daily-streak").textContent = `🔥 ${dailyStreak(profile.dailyResults,today)} gün seri`;
  $("daily-btn").textContent = daily ? "Sonucu gör →" : "Başla →";
}
function renderCategories() {
  const wrap = $("categories");
  $("category-count").textContent = `${Object.keys(QUIZ_DATA).length} kategori`;
  Object.entries(QUIZ_DATA).forEach(([name,data]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "category";
    btn.innerHTML = `<span class="category-icon" aria-hidden="true">${data.icon}</span><span class="category-name">${name}</span><span class="category-arrow" aria-hidden="true">→</span>`;
    btn.addEventListener("click", () => startQuiz(name, $("difficulty").value));
    wrap.appendChild(btn);
  });
}
function startQuiz(name, selected = "mixed") {
  mode = "classic"; roundDay = "";
  difficulty = Object.hasOwn(LEVELS, selected) ? selected : "mixed";
  category = name;
  questions = makeRound(QUIZ_DATA[name].questions, difficulty, getRecentQuestions()).map(q=>[...q,name]);
  saveRecentQuestions(questions);
  beginRound();
}
function startMarathon() {
  mode = "marathon"; difficulty="mixed"; category=""; roundDay="";
  questions = makeMultiRound(Math.random, getRecentQuestions());
  saveRecentQuestions(questions);
  beginRound();
}
function refreshSavedProfile() {
  const raw = readStorage(PROFILE_KEY);
  if (raw !== null && raw !== undefined) {
    try { JSON.parse(raw); profile = parseProfile(raw); } catch { /* retain current progress */ }
  }
  best = Math.max(best,safeCount(Number(readStorage(BEST_KEY)||0)),profile.modes.classic.best);
  profile.modes.classic.best=best;
}
function startDaily() {
  refreshSavedProfile();
  mode="daily"; difficulty="mixed"; category=""; roundDay=dateKey();
  const saved=profile.dailyResults[roundDay];
  if (saved) {
    questions=makeDailyRound(roundDay);
    score=saved.score; correctCount=saved.correct; timeoutCount=saved.timeout;
    renderProfile();
    renderResult("Bugünkü yarışman", score+DAILY_BONUS, "", "", true);
    return;
  }
  questions=makeDailyRound(roundDay);
  beginRound();
}
function beginRound() {
  index = score = correctCount = timeoutCount = streak = bestStreak = 0;
  responses = [];
  roundRecorded = false;
  memberRound=window.QuizWorldMembers?.beginRound()||null;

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
  const [q, answers, , level, questionCategory] = questions[index];
  $("category-label").textContent = mode==="classic" ? `${category} · ${LEVELS[difficulty]}` : `${MODE_NAMES[mode]} · ${questionCategory}`;
  $("question").textContent = q;
  setReportQuestion(q);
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
  responses.push({category:questions[index][4],correct:choice===correct,question:questions[index][0],answer:choice===-1?null:questions[index][1][choice]});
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
  refreshSavedProfile();
  if (mode==="daily" && profile.dailyResults[roundDay]) {
    const saved=profile.dailyResults[roundDay];
    score=saved.score;correctCount=saved.correct;timeoutCount=saved.timeout;
    renderProfile();
    renderResult("Bugünkü yarışman",score+DAILY_BONUS,"","",true);
    return;
  }
  const oldLevel = Math.floor(profile.xp / XP_PER_LEVEL) + 1;
  let bestSaved=true;
  if (mode==="classic") {
    best = Math.max(best,score);
    bestSaved=saveStorage(BEST_KEY,String(best));
  }
  const bonus=mode==="daily" ? DAILY_BONUS : 0;
  profile=recordRound(profile,mode,responses,bestStreak,bonus);
  if (mode==="daily") profile.dailyResults[roundDay]={correct:correctCount,timeout:timeoutCount,score};
  const profileSaved=saveStorage(PROFILE_KEY,JSON.stringify(profile));
  renderProfile();
  const newLevel=Math.floor(profile.xp/XP_PER_LEVEL)+1;
  const heading=correctCount===questions.length ? "Mükemmel sonuç!" : correctCount===0 ? "Bir sonraki yarışmada daha iyisi!" : "Yarışma tamamlandı!";
  renderResult(heading,score+bonus,newLevel>oldLevel?`🎉 Seviye ${newLevel} açıldı!`:"",bestSaved&&profileSaved?"":"Bu tarayıcı ilerlemeyi kaydedemedi. Puanın yalnızca bu oturumda saklanıyor.");
  const round=memberRound;
  if(round&&window.QuizWorldMembers){
    $("member-round-status").textContent="Hesap XP'si kaydediliyor…";
    window.QuizWorldMembers.submitRound(round,mode,responses).then(message=>{
      if(memberRound===round&&!result.classList.contains("hidden"))$("member-round-status").textContent=message||"Hesap XP'si kaydedilemedi; oyun sonucun cihazında duruyor.";
    });
  }
}
function renderResult(heading, earnedXP, levelText, storageText, archived=false) {
  $("final-score").textContent=score;
  $("result-heading").textContent=heading;
  $("result-detail").textContent=mode==="classic" ? `${category} · ${LEVELS[difficulty]} · ${questions.length} soru` : `${MODE_NAMES[mode]} · ${questions.length} soru${mode==="daily"?" · "+roundDay:""}`;
  $("result-correct").textContent=correctCount;
  $("result-wrong").textContent=questions.length-correctCount-timeoutCount;
  $("result-timeout").textContent=timeoutCount;
  $("result-xp").textContent=archived ? `Günün kazancı: +${earnedXP} XP` : `+${earnedXP} XP`;
  $("level-up").textContent=levelText || (mode==="daily" ? "20 XP günlük tamamlama bonusu dahil." : "");
  $("storage-note").textContent=storageText;
  $("member-round-status").textContent="";
  if (mode==="daily") $("again-btn").classList.add("hidden"); else $("again-btn").classList.remove("hidden");
  show(result);
}
$("again-btn").addEventListener("click", () => { if(mode==="marathon") startMarathon(); else if(mode==="classic") startQuiz(category,difficulty); });
$("marathon-btn").addEventListener("click",startMarathon);
$("daily-btn").addEventListener("click",startDaily);
function goHome() {
  if (!quiz.classList.contains("hidden") && !window.confirm("Yarışmadan çıkarsan bu turdaki puanın ve XP'n kaydedilmez. Çıkmak istiyor musun?")) return;
  clearInterval(timerId); locked = true; renderProfile(); show(home);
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
