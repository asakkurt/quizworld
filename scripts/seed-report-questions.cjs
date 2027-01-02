// Generates SQL for the canonical review catalogue from the site's existing bank.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),context=vm.createContext({});
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
for(const [,file] of html.matchAll(/<script src="(js\/questions(?:\/[^"?]+)?\.js)\?[^"]+">/g))
  vm.runInContext(fs.readFileSync(path.join(root,file),"utf8"),context);
const data=vm.runInContext("QUIZ_DATA",context);
const quote=s=>"'"+s.replaceAll("'","''")+"'";
const selected=process.argv[2];
const newOnly=process.argv.includes("--new-only");
if(selected && !Object.hasOwn(data,selected))throw Error("Unknown category: "+selected);
const rows=Object.entries(data).filter(([category])=>!selected || category===selected).flatMap(([category,cat])=>cat.questions.slice(newOnly?(category==="Sinema & Dizi"?142:143):0).map(([q,options,correct,level])=>
  '('+[quote(q),quote(category),quote(JSON.stringify(options))+"::jsonb",correct,quote(level)].join(',')+')'));
if(!selected && rows.length!==(newOnly?2500:3500))throw Error("Unexpected question count");
console.log("begin;\ninsert into public.quiz_questions(question_text,category,options,correct_index,difficulty) values\n"+rows.join(",\n")+"\non conflict(question_text) do nothing;\ncommit;");
