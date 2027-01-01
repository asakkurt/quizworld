const REPORT_REASONS = new Set(["wrong_answer", "options", "unclear", "typo", "other"]);
function reportEndpoint(config) {
  try {
    const url = new URL(config.url);
    if (url.protocol !== "https:" || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname) ||
        url.port || url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
        !/^sb_publishable_[a-zA-Z0-9_-]+$/.test(config.publishableKey)) return null;
    return url.origin + "/rest/v1/rpc/submit_question_report";
  } catch { return null; }
}
async function submitQuestionReport(config, payload, fetcher = fetch) {
  const endpoint = reportEndpoint(config);
  if (!endpoint) throw Error("Bildirim sistemi henüz bağlanmadı.");
  if (!REPORT_REASONS.has(payload.p_reason) || typeof payload.p_question !== "string" ||
      !payload.p_question.trim() || payload.p_question.length > 600 ||
      typeof payload.p_note !== "string" || payload.p_note.length > 400 ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.p_request_id)) throw Error("Bildirim bilgilerini kontrol et.");
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(), 12000);
  try {
    const res = await fetcher(endpoint, {
      method:"POST", headers:{"apikey":config.publishableKey,"Content-Type":"application/json"},
      body:JSON.stringify(payload), signal:controller.signal, credentials:"omit", cache:"no-store"
    });
    if (!res.ok) throw Error("Bildirim gönderilemedi. Lütfen daha sonra tekrar dene.");
    const result = await res.json();
    if (result === "accepted") return true;
    if (result === "limited") throw Error("Bildirim sınırına ulaşıldı. Daha sonra tekrar dene.");
    throw Error("Bildirim doğrulanamadı. Lütfen daha sonra tekrar dene.");
  } finally { clearTimeout(timeout); }
}
const reportEl = id => document.getElementById(id);
const reportedQuestions = new Set();
let reportCurrent = "", reportSnapshot = "", reportPending = false, reportRequest = null;
function setReportQuestion(question) {
  reportCurrent=question;
  const btn=reportEl("report-question");
  btn.disabled=reportedQuestions.has(question);
  btn.textContent=btn.disabled?"✓ Bildirim gönderildi":"⚑ Hatalı soru bildir";
}
const reportDialog=reportEl("report-dialog");
function closeReportDialog() { if (!reportPending && reportDialog.open) reportDialog.close(); }
reportEl("report-question").addEventListener("click",()=>{
  if (!reportCurrent || reportedQuestions.has(reportCurrent) || reportPending || reportDialog.open) return;
  reportSnapshot=reportCurrent;
  reportRequest=null;
  reportEl("report-preview").textContent=reportSnapshot;
  reportEl("report-reason").value="";
  reportEl("report-note").value="";
  reportEl("report-status").textContent="";
  reportEl("report-submit").disabled=!reportEndpoint(REPORT_CONFIG);
  if (!reportEndpoint(REPORT_CONFIG)) reportEl("report-status").textContent="Bildirim sistemi henüz bağlanmadı.";
  reportDialog.showModal();
});
reportEl("report-close").addEventListener("click",closeReportDialog);
reportDialog.addEventListener("cancel",event=>{if(reportPending)event.preventDefault();});
reportEl("report-form").addEventListener("submit",async event=>{
  event.preventDefault();
  if(reportPending || !reportDialog.open || !reportEndpoint(REPORT_CONFIG))return;
  const reason=reportEl("report-reason").value, note=reportEl("report-note").value.trim();
  if(!REPORT_REASONS.has(reason) || note.length>400)return;
  // Preserve the request ID across retries of the same payload.
  if(!reportRequest || reportRequest.p_reason!==reason || reportRequest.p_note!==note) {
    if (!globalThis.crypto?.randomUUID) {
      reportEl("report-status").textContent="Bildirim için güvenli bir bağlantı gerekiyor.";return;
    }
    reportRequest={p_question:reportSnapshot,p_reason:reason,p_note:note,p_request_id:crypto.randomUUID()};
  }
  reportPending=true;
  const controls=["report-submit","report-close","report-reason","report-note"].map(reportEl);
  controls.forEach(el=>el.disabled=true);
  reportEl("report-status").textContent="Gönderiliyor…";
  let accepted=false;
  try {
    await submitQuestionReport(REPORT_CONFIG,reportRequest);
    reportedQuestions.add(reportSnapshot);
    setReportQuestion(reportCurrent);
    accepted=true;
    reportEl("report-status").textContent="Teşekkürler! Bildirim inceleme için kaydedildi.";
  } catch(error) {
    reportEl("report-status").textContent=error.name==="AbortError"?"Bağlantı zaman aşımına uğradı. Tekrar deneyebilirsin.":error.message;
  } finally {
    reportPending=false;
    controls.forEach(el=>el.disabled=false);
    if(accepted){reportEl("report-submit").disabled=true;reportEl("report-reason").disabled=true;reportEl("report-note").disabled=true;}
  }
});
reportDialog.addEventListener("close",()=>{reportEl("report-reason").disabled=false;reportEl("report-note").disabled=false;});
