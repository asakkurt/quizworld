const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),{stripTypeScriptTypes}=require("node:module");
const origins=["https://quizworld.net","https://www.quizworld.net","https://asakkurt.github.io"];
let handler,calls=0;
const env={SUPABASE_PUBLISHABLE_KEYS:JSON.stringify({default:"sb_publishable_test"}),SUPABASE_SECRET_KEYS:JSON.stringify({default:"sb_secret_test"}),SUPABASE_URL:"https://example.invalid"};
const context={Deno:{serve:fn=>handler=fn,env:{get:k=>env[k]}},Response,Request,TextDecoder,AbortSignal,fetch:async()=>{calls++;return Response.json("accepted")}};
vm.runInNewContext(stripTypeScriptTypes(fs.readFileSync(path.resolve(__dirname,"../supabase/functions/question-report/index.ts"),"utf8")),context);
(async()=>{
 for(const origin of origins){
   let r=await handler(new Request("https://example.invalid",{method:"OPTIONS",headers:{origin}}));
   assert.equal(r.status,204);assert.equal(r.headers.get("Access-Control-Allow-Origin"),origin);assert.equal(r.headers.get("Vary"),"Origin");
   r=await handler(new Request("https://example.invalid",{method:"POST",headers:{origin,apikey:"wrong"}}));
   assert.equal(r.status,401);assert.equal(r.headers.get("Access-Control-Allow-Origin"),origin);
   r=await handler(new Request("https://example.invalid",{method:"POST",headers:{origin,apikey:"sb_publishable_test","Content-Type":"application/json"},body:"{}"}));
   assert.equal(r.status,400);
 }
 for(const origin of ["https://quizworld.net.example.org","http://quizworld.net","null","https://example.invalid",undefined]){
   const r=await handler(new Request("https://example.invalid",{method:"OPTIONS",headers:origin?{origin}:{}}));
   assert.equal(r.status,403);assert.equal(r.headers.get("Access-Control-Allow-Origin"),null);
 }
 assert.equal(calls,0);
 console.log("PASS report CORS: three allowed origins, denied origins, auth and validation unchanged, no database writes.");
})().catch(err=>{console.error(err);process.exitCode=1;});
