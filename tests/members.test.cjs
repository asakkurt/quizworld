const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(__dirname,".."), html=fs.readFileSync(root+"/index.html","utf8");
const config={url:"https://exampleproject.supabase.co",publishableKey:"sb_publishable_test"};
const ids=[...html.matchAll(/id="(member-[^"]+)"/g)].map(m=>m[1]), user={id:"test-user"};
function makeElement(){const events={},classes=new Set();return {textContent:"",value:"",disabled:false,open:false,attributes:{},classList:{toggle:(c,on)=>on?classes.add(c):classes.delete(c),contains:c=>classes.has(c)},setAttribute(k,v){this.attributes[k]=v},addEventListener:(k,fn)=>events[k]=fn,emit:(k)=>events[k]?.({preventDefault(){}}),showModal(){this.open=true},close(){this.open=false},reportValidity(){return true}};}
function boot(connected=true){
 const elements=Object.fromEntries(ids.map(id=>[id,makeElement()]));
 let event,recorded=0,lastArgs,fail=false,signup,reset,logout=0,updated;
 const profile={user_id:user.id,display_name:"Test Oyuncusu",bonus_points:100,practice_xp:0};
 const client={
  auth:{
   onAuthStateChange:fn=>{event=fn;},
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
 const window={crypto:{randomUUID:()=>"round-1"},supabase:connected?{createClient(url,key,opts){assert.equal(url,config.url);assert.equal(key,config.publishableKey);assert.equal(opts.auth.flowType,"pkce");assert.equal(opts.auth.storageKey,"quizworld-auth-v1");return client}}:null};
 vm.runInNewContext(fs.readFileSync(root+"/js/members.js","utf8"),{document:{getElementById:id=>elements[id]},window,REPORT_CONFIG:config,setTimeout});
 return {elements,window,api:window.QuizWorldMembers,event:(...a)=>event(...a),stats:()=>({recorded,lastArgs,signup,reset,logout,updated}),fail:()=>{fail=true},click:id=>elements[id].emit("click"),submit:()=>elements["member-form"].emit("submit")};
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
 assert.match(e["member-status"].textContent,/doğrulama/);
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
 console.log("PASS members: optional guest, signup and confirmation notice, login, owner profile, account XP, failure, logout, recovery, restored session, SDK unavailable.");
})().catch(err=>{console.error(err);process.exitCode=1;});
