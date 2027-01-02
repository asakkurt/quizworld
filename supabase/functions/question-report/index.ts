// The key is public; it identifies the project, not a person. Never expose the server key.
const SITE_ORIGINS=new Set(["https://quizworld.net","https://www.quizworld.net","https://asakkurt.github.io"]);
const REASONS=new Set(["wrong_answer","options","unclear","typo","other"]);
function envKey(name:string,prefix:string):string {
  try {
    const keys=JSON.parse(Deno.env.get(name)??"{}");
    return typeof keys.default==="string"&&keys.default.startsWith(prefix)?keys.default:"";
  } catch {return "";}
}
async function boundedJSON(req:Request) {
  const max=8192;
  const length=Number(req.headers.get("content-length")||0);
  if(length>max||!req.body)throw Error("invalid");
  const reader=req.body.getReader();
  const decoder=new TextDecoder();
  let bytes=0,body="";
  while(true){
    const part=await reader.read();
    if(part.done)break;
    bytes+=part.value.byteLength;
    if(bytes>max){await reader.cancel();throw Error("invalid");}
    body+=decoder.decode(part.value,{stream:true});
  }
  return JSON.parse(body+decoder.decode());
}
Deno.serve(async(req:Request)=>{
  // Cross-origin browser access restricted to the site's origin; forged origins do not authenticate users.
  const origin=req.headers.get("origin")??"";
  const allowed=SITE_ORIGINS.has(origin);
  const cors:Record<string,string>={
    "Access-Control-Allow-Methods":"POST, OPTIONS",
    "Access-Control-Allow-Headers":"apikey, content-type",
    "Vary":"Origin"
  };
  if(allowed)cors["Access-Control-Allow-Origin"]=origin;
  function json(value:string,status=200) {
    return new Response(JSON.stringify(value),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
  }
  if(!allowed)return json("invalid",403);
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  if(req.method!=="POST")return json("invalid",405);
  const publicKey=envKey("SUPABASE_PUBLISHABLE_KEYS","sb_publishable_");
  if(!publicKey||req.headers.get("apikey")!==publicKey)return json("invalid",401);
  if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return json("invalid",415);
  let p;
  try {p=await boundedJSON(req);}catch{return json("invalid",400);}
  if(!p||typeof p!=="object"||Array.isArray(p)||
     typeof p.p_question!=="string"||!p.p_question.trim()||p.p_question.length>600||
     !REASONS.has(p.p_reason)||typeof p.p_note!=="string"||p.p_note.length>400||
     typeof p.p_request_id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(p.p_request_id))return json("invalid",400);
  const root=Deno.env.get("SUPABASE_URL"), secret=envKey("SUPABASE_SECRET_KEYS","sb_secret_");
  const legacy=secret?"":Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")??"";
  if(!root||!(secret||legacy))return json("unavailable",503);
  const headers:Record<string,string>={"apikey":secret||legacy,"Content-Type":"application/json"};
  if(legacy)headers.Authorization="Bearer "+legacy;
  try{
    const reply=await fetch(root+"/rest/v1/rpc/submit_question_report",{method:"POST",headers,
      body:JSON.stringify({p_question:p.p_question,p_reason:p.p_reason,p_note:p.p_note,p_request_id:p.p_request_id}),
      signal:AbortSignal.timeout(8000)});
    if(!reply.ok)return json("unavailable",503);
    const status=await reply.json();
    if(status==="accepted"||status==="limited"||status==="invalid")return json(status);
    return json("unavailable",503);
  }catch{return json("unavailable",503);}
});
