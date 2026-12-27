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
  const {data,error}=await supabase.from("students").insert({...scope,full_name:name,class_id:newClasses[ci].id,roll_no:String(i+1),parent_name:"Parent "+pick(FIRST,idx),parent_whatsapp:"03"+String(100000000+idx*137).slice(0,9),monthly_fee:[2500,3500,4500,6000,7500][(idx+ci)%5]+(idx%4)*250,discount_pct:idx%9===0?50:idx%7===0?25:idx%5===0?10:0,gender:i%2?"female":"male",campus:"",is_sample:true,is_demo:true}).select().single();
  if(error) return {ok:false,msg:error.message}; students.push(data);
  await supabase.from("class_history").insert({...scope,student_id:data.id,class_name:newClasses[ci].name,from_date:new Date().toISOString().slice(0,10)}); }
 const today=new Date().toISOString().slice(0,10);
 // realistic history: 60 past weekdays, per-student propensity (toppers ~95%, chronic ~50%)
 const att:any[]=[];
 for(let d=0;d<84 && att.length<students.length*60;d++){ const dt=new Date(Date.now()-d*864e5); const dow=dt.getDay(); if(dow===0||dow===6) continue; const ds=dt.toISOString().slice(0,10);
  students.forEach((s,i)=>{ const bucket=i%10; const p=bucket===0?0.5:bucket<=2?0.68:bucket<=7?0.85:0.96; const r=((i*31+d*17)%100)/100;
   const status=r<p*0.92?"present":r<p?"late":r<p+(1-p)*0.7?"absent":"leave"; att.push({...scope,student_id:s.id,class_id:s.class_id,date:ds,status}); }); }
 for(let i=0;i<att.length;i+=500) await supabase.from("attendance").insert(att.slice(i,i+500));
 const {data:test}=await supabase.from("tests").insert({...scope,title:"SAMPLE Demo Weekly Test",test_type:"weekly",class_id:newClasses[0].id,subject_id:subjIds["Mathematics"]||null,test_date:today,status:"done",max_marks:50,pass_marks:20}).select().single();
 if(test) await supabase.from("marks").insert(students.filter(s=>s.class_id===newClasses[0].id).map((s,i)=>({...scope,test_id:test.id,student_id:s.id,marks_obtained:Math.max(4,Math.min(50,Math.round((i%10===9?18-i:i%10===8?30+i:i%10===0?47:i%10<=3?20+(i*3)%22:28+(i*4)%20))))})));
 // fees: ~60% paid full, ~25% partial, ~15% leave unpaid (real defaulters in insights)
 const feeRows:any[]=[];
 students.forEach((s,i)=>{ const due=Math.round(s.monthly_fee*(1-(s.discount_pct||0)/100)); const r=i%20;
  if(r<12) feeRows.push({...scope,student_id:s.id,amount:due,kind:"monthly",month_label:today.slice(0,7),receipt_no:"SAMPLE-D-"+(100+i)});
  else if(r<17) feeRows.push({...scope,student_id:s.id,amount:Math.round(due*0.5),kind:"installment",month_label:today.slice(0,7),receipt_no:"SAMPLE-D-"+(200+i)}); });
 if(feeRows.length) await supabase.from("fee_transactions").insert(feeRows);
 for(const c of newClasses) for(let d=1;d<=5;d++) for(let p=1;p<=3;p++) await supabase.from("timetable_slots").insert({...scope,class_id:c.id,subject_id:subjIds["Mathematics"]||null,day_of_week:d,period:p,start_time:"08:00",end_time:"08:45"});
 await supabase.from("diary_entries").insert({...scope,student_id:students[0].id,title:"SAMPLE Demo Diary",body:"Revise chapter 1 (demo).",entry_date:today});
 await supabase.from("announcements").insert({...scope,title:"SAMPLE Demo announcement",body:"This is injectable demo data. Remove it any time from Settings — real data stays untouched.",kind:"general"});
 return {ok:true,msg:`Demo data added: 2 classes, ${students.length} SAMPLE students with varied fees/discounts, 60-day attendance history (P/A/L/leave spread), test+marks (toppers to failing), mixed paid/partial/unpaid fees, timetable. All tagged is_demo.`};
}
export async function removeDemoData(orgId:string|null,ownerId:string|null){
 const scope:any={}; if(orgId) scope.organization_id=orgId; else scope.owner_id=ownerId;
 const del=async(t:string)=>{ let q=supabase.from(t).delete().eq("is_demo",true); q=orgId?q.eq("organization_id",orgId):q.eq("owner_id",ownerId); const {error}=await q; if(error) throw new Error(t+": "+error.message); };
 for(const t of ["marks","attendance","fee_transactions","diary_entries","parent_links","class_history","timetable_slots","teacher_assignments","tests","library_issues"]) await del(t);
 await del("students"); await del("classes"); await del("subjects"); await del("rooms"); await del("announcements"); await del("library_books"); await del("transport_routes"); await del("holidays");
 return {ok:true,msg:"Demo data removed. Real (is_demo=false) rows were not touched."};
}
