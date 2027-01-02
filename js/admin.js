/* Dedicated, memory-only admin client. Backend checks each privileged operation. */
(() => {
 const $=id=>document.getElementById(id), show=(id,on)=>{$(id).hidden=!on;};
 const notice=(s,error=false)=>{$("status").textContent=s;$("status").dataset.error=String(error);};
 const labels={new:"Yeni",reviewing:"İnceleniyor",resolved:"Çözüldü",dismissed:"Reddedildi"};
 const reasons={wrong_answer:"Yanlış cevap",options:"Şıklar",unclear:"Anlaşılmıyor",typo:"Yazım hatası",other:"Diğer"};
 const stats=["members","rounds","open_reports","reports"];
 if(window.top!==window.self){show("login",false);notice("Yönetim panelini doğrudan kendi adresinde aç.",true);return;}
 if(!window.supabase?.createClient||typeof REPORT_CONFIG==="undefined"){notice("Yönetim bağlantısı kullanılamıyor.",true);return;}
 const client=window.supabase.createClient(REPORT_CONFIG.url,REPORT_CONFIG.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"quizworld-admin-memory-v014"}});
 let signed=false,busy=false,factor=null,offset=0,idle,expiry,rowsCount=0,revision=0;
 function clearData(){show("dashboard",false);$("report-list").replaceChildren();stats.forEach(k=>$(k).textContent="—");}
 function clearMfa(){factor=null;show("enroll",false);show("enroll-button",true);show("mfa-form",false);show("qr",false);show("manual",false);$("qr").removeAttribute("src");$("manual").textContent="";$("otp").value="";}
 async function logout(msg="",error=false){
  signed=false;revision++;clearTimeout(idle);clearTimeout(expiry);clearData();clearMfa();show("mfa",false);show("logout",false);show("login",true);$("password").value="";notice(msg,error);
  try{await client.auth.signOut({scope:"local"});}catch{}
 }
 function activity(){if(signed){clearTimeout(idle);idle=setTimeout(()=>void logout("Oturum hareketsizlik nedeniyle kapatıldı."),600000);}}
 for(const e of ["pointerdown","keydown"])document.addEventListener(e,activity,{passive:true});
 window.addEventListener("pagehide",()=>{clearData();clearMfa();});
 window.addEventListener("pageshow",e=>{if(e.persisted)window.location.reload();});
 async function work(fn){
  if(busy)return;busy=true;document.querySelectorAll("button,input,select").forEach(e=>e.disabled=true);
  try{await fn();}catch{await logout("İşlem tamamlanamadı veya yetki geçersiz. Yeniden giriş yap.",true);}
  finally{busy=false;document.querySelectorAll("button,input,select").forEach(e=>e.disabled=false);$("prev").disabled=offset===0;$("next").disabled=rowsCount<25;}
 }
 async function rpc(name,args={}){
  const rev=revision;const {data,error}=await client.rpc(name,args);
  if(error||!signed||rev!==revision)throw Error("denied");return data;
 }
 async function gate(){
  const a=await rpc("qw_admin_access");clearData();clearMfa();
  if(a?.state==="denied"){await logout("Bu hesap yönetim paneline erişemez.",true);return;}
  show("login",false);show("logout",true);show("mfa",true);
  if(a?.state==="ready"){show("mfa",false);show("dashboard",true);notice("");offset=0;await load();return;}
  if(a?.state==="mfa"&&typeof a.factor_id==="string"){factor=a.factor_id;$("mfa-desc").textContent="Onaylı doğrulayıcı uygulamandaki güncel kodu gir.";show("mfa-form",true);notice("");return;}
  if(a?.state!=="setup")throw Error("denied");
  const {data,error}=await client.auth.mfa.listFactors();if(error||!signed)throw Error("denied");
  if((data?.totp??[]).some(f=>f.status==="verified")){
   $("mfa-desc").textContent="Doğrulayıcı kuruldu. Proje sahibinin cihazı ayrıca onaylaması gerekiyor.";notice("Onay bekleniyor. Yönetim verileri kapalı.");
  }else{$("mfa-desc").textContent="Doğrulayıcı uygulamanı kur. Proje sahibi daha sonra cihazı onaylayacak.";show("enroll",true);notice("");}
 }
 async function load(){
  const overview=await rpc("qw_admin_overview");
  const rows=await rpc("qw_admin_reports",{p_status:$("filter").value,p_offset:offset});
  if(!Array.isArray(rows))throw Error("invalid");
  stats.forEach(k=>$(k).textContent=Number.isSafeInteger(overview?.[k])?String(overview[k]):"—");
  const list=$("report-list");list.replaceChildren();rowsCount=rows.length;
  for(const row of rows){
   const article=document.createElement("article");article.className="report";
   const title=document.createElement("strong");title.textContent=row.question_text;
   const meta=document.createElement("small");meta.textContent=(reasons[row.reason]||"Diğer")+" · "+new Date(row.created_at).toLocaleString("tr-TR");
   const note=document.createElement("p");note.textContent=row.note||"Açıklama yok.";
   const controls=document.createElement("div");controls.className="report-controls";
   const select=document.createElement("select");select.setAttribute("aria-label","Bildirim durumu");
   for(const [k,v] of Object.entries(labels)){const opt=document.createElement("option");opt.value=k;opt.textContent=v;select.append(opt);}
   select.value=row.status;
   const button=document.createElement("button");button.type="button";button.textContent="Durumu kaydet";
   button.addEventListener("click",()=>void work(async()=>{
    if(select.value===row.status)return;
    const updated=await rpc("qw_admin_update_report",{p_id:row.request_id,p_previous:row.status,p_status:select.value});
    notice(updated?"Bildirim durumu kaydedildi.":"Bildirim değişmiş. Liste yenilendi.",!updated);await load();
   }));
   controls.append(select,button);article.append(title,document.createElement("br"),meta,note,controls);list.append(article);
  }
  if(!rows.length)notice("Bu filtrede bildirim yok.");
  $("page").textContent=(Math.floor(offset/25)+1)+". sayfa";
 }
 $("login-form").addEventListener("submit",e=>{e.preventDefault();void work(async()=>{
  const email=$("email").value.trim(),password=$("password").value;$("password").value="";
  const {error}=await client.auth.signInWithPassword({email,password});if(error){notice("E-posta veya şifre hatalı ya da giriş tamamlanamadı.",true);return;}
  signed=true;revision++;activity();expiry=setTimeout(()=>void logout("Yönetim oturumunun süresi doldu."),1800000);await gate();
 });});
 $("enroll-button").addEventListener("click",()=>void work(async()=>{
  const {data,error}=await client.auth.mfa.enroll({factorType:"totp",friendlyName:"QuizWorld yönetim"});if(error||!signed)throw Error("enroll");
  factor=data.id;
  if(typeof data.totp?.qr_code==="string"&&data.totp.qr_code.startsWith("data:image/")){$("qr").src=data.totp.qr_code;show("qr",true);}
  $("manual").textContent="Manuel kurulum anahtarı: "+data.totp.secret;show("manual",true);show("enroll-button",false);show("mfa-form",true);notice("Kodu veya kurulum anahtarını kimseyle paylaşma.");
 }));
 $("mfa-form").addEventListener("submit",e=>{e.preventDefault();void work(async()=>{
  const code=$("otp").value.trim();$("otp").value="";
  if(!factor||!/^\d{6}$/.test(code))return;
  const {error}=await client.auth.mfa.challengeAndVerify({factorId:factor,code});
  if(error){notice("Kod doğrulanamadı. Güncel kodla tekrar dene.",true);return;}
  if(!signed)throw Error("ended");await gate();
 });});
 $("logout").addEventListener("click",()=>void logout("Oturum kapatıldı."));
 $("refresh").addEventListener("click",()=>void work(load));
 $("filter").addEventListener("change",()=>void work(async()=>{offset=0;await load();}));
 $("prev").addEventListener("click",()=>void work(async()=>{offset=Math.max(0,offset-25);await load();}));
 $("next").addEventListener("click",()=>void work(async()=>{offset+=25;await load();}));
})();
