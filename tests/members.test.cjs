const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(__dirname,".."), html=fs.readFileSync(root+"/index.html","utf8");
const config={url:"https://exampleproject.supabase.co",publishableKey:"sb_publishable_test"};
const ids=[...html.matchAll(/id="(member-[^"]+)"/g)].map(m=>m[1]), user={id:"test-user",email_confirmed_at:"2027-01-02T18:00:00Z"};
function makeElement(){const events={},classes=new Set();return {textContent:"",value:"",disabled:false,open:false,attributes:{},classList:{toggle:(c,on)=>on?classes.add(c):classes.delete(c),contains:c=>classes.has(c)},setAttribute(k,v){this.attributes[k]=v},addEventListener:(k,fn)=>events[k]=fn,emit:(k)=>events[k]?.({preventDefault(){}}),showModal(){this.open=true},close(){this.open=false},reportValidity(){return true}};}
function boot(connected=true,href="https://asakkurt.github.io/quizworld/",returnMode="success"){
 const elements=Object.fromEntries(ids.map(id=>[id,makeElement()]));
 let event,recorded=0,lastArgs,fail=false,signup,reset,logout=0,updated,exchanged=0,cleaned="";
 const profile={user_id:user.id,display_name:"Test Oyuncusu",bonus_points:100,practice_xp:0};
 const client={
  auth:{
   onAuthStateChange:fn=>{event=fn;},
   getSession:async()=>({data:{session:{user}},error:null}),
   exchangeCodeForSession:async(code,opts)=>{exchanged++;assert(code);return returnMode==="invalid"?{data:{},error:{code:"bad_code"}}:{data:{user,session:{user},redirectType:returnMode==="recovery"?"recovery":null},error:null}},
   getUser:async()=>({data:{user:returnMode==="unconfirmed"?{id:user.id}:user},error:null}),
   signUp:async args=>{signup=args;return {data:{},error:null}},
   signInWithPassword:async()=>({data:{user},error:null}),
   resend:async()=>({error:null}),
   resetPasswordForEmail:async(email,options)=>{reset={email,options};return {error:null}},
   updateUser:async args=>{updated=args;return {error:null}},
   signOut:async()=>{logout++;return {error:null}}
  },
  from(name){assert.equal(name,"member_profiles");return {select(){return this},eq(field,id){assert.equal(field,"user_id");assert.equal(id,user.id);return this},maybeSingle:async()=>({data:{...profile},error:null})}},
  async rpc(name,args){assert.equal(name,"record_member_practice");lastArgs=args;recorded++;if(fail)return {error:{code:"22023"}};profile.practice_xp+=50;return {data:50,error:null}}
 };
 const window={location:new URL(href),history:{state:null,replaceState(_state,_title,url){cleaned=url}},crypto:{randomUUID:()=>"round-1"},supabase:connected?{createClient(url,key,opts){assert.equal(url,config.url);assert.equal(key,config.publishableKey);assert.equal(opts.auth.flowType,"pkce");assert.equal(opts.auth.detectSessionInUrl,false);assert.equal(opts.auth.storageKey,"quizworld-auth-v1");return client}}:null};
 vm.runInNewContext(fs.readFileSync(root+"/js/members.js","utf8"),{document:{getElementById:id=>elements[id]},window,REPORT_CONFIG:config,setTimeout,URL,URLSearchParams});
 return {elements,window,api:window.QuizWorldMembers,event:(...a)=>event(...a),stats:()=>({recorded,lastArgs,signup,reset,logout,updated,exchanged,cleaned}),fail:()=>{fail=true},click:id=>elements[id].emit("click"),submit:()=>elements["member-form"].emit("submit")};
}
(async()=>{
 const g=boot(),e=g.elements;
 assert.equal(e["member-summary"].textContent,"Misafir olarak oynuyorsun");
 assert.equal(g.api.beginRound(),null);
 g.click("member-open");g.click("member-signup-tab");
 assert.equal(e["member-name"].required,true);
 e["member-name"].value="Test Oyuncusu";e["member-email"].value="person@example.invalid";e["member-password"].value="testpass123";
 await g.submit();
 assert.equal(g.stats().signup.options.data.display_name,"Test Oyuncusu");
 assert.equal(e["member-confirmation"].classList.contains("hidden"),false);
 assert.equal(e["member-title"].textContent,"E-postanı kontrol et");
 assert.equal(e["member-form"].classList.contains("hidden"),true);
 await g.click("member-confirm-resend");assert.equal(e["member-status"].attributes["data-kind"],"success");
 g.click("member-confirm-login");
 assert.equal(e["member-password"].value,"");
 e["member-password"].value="testpass123";await g.submit();
 assert.equal(e["member-summary"].textContent,"Test Oyuncusu");
 assert.equal(e["member-bonus"].textContent,"100");
 const round=g.api.beginRound();assert.equal(round.userId,user.id);
 assert.equal(await g.api.submitRound(round,"classic",[{question:"Soru?",answer:"Cevap"}]),"Hesabına +50 XP eklendi.");
 assert.equal(g.stats().lastArgs.p_answers[0].answer,"Cevap");assert.equal(e["member-xp"].textContent,"50");
 g.fail();assert.match(await g.api.submitRound(round,"classic",[]),/kaydedilemedi/);
 await g.click("member-logout");assert.equal(g.stats().logout,1);assert.equal(g.api.beginRound(),null);
 assert.equal(await g.api.submitRound(round,"classic",[]),null);
 g.click("member-forgot");e["member-email"].value="person@example.invalid";await g.submit();
 assert.equal(g.stats().reset.options.redirectTo,"https://asakkurt.github.io/quizworld/");
 g.event("PASSWORD_RECOVERY",{user});await new Promise(r=>setTimeout(r,10));
 assert.equal(e["member-title"].textContent,"Yeni şifre belirle");e["member-password"].value="newpass123";await g.submit();
 assert.equal(g.stats().updated.password,"newpass123");assert.match(e["member-status"].textContent,/güncellendi/);
 const restored=boot();restored.event("INITIAL_SESSION",{user});await new Promise(r=>setTimeout(r,10));assert(restored.api.beginRound());
 const offline=boot(false);offline.click("member-open");assert.match(offline.elements["member-status"].textContent,/bağlanılamıyor/);assert.equal(offline.api.beginRound(),null);
 assert.match(html,/js\/vendor\/supabase-2\.121\.0\.js\?v=011/);
 const confirmed=boot(true,"https://asakkurt.github.io/quizworld/?code=test-code");
 await new Promise(r=>setTimeout(r,15));
 assert.equal(confirmed.stats().exchanged,1);
 assert.equal(confirmed.elements["member-notice"].attributes["data-kind"],"success");
 assert.match(confirmed.elements["member-notice-title"].textContent,/başarıyla doğrulandı/);
 assert.equal(confirmed.stats().cleaned,"https://asakkurt.github.io/quizworld/");
 assert.equal(confirmed.elements["member-bonus"].textContent,"100");
 confirmed.click("member-notice-close");assert(confirmed.elements["member-notice"].classList.contains("hidden"));
 const invalid=boot(true,"https://asakkurt.github.io/quizworld/?code=wrong","invalid");
 await new Promise(r=>setTimeout(r,15));
 assert.equal(invalid.elements["member-notice"].attributes["data-kind"],"error");
 assert(!invalid.elements["member-notice-title"].textContent.includes("başarıyla"));
 const unconfirmed=boot(true,"https://asakkurt.github.io/quizworld/?code=test","unconfirmed");await new Promise(r=>setTimeout(r,15));assert.equal(unconfirmed.elements["member-notice"].attributes["data-kind"],"error");
 const expired=boot(true,"https://asakkurt.github.io/quizworld/#error_code=otp_expired");await new Promise(r=>setTimeout(r,15));
 assert.equal(expired.stats().exchanged,0);assert.equal(expired.elements["member-notice"].attributes["data-kind"],"error");assert(!expired.stats().cleaned.includes("error_code"));
 const recoveryReturn=boot(true,"https://asakkurt.github.io/quizworld/?code=recover","recovery");await new Promise(r=>setTimeout(r,15));
 assert.equal(recoveryReturn.elements["member-title"].textContent,"Yeni şifre belirle");assert(recoveryReturn.elements["member-notice"].classList.contains("hidden"));
 const newOrigin=boot(true,"https://quizworld.net/");newOrigin.click("member-open");newOrigin.click("member-signup-tab");
 newOrigin.elements["member-name"].value="Üye test";newOrigin.elements["member-email"].value="test@example.invalid";newOrigin.elements["member-password"].value="testpassword";await newOrigin.submit();
 assert.equal(newOrigin.stats().signup.options.emailRedirectTo,"https://quizworld.net/");
 assert.match(html,/Onay e-postası isteğin başarıyla alındı/);assert.match(html,/spam \/ gereksiz/);
 console.log("PASS members: optional guest, signup and confirmation notice, login, owner profile, account XP, failure, logout, recovery, restored session, SDK unavailable; verified callback, expired/invalid and unconfirmed callback, recovery, new-home redirect.");
})().catch(err=>{console.error(err);process.exitCode=1;});
