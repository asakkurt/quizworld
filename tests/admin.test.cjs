const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8");
const html=read("admin.html"),source=read("js/admin.js"),sql=read("supabase/admin_setup.sql");
assert.match(html,/default-src 'none'/);
assert.match(html,/form-action 'none'/);
assert.match(html,/id="dashboard" hidden/);
assert.match(source,/persistSession:false,autoRefreshToken:false,detectSessionInUrl:false/);
assert(!/\.innerHTML\s*=|\.outerHTML\s*=|localStorage|sessionStorage/.test(source));
assert.match(sql,/s\.factor_id=approved/);
assert.match(sql,/auth\.jwt\(\)->>'aal'/);
assert.match(sql,/s\.created_at>now\(\)-interval '30 minutes'/);
assert.match(sql,/revoke all on all tables in schema quizworld_admin_private/);
assert.equal((sql.match(/perform quizworld_admin_private\.require_admin\(\)/g)||[]).length,3);
assert.match(sql,/insert into quizworld_admin_private\.report_audit/);
const make=()=>({hidden:true,value:"",textContent:"",dataset:{},children:[],listeners:{},addEventListener(e,fn){this.listeners[e]=fn;},replaceChildren(){this.children=[];},append(...nodes){this.children.push(...nodes);},setAttribute(){},removeAttribute(){}});
async function run(access){
 const nodes=new Map();const get=id=>{if(!nodes.has(id))nodes.set(id,make());return nodes.get(id)};
 let signouts=0,calls=[],opts;get("email").value="test@example.invalid";get("password").value="dummy";get("filter").value="all";
 const client={auth:{signInWithPassword:async()=>({error:null}),signOut:async()=>{signouts++;},mfa:{listFactors:async()=>({data:{totp:[]}})}},rpc:async(name)=>{
 calls.push(name);if(name==="qw_admin_access")return {data:access};if(name==="qw_admin_overview")return {data:{members:1,rounds:2,open_reports:3,reports:3}};
 if(name==="qw_admin_reports")return {data:[{question_text:"<img src=x onerror=alert(1)>",note:"<script>test</script>",reason:"other",status:"new",created_at:"2027-01-02",request_id:"test"}]};
 throw Error("unexpected");
 }};
 const window={supabase:{createClient:(...a)=>{opts=a[2];return client;}},addEventListener(){}};
 window.top=window;window.self=window;
 vm.runInNewContext(source,{window,REPORT_CONFIG:{url:"https://example.invalid",publishableKey:"sb_publishable_test"},document:{getElementById:get,querySelectorAll:()=>[],addEventListener(){},createElement:make},setTimeout:()=>0,clearTimeout(){}});
 get("login-form").listeners.submit({preventDefault(){}});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(opts.auth.persistSession,false);
 assert.equal(get("password").value,"");
 return {get,calls,signouts};
}
(async()=>{
 for(const a of [{state:"denied"},{state:"setup"},{state:"mfa",factor_id:"test"}]){
  const r=await run(a);assert.deepEqual(r.calls,["qw_admin_access"]);assert.equal(r.get("dashboard").hidden,true);
  if(a.state==="denied")assert.equal(r.signouts,1);
 }
 const r=await run({state:"ready"});assert.deepEqual(r.calls,["qw_admin_access","qw_admin_overview","qw_admin_reports"]);assert.equal(r.get("dashboard").hidden,false);
 assert.equal(r.get("report-list").children[0].children[0].textContent,"<img src=x onerror=alert(1)>");
 console.log("PASS admin frontend: denied/pending/MFA states cannot load data, ready view renders literal user text, memory-only auth. SQL integration still required.");
})().catch(e=>{console.error(e);process.exitCode=1;});
