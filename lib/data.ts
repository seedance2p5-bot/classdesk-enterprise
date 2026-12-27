"use client"; import { supabase } from "./supabase";
export async function fetchAll(orgId:string|null, ownerId:string|null, viewer?:{id:string;role:string}|null){
 const base:any={students:[],classes:[],subjects:[],rooms:[],attendance:[],holidays:[],tests:[],marks:[],fees:[],templates:[],announcements:[],suggestions:[],notifications:[],slots:[],assignments:[],profiles:[],audit:[],org:null,plinks:[],diary:[],history:[],books:[],issues:[],routes:[],applicants:[],leaves:[],requests:[]};
 if(!orgId && !ownerId) return base;
 const filt=(q:any)=>{ if(orgId) return q.eq("organization_id",orgId); return q.eq("owner_id",ownerId); };
 const get=async(t:string,col="*")=>{ const {data}=await filt(supabase.from(t).select(col)); return data||[]; };
 const _all:any[]=await Promise.all([get("students"),get("classes"),get("subjects"),get("rooms"),get("holidays"),get("tests"),get("whatsapp_templates"),get("announcements"),get("suggestions"),get("timetable_slots"),get("teacher_assignments"),get("profiles"),get("library_books"),get("transport_routes"),get("applicants"),get("leaves"),get("diary_entries")]); const [students,classes,subjects,rooms,holidays,tests,templates,announcements,suggestions,slots,assignments,profiles,books,routes,applicants,leaves,diary]=_all;
 // profiles table has no organization filter via owner for solo; if org null fetch own profile only handled by RLS
 let profs=profiles; if(!orgId){ const {data}=await supabase.from("profiles").select("*"); profs=data||[]; }
 const since=new Date(Date.now()-45*864e5).toISOString().slice(0,10);
 const attQ=filt(supabase.from("attendance").select("*").gte("date",since)); const {data:attendance}=await attQ;
 const feeQ=filt(supabase.from("fee_transactions").select("*").order("created_at",{ascending:false}).limit(500)); const {data:fees}=await feeQ;
 const marksQ=filt(supabase.from("marks").select("*")); const {data:marks}=await marksQ;
 const notifQ=filt(supabase.from("notifications").select("*").order("created_at",{ascending:false}).limit(50)); const {data:notifications}=await notifQ;
 const plQ=filt(supabase.from("parent_links").select("*")); const {data:plinks}=await plQ;
 const issQ=filt(supabase.from("library_issues").select("*")); const {data:issues}=await issQ;
 const histQ=filt(supabase.from("class_history").select("*").order("from_date",{ascending:false})); const {data:history}=await histQ;
 const reqQ=filt(supabase.from("attendance_requests").select("*").order("created_at",{ascending:false}).limit(100)); const {data:requests}=await reqQ;
 Object.assign(base,{students,classes,subjects,rooms,holidays,tests,templates,announcements,suggestions,slots,assignments,profiles:profs,books,routes,applicants,leaves,diary,attendance:attendance||[],fees:fees||[],marks:marks||[],notifications:notifications||[],plinks:plinks||[],issues:issues||[],history:history||[],requests:requests||[]});
 const filterCampus=(camp:string)=>{ const clsSet=new Set(base.classes.filter((c:any)=>!c.campus||c.campus===camp).map((c:any)=>c.id)); const stuSet=new Set(base.students.filter((s:any)=>!s.campus||s.campus===camp).map((s:any)=>s.id));
   // only apply when this org actually uses campuses
   if(!base.classes.some((c:any)=>c.campus)) return;
   base.classes=base.classes.filter((c:any)=>clsSet.has(c.id)); base.students=base.students.filter((s:any)=>stuSet.has(s.id));
   base.attendance=base.attendance.filter((a:any)=>stuSet.has(a.student_id)); base.tests=base.tests.filter((x:any)=>clsSet.has(x.class_id));
   base.marks=base.marks.filter((m:any)=>stuSet.has(m.student_id)); base.fees=base.fees.filter((f:any)=>stuSet.has(f.student_id));
   base.diary=base.diary.filter((x:any)=>!x.class_id||clsSet.has(x.class_id)); base.slots=base.slots.filter((s:any)=>clsSet.has(s.class_id));
   base.history=base.history.filter((h:any)=>stuSet.has(h.student_id)); base.plinks=base.plinks.filter((x:any)=>stuSet.has(x.student_id)); };
 if(viewer?.role==="teacher"){
  const assigned=new Set<string>([...base.assignments.filter((a:any)=>a.teacher_id===viewer.id).map((a:any)=>a.class_id),...base.slots.filter((s:any)=>s.teacher_id===viewer.id).map((s:any)=>s.class_id),...base.classes.filter((c:any)=>c.incharge_id===viewer.id).map((c:any)=>c.id)]);
  if(assigned.size){ const studSet=new Set(base.students.filter((s:any)=>assigned.has(s.class_id)).map((s:any)=>s.id));
   base.classes=base.classes.filter((c:any)=>assigned.has(c.id)); base.students=base.students.filter((s:any)=>studSet.has(s.id));
   base.attendance=base.attendance.filter((a:any)=>studSet.has(a.student_id)); base.tests=base.tests.filter((x:any)=>assigned.has(x.class_id));
   base.marks=base.marks.filter((m:any)=>studSet.has(m.student_id)); base.fees=base.fees.filter((f:any)=>studSet.has(f.student_id));
   base.diary=base.diary.filter((x:any)=>assigned.has(x.class_id)||studSet.has(x.student_id)); base.requests=(base.requests||[]).filter((r:any)=>r.requester_id===viewer.id||assigned.has(r.class_id)); base.slots=base.slots.filter((s:any)=>s.teacher_id===viewer.id||assigned.has(s.class_id));
   base.history=base.history.filter((h:any)=>studSet.has(h.student_id)); base.plinks=base.plinks.filter((x:any)=>studSet.has(x.student_id)); }
 }
 const pref=(viewer as any)?.campus_pref; if(pref==="boys"||pref==="girls") filterCampus(pref);
 try{ const camp=sessionStorage.getItem("cd_campus"); const mgr=["principal","hr","accountant","exam_controller","reception","hod","class_incharge","library","transport","super_admin"]; if((camp==="boys"||camp==="girls")&&mgr.includes(viewer?.role||"")) filterCampus(camp); }catch{}
 return base;
}
export const className=(classes:any[],id:string)=>classes.find(c=>c.id===id)?.name||"—";
export const fmtRs=(n:number)=>"Rs " + Math.round(Number(n||0)).toLocaleString("en-PK");
