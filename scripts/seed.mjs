import { createClient } from "@supabase/supabase-js"; import { readFileSync } from "fs";
const env=Object.fromEntries(readFileSync(".env.local","utf8").split("\n").filter(Boolean).map(l=>{const i=l.indexOf("=");return [l.slice(0,i),l.slice(i+1)]}));
const sb=createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const PW="Test@1234";
async function user(email,name,role,level,orgId,extra={}){ const {data:list}=await sb.auth.admin.listUsers(); let u=list.users.find(x=>x.email===email);
 if(!u){ const {data,error}=await sb.auth.admin.createUser({email,password:PW,email_confirm:true,user_metadata:{full_name:name}}); if(error) throw error; u=data.user; }
 const {error}=await sb.from("profiles").upsert({id:u.id,email,full_name:name,role,level,organization_id:orgId,is_test:email!=="abdullah@classdesk.test",...extra}); if(error) console.log("profile",email,error.message); return u; }
async function main(){
 const {data:org1}=await sb.from("organizations").insert({name:"SAMPLE Sunrise Academy",org_type:"academy",city:"Lahore",trial_end:new Date(Date.now()+20*864e5).toISOString().slice(0,10),status:"trial",receipt_footer:"Thank you! SAMPLE receipt."}).select().single();
 const {data:org2}=await sb.from("organizations").insert({name:"SAMPLE City School (second org)",org_type:"school",city:"Karachi",paid_until:new Date(Date.now()+25*864e5).toISOString().slice(0,10),status:"paid"}).select().single();
 console.log("orgs",org1.id,org2.id);
 const abd=await user("abdullah@classdesk.test","Abdullah (Super Admin)","super_admin",100,null); abd.id&&await sb.from("profiles").update({is_test:false}).eq("id",abd.id);
 const dgm=await user("dgm@classdesk.test","TEST DGM","sub_super_admin",90,null,{dgm_share_pct:5});
 const principal=await user("principal@classdesk.test","TEST Principal","principal",80,org1.id,{can_see_audit_below:true});
 const hr=await user("hr@classdesk.test","TEST HR","hr",60,org1.id,{can_see_audit_below:true});
 const acc=await user("accountant@classdesk.test","TEST Accountant","accountant",60,org1.id);
 const exam=await user("exam@classdesk.test","TEST Exam Controller","exam_controller",60,org1.id);
 const rec=await user("reception@classdesk.test","TEST Reception","reception",60,org1.id);
 const hod=await user("hod@classdesk.test","TEST HOD","hod",70,org1.id,{can_see_audit_below:true});
 const teacher=await user("teacher@classdesk.test","TEST Teacher","teacher",50,org1.id);
 const lib=await user("library@classdesk.test","TEST Library","library",50,org1.id);
 const tr=await user("transport@classdesk.test","TEST Transport","transport",50,org1.id);
 const solo=await user("solo@classdesk.test","TEST Solo Teacher","solo_teacher",40,null);
 const teach2=await user("teacher2@classdesk.test","TEST Teacher Two","teacher",50,org2.id);
 for(const d of ["Administration","Academics","Human Resources","Accounts","Examinations","Admissions","Class Teachers","Library","Transport","IT & Support"]) await sb.from("departments").insert({organization_id:org1.id,name:d});
 const classes=[]; for(const [name,sec] of [["Class 8","A"],["Class 9","A"],["Class 10","B"]]){ const {data}=await sb.from("classes").insert({organization_id:org1.id,name,section:sec,room:"Room "+classes.length,incharge_id:teacher.id}).select().single(); classes.push(data); }
 const {data:c2}=await sb.from("classes").insert({organization_id:org2.id,name:"Class 9",section:"A"}).select().single();
 const subjects=[]; for(const n of ["Mathematics","English","Urdu","Science","Computer"]) { const {data}=await sb.from("subjects").insert({organization_id:org1.id,name:n}).select().single(); subjects.push(data); }
 for(const n of ["Room 1","Room 2","Science Lab"]) await sb.from("rooms").insert({organization_id:org1.id,name:n,capacity:35});
 const names=[["Ali Hamza","03001234567"],["Fatima Noor","03007654321"],["Ahmed Raza","03219876543"],["Ayesha Khan","03331234567"],["Bilal Ahmed","03451234567"],["Hira Shahid","03009876543"],["Usman Ali","03129876543"],["Zainab Tariq","03229876543"],["Maryam Iqbal","03001112223"],["Hassan Javed","03004445556"],["Mahnoor Fatima","03007778889"],["Daniyal Sheikh","03009990001"]];
 const students=[];
 for(let i=0;i<names.length;i++){ const {data}=await sb.from("students").insert({organization_id:org1.id,full_name:names[i][0],class_id:classes[i%3].id,roll_no:String(i+1),parent_name:"Parent "+names[i][0].split(" ")[0],parent_whatsapp:names[i][1],monthly_fee:3000,discount_pct:i%5===0?10:0,is_sample:true}).select().single(); students.push(data);
  await sb.from("class_history").insert({organization_id:org1.id,student_id:data.id,class_name:(classes[i%3].name),from_date:"2026-04-01"}); }
 const {data:other}=await sb.from("students").insert({organization_id:org2.id,full_name:"OTHER-ORG Student MustNotSee",class_id:c2.id,parent_whatsapp:"03000000000",monthly_fee:4000,is_sample:true}).select().single();
 const today=new Date(); for(let day=0;day<10;day++){ const d=new Date(today-day*864e5); if(d.getDay()===0) continue; const ds=d.toISOString().slice(0,10);
  for(const s of students){ const r=(day+s.full_name.length)%10; const st=r===0?"absent":r===1?"late":"present"; await sb.from("attendance").insert({organization_id:org1.id,student_id:s.id,class_id:s.class_id,date:ds,status:st,marked_by:teacher.id}); } }
 await sb.from("holidays").insert({organization_id:org1.id,date:new Date(today-2*864e5).toISOString().slice(0,10),title:"SAMPLE Holiday",reason:"Gazetted holiday (sample)"});
 const {data:test1}=await sb.from("tests").insert({organization_id:org1.id,title:"SAMPLE Weekly Test 1",test_type:"weekly",class_id:classes[0].id,subject_id:subjects[0].id,test_date:today.toISOString().slice(0,10),status:"done",max_marks:50,pass_marks:20}).select().single();
 const {data:test2}=await sb.from("tests").insert({organization_id:org1.id,title:"SAMPLE Term Test",test_type:"term",class_id:classes[1].id,subject_id:subjects[1].id,test_date:new Date(Date.now()+7*864e5).toISOString().slice(0,10),status:"scheduled",max_marks:100,pass_marks:40}).select().single();
 for(let i=0;i<students.length;i++) if(students[i].class_id===classes[0].id) await sb.from("marks").insert({organization_id:org1.id,test_id:test1.id,student_id:students[i].id,marks_obtained:20+((i*7)%31)});
 for(let i=0;i<8;i++) await sb.from("fee_transactions").insert({organization_id:org1.id,student_id:students[i].id,amount:1500,kind:i%2?"installment":"partial",month_label:"2026-12",receipt_no:"SAMPLE-R-"+(100+i),received_by:acc.id});
 for(let d=1;d<=5;d++) for(let p=1;p<=3;p++) await sb.from("timetable_slots").insert({organization_id:org1.id,class_id:classes[(d+p)%3].id,subject_id:subjects[p%5].id,teacher_id:p%2?teacher.id:teach2.id,day_of_week:d,period:p,start_time:`0${3+p}:00`,end_time:`0${4+p}:00`});
 await sb.from("teacher_assignments").insert({organization_id:org1.id,teacher_id:teacher.id,class_id:classes[0].id,subject_id:subjects[0].id});
 await sb.from("parent_links").insert({organization_id:org1.id,student_id:students[0].id,token:"sample-parent-ali",enabled:true});
 await sb.from("announcements").insert({organization_id:org1.id,title:"SAMPLE Welcome",body:"Classes running. Bring diary daily.",kind:"general"});
 await sb.from("library_books").insert({organization_id:org1.id,title:"SAMPLE Mathematics Book 9",author:"Test Author"});
 await sb.from("transport_routes").insert({organization_id:org1.id,name:"SAMPLE Route 1",vehicle:"Suzuki Van",driver:"Driver One"});
 await sb.from("diary_entries").insert({organization_id:org1.id,student_id:students[0].id,title:"SAMPLE Diary",body:"Revise chapter 3.",entry_date:today.toISOString().slice(0,10)});
 await sb.from("audit_log").insert({organization_id:org1.id,actor_id:teacher.id,actor_name:"TEST Teacher",actor_role:"teacher",actor_level:50,action:"attendance_marked",entity:"class",detail:"SAMPLE marked today"});
 console.log(JSON.stringify({org1:org1.id,org2:org2.id,abdullah:abd.id,parentToken:"sample-parent-ali"},null,1));
}
main().catch(e=>{console.error(e);process.exit(1)});
