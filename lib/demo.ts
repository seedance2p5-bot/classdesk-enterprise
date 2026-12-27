import { supabase } from "./supabase";
const FIRST=["Ali","Fatima","Ahmed","Ayesha","Bilal","Hira","Usman","Zainab","Maryam","Hassan","Mahnoor","Daniyal","Noor","Iqra","Hamza","Sana","Omar","Rabia","Talha","Khadija","Arslan","Maham","Fahad","Tooba","Saad","Amna","Aliyan","Hifza","Zain","Eman"];
const LAST=["Khan","Ahmed","Malik","Shah","Iqbal","Sheikh","Raza","Tariq","Javed","Fatima","Hussain","Aziz"];
const pick=(a:string[],i:number)=>a[(i*7+3)%a.length];
export async function demoStudentCount(orgId:string|null,ownerId:string|null){
 let q=supabase.from("students").select("id",{count:"exact",head:true}).eq("is_demo",true);
 q=orgId?q.eq("organization_id",orgId):q.eq("owner_id",ownerId);
 const {count}=await q; return count||0;
}
export async function addDemoData(orgId:string|null,ownerId:string|null){
 const existing=await demoStudentCount(orgId,ownerId);
 if(existing>0) return {ok:false,msg:`Demo data already present (${existing} demo students). Remove it first if you want a fresh set.`};
 const scope:any={organization_id:orgId,owner_id:ownerId,is_demo:true};
 // subjects (reuse by name per org if exists)
 const {data:exSubj}=await supabase.from("subjects").select("id,name").eq("organization_id",orgId);
 const subjIds:Record<string,string>={}; for(const s of exSubj||[]) subjIds[s.name]=s.id;
 for(const n of ["Mathematics","English","Urdu","Science"]){ if(!subjIds[n]){ const {data}=await supabase.from("subjects").insert({...scope,name:n}).select().single(); if(data) subjIds[n]=data.id; } }
 const newClasses:any[]=[];
 for(const cn of ["SAMPLE Demo Class 9A","SAMPLE Demo Class 10A"]){ const {data,error}=await supabase.from("classes").insert({...scope,name:cn,section:"A",room:"Demo Room",gender_mode:"mixed",campus:""}).select().single(); if(error) return {ok:false,msg:error.message}; newClasses.push(data); }
 const students:any[]=[];
 for(let ci=0;ci<2;ci++) for(let i=0;i<15;i++){ const idx=ci*15+i; const name=`SAMPLE ${pick(FIRST,idx)} ${pick(LAST,idx)}`;
  const {data,error}=await supabase.from("students").insert({...scope,full_name:name,class_id:newClasses[ci].id,roll_no:String(i+1),parent_name:"Parent "+pick(FIRST,idx),parent_whatsapp:"03"+String(100000000+idx*137).slice(0,9),monthly_fee:3000,gender:i%2?"female":"male",campus:"",is_sample:true,is_demo:true}).select().single();
  if(error) return {ok:false,msg:error.message}; students.push(data);
  await supabase.from("class_history").insert({...scope,student_id:data.id,class_name:newClasses[ci].name,from_date:new Date().toISOString().slice(0,10)}); }
 const today=new Date().toISOString().slice(0,10);
 const att=students.map((s,i)=>({...scope,student_id:s.id,class_id:s.class_id,date:today,status:i%9===0?"absent":i%7===0?"late":"present"}));
 await supabase.from("attendance").insert(att);
 const {data:test}=await supabase.from("tests").insert({...scope,title:"SAMPLE Demo Weekly Test",test_type:"weekly",class_id:newClasses[0].id,subject_id:subjIds["Mathematics"]||null,test_date:today,status:"done",max_marks:50,pass_marks:20}).select().single();
 if(test) await supabase.from("marks").insert(students.filter(s=>s.class_id===newClasses[0].id).map((s,i)=>({...scope,test_id:test.id,student_id:s.id,marks_obtained:25+(i*3)%26})));
 await supabase.from("fee_transactions").insert(students.slice(0,10).map((s,i)=>({...scope,student_id:s.id,amount:1500,kind:i%2?"installment":"partial",month_label:today.slice(0,7),receipt_no:"SAMPLE-D-"+(200+i)})));
 for(const c of newClasses) for(let d=1;d<=5;d++) for(let p=1;p<=3;p++) await supabase.from("timetable_slots").insert({...scope,class_id:c.id,subject_id:subjIds["Mathematics"]||null,day_of_week:d,period:p,start_time:"08:00",end_time:"08:45"});
 await supabase.from("diary_entries").insert({...scope,student_id:students[0].id,title:"SAMPLE Demo Diary",body:"Revise chapter 1 (demo).",entry_date:today});
 await supabase.from("announcements").insert({...scope,title:"SAMPLE Demo announcement",body:"This is injectable demo data. Remove it any time from Settings — real data stays untouched.",kind:"general"});
 return {ok:true,msg:`Demo data added: 2 classes, ${students.length} SAMPLE students, attendance, test+marks, fees, timetable. All tagged is_demo.`};
}
export async function removeDemoData(orgId:string|null,ownerId:string|null){
 const scope:any={}; if(orgId) scope.organization_id=orgId; else scope.owner_id=ownerId;
 const del=async(t:string)=>{ let q=supabase.from(t).delete().eq("is_demo",true); q=orgId?q.eq("organization_id",orgId):q.eq("owner_id",ownerId); const {error}=await q; if(error) throw new Error(t+": "+error.message); };
 for(const t of ["marks","attendance","fee_transactions","diary_entries","parent_links","class_history","timetable_slots","teacher_assignments","tests","library_issues"]) await del(t);
 await del("students"); await del("classes"); await del("subjects"); await del("rooms"); await del("announcements"); await del("library_books"); await del("transport_routes"); await del("holidays");
 return {ok:true,msg:"Demo data removed. Real (is_demo=false) rows were not touched."};
}
