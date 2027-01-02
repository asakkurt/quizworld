/* QuizWorld membership – official pinned Supabase client, no server secret. */
(() => {
  const ui=id=>document.getElementById(id);
  const legacyRedirect="https://asakkurt.github.io/quizworld/";
  // Both exact URLs are allowed in Supabase; PKCE must return to the same origin.
  const redirect=window.location?.origin==="https://quizworld.net"?"https://quizworld.net/":legacyRedirect;
  const returnUrl=new URL(window.location?.href||redirect);
  const fragment=new URLSearchParams(returnUrl.hash.slice(1));
  const authCode=returnUrl.searchParams.get("code");
  const authError=["error","error_code","error_description"].some(key=>returnUrl.searchParams.has(key)||fragment.has(key));
  const unexpectedToken=fragment.has("access_token")||fragment.has("refresh_token");
  let handlingCallback=Boolean(authCode||authError||unexpectedToken);
  const dialog=ui("member-dialog"), form=ui("member-form");
  let client=null, activeUser=null, activeProfile=null, view="login", busy=false, recovery=false, revision=0;
  const show=(id,visible)=>ui(id).classList.toggle("hidden",!visible);
  const status=(message,kind="neutral")=>{ui("member-status").textContent=message;ui("member-status").setAttribute("data-kind",kind);};
  function showNotice(title,message,kind="success"){
    ui("member-notice-title").textContent=title;
    ui("member-notice-text").textContent=message;
    ui("member-notice").setAttribute("data-kind",kind);
    show("member-notice",true);
  }
  ui("member-notice-close").addEventListener("click",()=>show("member-notice",false));
  const safeNumber=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const errorMessage=error=>{
    const code=error?.code||"";
    if(["over_email_send_rate_limit","over_request_rate_limit","rate_limit"].includes(code)||error?.status===429)return "Çok fazla istek gönderildi. Biraz bekleyip tekrar dene.";
    if(code==="email_not_confirmed")return "Önce e-posta adresini gelen doğrulama bağlantısıyla onayla.";
    if(code==="weak_password")return "Daha güçlü bir şifre seç (en az 8 karakter).";
    if(code==="invalid_credentials"||code==="user_not_found")return "E-posta veya şifre hatalı.";
    if(code==="email_address_not_authorized"||code==="unexpected_failure")return "E-posta gönderilemedi. Üyelik e-posta hizmeti henüz genel kullanıma hazır olmayabilir.";
    if(error?.message==="practice_limit"||code==="22023")return "Hesap XP'si şu anda kaydedilemedi; oyun sonucun cihazında duruyor.";
    return "İşlem tamamlanamadı. Bağlantını kontrol et ve tekrar dene.";
  };
  function updateStrip(){
    ui("member-summary").textContent=activeProfile?activeProfile.display_name:(activeUser?"Hesap doğrulanıyor":"Misafir olarak oynuyorsun");
    ui("member-subtitle").textContent=activeProfile
      ? `${safeNumber(activeProfile.bonus_points)} bonus puan · ${safeNumber(activeProfile.practice_xp)} hesap XP'si`
      : activeUser?"Hesabını açarak durumunu kontrol edebilirsin.":"Üyelik isteğe bağlı · Doğrulanan üyelere 100 bonus puan.";
    ui("member-open").textContent=activeUser?"Hesabım":"Giriş / Üye ol";
    ui("member-bonus").textContent=activeProfile?String(safeNumber(activeProfile.bonus_points)):"—";
    ui("member-xp").textContent=activeProfile?String(safeNumber(activeProfile.practice_xp)):"—";
  }
  function setView(next,{keepStatus=false}={}){
    view=next;
    const account=next==="account", signup=next==="signup", reset=next==="reset", update=next==="update", pending=next==="pending";
    show("member-tabs",!account&&!reset&&!update&&!pending);
    show("member-form",!account&&!pending);show("member-account",account);show("member-confirmation",pending);
    show("member-name-wrap",signup);show("member-email-wrap",!update);show("member-password-wrap",!reset);
    show("member-data-note",signup);show("member-forgot",next==="login");show("member-resend",signup||next==="login");
    show("member-guest",!account&&!update);
    ui("member-name").required=signup;ui("member-name").disabled=!signup;ui("member-email").required=!account&&!update&&!pending;ui("member-email").disabled=account||update||pending;
    ui("member-password").disabled=account||reset||pending;ui("member-password").required=!account&&!reset&&!pending;ui("member-password").minLength=signup||update?8:1;
    ui("member-password").autocomplete=signup||update?"new-password":"current-password";
    ui("member-password").value="";
    ui("member-login-tab").setAttribute("aria-pressed",String(next==="login"));
    ui("member-signup-tab").setAttribute("aria-pressed",String(signup));
    ui("member-title").textContent=account?"Hesabım":pending?"E-postanı kontrol et":signup?"QuizWorld'e üye ol":reset?"Şifreni sıfırla":update?"Yeni şifre belirle":"QuizWorld'e giriş yap";
    ui("member-description").textContent=account?"Üye bonusun ve hesap XP'n burada.":pending?"Üyeliğini tamamlamak için e-posta adresini doğrula.":signup?"Ücretsiz ve isteğe bağlı. Doğrulanmış hesaplar 100 bonus puan alır.":reset?"Şifre sıfırlama bağlantısını e-posta ile iste.":update?"En az 8 karakterli yeni bir şifre seç.":"Hesabına giriş yap veya misafir olarak oynamaya devam et.";
    ui("member-submit").textContent=signup?"Ücretsiz üye ol":reset?"Bağlantı gönder":update?"Şifreyi güncelle":"Giriş yap";
    ui("member-guest").textContent=reset?"Girişe dön":"Misafir olarak devam et";
    if(!keepStatus)status("");
    updateStrip();
  }
  function setBusy(value){
    busy=value;
    for(const id of ["member-submit","member-login-tab","member-signup-tab","member-forgot","member-resend","member-logout","member-close","member-guest","member-confirm-login","member-confirm-resend"])ui(id).disabled=value;
  }
  function openView(next){
    setView(next);if(!dialog.open)dialog.showModal();
  }
  async function loadProfile(user){
    const ticket=++revision;
    activeUser=user||null;activeProfile=null;updateStrip();
    if(!user)return false;
    try{
      const {data,error}=await client.from("member_profiles").select("user_id,display_name,bonus_points,practice_xp,joined_at").eq("user_id",user.id).maybeSingle();
      if(ticket!==revision||activeUser?.id!==user.id)return false;
      if(error||!data){updateStrip();return false;}
      activeProfile=data;updateStrip();return true;
    }catch{if(ticket===revision)updateStrip();return false;}
  }
  async function refreshProfile(){
    if(!activeUser)return false;
    // Keep the loaded account visible while a practice-XP refresh is underway.
    const user=activeUser,ticket=++revision;
    try{
      const {data,error}=await client.from("member_profiles").select("user_id,display_name,bonus_points,practice_xp,joined_at").eq("user_id",user.id).maybeSingle();
      if(ticket!==revision||activeUser?.id!==user.id)return false;
      if(error||!data)return false;
      activeProfile=data;updateStrip();return true;
    }catch{return false;}
  }
  function unavailable(){status("Üyelik hizmetine şu anda bağlanılamıyor. Misafir olarak oynamaya devam edebilirsin.");}
  ui("member-open").addEventListener("click",()=>{
    if(recovery){openView("update");return;}
    openView(activeUser?"account":"login");
    if(!client)unavailable();
    else if(activeUser&&!activeProfile)refreshProfile().then(ok=>{if(!ok&&dialog.open&&view==="account")status("Profil yüklenemedi. E-posta doğrulamanı ve bağlantını kontrol et.");});
  });
  const close=()=>{if(!busy){ui("member-password").value="";dialog.close();}};
  ui("member-close").addEventListener("click",close);
  ui("member-guest").addEventListener("click",()=>view==="reset"?setView("login"):close());
  dialog.addEventListener("cancel",e=>{if(busy)e.preventDefault();else ui("member-password").value="";});
  ui("member-login-tab").addEventListener("click",()=>setView("login"));
  ui("member-signup-tab").addEventListener("click",()=>setView("signup"));
  ui("member-forgot").addEventListener("click",()=>setView("reset"));
  ui("member-confirm-login").addEventListener("click",()=>setView("login"));
  async function resendConfirmation(){
    if(busy)return;if(!client){unavailable();return;}
    const email=ui("member-email");if(!email.value.trim()||(!email.disabled&&!email.reportValidity())){setView("login");status("E-posta adresini gir.","error");return;}
    setBusy(true);status("Doğrulama isteği gönderiliyor…");
    try{const {error}=await client.auth.resend({type:"signup",email:email.value.trim(),options:{emailRedirectTo:redirect}});
      status(error?errorMessage(error):"Doğrulama e-postası isteğin alındı. Gelen kutunu ve spam klasörünü kontrol et.",error?"error":"success");
    }catch(error){status(errorMessage(error),"error");}finally{setBusy(false);}
  }
  ui("member-resend").addEventListener("click",resendConfirmation);
  ui("member-confirm-resend").addEventListener("click",resendConfirmation);
  form.addEventListener("submit",async e=>{
    e.preventDefault();if(busy)return;if(!client){unavailable();return;}
    const email=ui("member-email").value.trim(),password=ui("member-password").value,name=ui("member-name").value.trim(), action=view;
    if(action==="signup"&&(name.length<2||name.length>24)){status("Oyuncu adın 2–24 karakter olmalı.");return;}
    if((action==="signup"||action==="update")&&password.length<8){status("Şifren en az 8 karakter olmalı.");return;}
    setBusy(true);status("İşlem yapılıyor…");
    try{
      if(action==="signup"){
        const {error}=await client.auth.signUp({email,password,options:{data:{display_name:name},emailRedirectTo:redirect}});
        if(error)throw error;
        setView("pending");
      }else if(action==="reset"){
        const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect});if(error)throw error;
        setView("login");status("Eğer hesap varsa ve e-posta gönderilebiliyorsa şifre sıfırlama bağlantısı gelen kutuna ulaşacak.","success");
      }else if(action==="update"){
        if(!recovery)throw Error("recovery required");
        const {error}=await client.auth.updateUser({password});if(error)throw error;
        recovery=false;setView("account");status("Şifren güncellendi.","success");
        await refreshProfile();
      }else{
        const {data,error}=await client.auth.signInWithPassword({email,password});if(error)throw error;
        // The authenticated server and owner-only table determine membership.
        const ok=await loadProfile(data.user);
        setView("account");status(ok?"Hoş geldin!":"Giriş yapıldı ancak üye profili henüz yüklenemedi.",ok?"success":"neutral");
      }
    }catch(error){status(errorMessage(error),"error");}finally{ui("member-password").value="";setBusy(false);}
  });
  ui("member-logout").addEventListener("click",async()=>{
    if(!client||busy)return;setBusy(true);
    try{const {error}=await client.auth.signOut({scope:"local"});if(error)throw error;
      ++revision;activeUser=null;activeProfile=null;recovery=false;setView("login");status("Çıkış yaptın. Misafir olarak oynayabilirsin.");
    }catch(error){status(errorMessage(error),"error");}finally{setBusy(false);}
  });
  const api={
    beginRound(){
      if(!activeProfile||recovery||!window.crypto?.randomUUID)return null;
      return {id:window.crypto.randomUUID(),userId:activeProfile.user_id};
    },
    async submitRound(round,mode,responses){
      if(!round||round.userId!==activeUser?.id||recovery||!client)return null;
      try{
        const {data,error}=await client.rpc("record_member_practice",{p_round_id:round.id,p_mode:mode,p_answers:responses.map(({question,answer})=>({question,answer}))});
        if(error||!Number.isInteger(data)||data<0||data>120)throw error||Error("bad response");
        if(round.userId===activeUser?.id)await refreshProfile();
        return data===0?"Hesap XP'si: +0":`Hesabına +${data} XP eklendi.`;
      }catch(error){return errorMessage(error);}
    }
  };
  async function processAuthReturn(){
    let successful=false;
    ui("member-open").disabled=true;
    try{
      if(authError||unexpectedToken||!authCode)throw Error("invalid link");
      showNotice("E-posta bağlantın kontrol ediliyor…","Lütfen bir an bekle.","neutral");
      // Exchange the received one-time PKCE code ourselves. An old cached
      // session or a forged URL parameter must never trigger success.
      const options=returnUrl.searchParams.has("sb_flow_id")?{flowId:returnUrl.searchParams.get("sb_flow_id")}:undefined;
      const {data,error}=await client.auth.exchangeCodeForSession(authCode,options);
      if(error||!data?.session||!data.user?.id)throw error||Error("no session");
      const verified=await client.auth.getUser();
      if(verified.error||verified.data?.user?.id!==data.user.id||!verified.data.user.email_confirmed_at)throw verified.error||Error("unverified account");
      const user=verified.data.user;
      const ok=await loadProfile(user);
      if(data.redirectType==="recovery"){
        recovery=true;show("member-notice",false);openView("update");
      }else{
        recovery=false;
        showNotice("E-posta adresin başarıyla doğrulandı!",ok?"QuizWorld hesabın hazır. Artık üyeliğini kullanabilirsin.":"E-posta doğrulaman tamamlandı. Profilini hesabından yeniden yükleyebilirsin.");
      }
      successful=true;
    }catch{
      showNotice("Bağlantı doğrulanamadı","Bağlantı kullanılmış, süresi dolmuş veya farklı tarayıcıda açılmış olabilir. Giriş yapmayı dene; gerekirse yeni bir doğrulama bağlantısı iste.","error");
    }finally{
      // Remove only authentication parameters so refresh cannot replay a code.
      for(const key of ["code","sb_flow_id","error","error_code","error_description"])returnUrl.searchParams.delete(key);
      if(authError||unexpectedToken)returnUrl.hash="";
      try{window.history.replaceState(window.history.state,"",returnUrl.href);}catch{}
      handlingCallback=false;
      ui("member-open").disabled=false;
      if(!successful){
        try{
          const session=await client.auth.getSession();
          if(session.data?.session?.user)await loadProfile(session.data.session.user);
        }catch{}
      }
    }
  }
  window.QuizWorldMembers=api;
  setView("login");
  try{
    if(!window.supabase?.createClient||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(REPORT_CONFIG.url)||!REPORT_CONFIG.publishableKey.startsWith("sb_publishable_")){if(handlingCallback)showNotice("Üyelik bağlantısı açılamadı","Bir süre sonra tekrar dene.","error");return;}
    client=window.supabase.createClient(REPORT_CONFIG.url,REPORT_CONFIG.publishableKey,{auth:{flowType:"pkce",persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:"quizworld-auth-v1"}});
    client.auth.onAuthStateChange((event,session)=>{
      // Supabase auth callbacks must not await further client calls inside its lock.
      if(handlingCallback)return;
      if(event==="PASSWORD_RECOVERY"){recovery=true;openView("update");}
      if(event==="SIGNED_OUT"){
        ++revision;activeUser=null;activeProfile=null;recovery=false;updateStrip();
        if(dialog.open&&!busy)setView("login");
        return;
      }
      if(session?.user){
        setTimeout(async()=>{
          if((busy&&event!=="PASSWORD_RECOVERY")||(activeUser?.id===session.user.id&&activeProfile&&event!=="PASSWORD_RECOVERY"))return;
          const ok=await loadProfile(session.user);
          if(ok&&!recovery&&dialog.open&&!busy&&view!=="account")setView("account");
        },0);
      }
    });
    if(handlingCallback)processAuthReturn();
  }catch{client=null;if(handlingCallback)showNotice("Üyelik bağlantısı açılamadı","Bir süre sonra tekrar dene.","error");}
})();
