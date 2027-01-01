// Generates SQL for the canonical review catalogue from the site's existing bank.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),context=vm.createContext({});
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
for(const [,file] of html.matchAll(/<script src="(js\/questions(?:\/[^"?]+)?\.js)\?[^"]+">/g))
  vm.runInContext(fs.readFileSync(path.join(root,file),"utf8"),context);
const data=vm.runInContext("QUIZ_DATA",context);
const quote=s=>"'"+s.replaceAll("'","''")+"'";
const selected=process.argv[2];
if(selected && !Object.hasOwn(data,selected))throw Error("Unknown category: "+selected);
const rows=Object.entries(data).filter(([category])=>!selected || category===selected).flatMap(([category,cat])=>cat.questions.map(([q,options,correct,level])=>
  '('+[quote(q),quote(category),quote(JSON.stringify(options))+"::jsonb",correct,quote(level)].join(',')+')'));
if(!selected && rows.length!==1000)throw Error("Expected 1,000 questions");
console.log("begin;\ninsert into public.quiz_questions(question_text,category,options,correct_index,difficulty) values\n"+rows.join(",\n")+"\non conflict(question_text) do update set category=excluded.category,options=excluded.options,correct_index=excluded.correct_index,difficulty=excluded.difficulty;\ncommit;");
