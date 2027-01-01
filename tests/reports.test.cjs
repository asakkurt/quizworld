const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const context=vm.createContext({
  URL,AbortController,setTimeout,clearTimeout,
  document:{getElementById:()=>({addEventListener(){}})}
});
vm.runInContext(fs.readFileSync(require("node:path").resolve(__dirname,"../js/reports.js"),"utf8"),context);
const endpoint=vm.runInContext("reportEndpoint",context),send=vm.runInContext("submitQuestionReport",context);
const cfg={url:"https://exampleproject.supabase.co",publishableKey:"sb_publishable_example"};
const payload={p_question:"Soru?",p_reason:"typo",p_note:"Örnek",p_request_id:"4d52f5df-6abd-4250-b8ea-47f3cfb15629"};
(async()=>{
 assert.equal(endpoint(cfg),"https://exampleproject.supabase.co/rest/v1/rpc/submit_question_report");
 for(const bad of [{url:"https://exampleproject.supabase.co.evil.example",publishableKey:cfg.publishableKey},{url:cfg.url,publishableKey:"sb_secret_example"},{url:"http://exampleproject.supabase.co",publishableKey:cfg.publishableKey}, {url:cfg.url+"/other",publishableKey:cfg.publishableKey}])assert.equal(endpoint(bad),null);
 let called=0;
 const mock=async(url,opts)=>{called++;assert.equal(url,endpoint(cfg));assert.equal(opts.headers.apikey,cfg.publishableKey);assert.equal(opts.credentials,"omit");assert.deepEqual(JSON.parse(opts.body),payload);return {ok:true,json:async()=>"accepted"}};
 assert.equal(await send(cfg,payload,mock),true);
 await assert.rejects(send({url:"",publishableKey:""},payload,mock),/henüz bağlanmadı/);
 await assert.rejects(send(cfg,{...payload,p_note:"a".repeat(401)},mock),/bilgilerini kontrol/);
 await assert.rejects(send(cfg,{...payload,p_reason:"anything"},mock),/bilgilerini kontrol/);
 assert.equal(called,1);
 await assert.rejects(send(cfg,payload,async()=>({ok:true,json:async()=>"limited"})),/sınırına/);
 await assert.rejects(send(cfg,payload,async()=>({ok:false})),/gönderilemedi/);
 await assert.rejects(send(cfg,payload,async()=>({ok:true,json:async()=>"invalid"})),/doğrulanamadı/);
 console.log("PASS reports: public-only endpoint, payload validation, success, failure and limits.");
})().catch(err=>{console.error(err);process.exitCode=1;});
