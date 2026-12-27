"use client";
import { useEffect, useState } from "react"; import Link from "next/link"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp, audit } from "@/lib/store"; import { fetchAll } from "@/lib/data"; import { supabase } from "@/lib/supabase"; import { STATUSES, percent, holidayDates } from "@/lib/attendance"; import { downloadCSV } from "@/lib/csv"; import { classMode, modeLabel, studentFitsClass, genderBadge, classSuffix } from "@/lib/flex"; import { CalendarCheck2, CalendarDays, CircleCheck, CircleAlert, Users, Save, FileSpreadsheet, Umbrella, CalendarPlus, TriangleAlert } from "lucide-react";
export default function Attendance(){
 const {profile,scopeOrg,ownerId}=useApp(); const [d,setD]=useState<any>(null); const [cls,setCls]=useState(""); const [date,setDate]=useState(""); const [marks,setMarks]=useState<Record<string,string>>({}); const [msg,setMsg]=useState(""); const [err,setErr]=useState(""); const [holiday,setHoliday]=useState<any>({date:"",title:"",class_id:"",announce:true});
 const load=()=>fetchAll(scopeOrg(),ownerId(),profile).then(x=>{setD(x); const qp=typeof window!=="undefined"?new URLSearchParams(location.search).get("class"):null; const want=qp&&x.classes.some((c:any)=>c.id===qp)?qp:null; if(want) setCls(want); else if(!cls&&x.classes[0]) setCls(x.classes[0].id);});
 useEffect(()=>{ if(!date) setDate(new Date().toISOString().slice(0,10)); if(profile)load()},[profile,date]);
 useEffect(()=>{ if(d){ const m:Record<string,string>={}; d.attendance.filter((a:any)=>a.date===date).forEach((a:any)=>m[a.student_id]=a.status); setMarks(m);} },[d,date]);
 async function saveAll(){ setErr(""); const rows=d.students.filter((s:any)=>s.class_id===cls&&s.is_active&&studentFitsClass(s,d.classes.find((c:any)=>c.id===cls))).map((s:any)=>({organization_id:scopeOrg(),owner_id:ownerId(),student_id:s.id,class_id:cls,date,status:marks[s.id]||"present",marked_by:profile?.id}));
  const {error}=await supabase.from("attendance").upsert(rows,{onConflict:"student_id,date"}); if(error){setErr(error.message);return;}
  await audit(profile,scopeOrg(),"attendance_marked","class",`${date} ${rows.length} students`); setMsg(`Saved attendance for ${rows.length} students on ${date}.`); load(); }
 async function markAll(v:string){ const m:any={}; d.students.filter((s:any)=>s.class_id===cls&&studentFitsClass(s,d.classes.find((c:any)=>c.id===cls))).forEach((s:any)=>m[s.id]=v); setMarks(m); }
 async function addHoliday(e:any){ e.preventDefault(); setErr(""); const {error}=await supabase.from("holidays").insert({organization_id:scopeOrg(),owner_id:ownerId(),date:holiday.date,title:holiday.title,class_id:holiday.class_id||null,announce:holiday.announce}); if(error){setErr(error.message);return;}
  if(holiday.announce) await supabase.from("announcements").insert({organization_id:scopeOrg(),owner_id:ownerId(),title:`Holiday: ${holiday.title}`,body:`${holiday.date} — holiday${holiday.class_id?" for one class":" for whole organisation"}.`,kind:"holiday"});
  await audit(profile,scopeOrg(),"holiday_added","holiday",holiday.title); setMsg("Holiday saved and excluded from %."); load(); }
 if(!d) return <Gate><Shell title="Attendance"><div className="skel" style={{height:120}}/><div className="skel" style={{height:300,marginTop:16}}/></Shell></Gate>;
 const curCls=d.classes.find((c:any)=>c.id===cls); const allInCls=d.students.filter((s:any)=>s.class_id===cls&&s.is_active); const studs=allInCls.filter((s:any)=>studentFitsClass(s,curCls)); const excluded=allInCls.length-studs.length;
 const holSet=holidayDates(d.holidays,cls); const monthRows=d.attendance.filter((a:any)=>a.class_id===cls&&String(a.date).startsWith(date.slice(0,7)));
 const markedCount=studs.filter((s:any)=>marks[s.id]).length; const presentCount=studs.filter((s:any)=>marks[s.id]==="present"||marks[s.id]==="late").length; const absentCount=studs.filter((s:any)=>marks[s.id]==="absent").length;
 const pctCls=(v:number)=>v>=90?"badge ok":v>=75?"badge gold":"badge bad";
 return <Gate><Shell title="Daily attendance" sub="One tap per student: Present, Absent, Late, Leave. Then Save.">
  {msg?<div className="msgbar"><CircleCheck size={18}/><span>{msg}</span></div>:null}
  {err?<div className="msgbar err"><CircleAlert size={18}/><span>{err}</span></div>:null}
  <div className="hero" style={{marginBottom:18}}><div className="hero-stats">
   <div className="hs"><div className="hs-label"><Users size={14}/> Roster</div><div className="hs-num">{studs.length}</div><div className="hs-sub">{curCls?`${curCls.name} ${curCls.section||""}`:"choose a class"}</div></div>
   <div className="hs"><div className="hs-label"><CalendarCheck2 size={14}/> Marked</div><div className="hs-num">{markedCount}<span style={{fontSize:18,color:"#9fc4b4"}}>/{studs.length}</span></div><div className="hs-sub">{date||"—"}</div></div>
   <div className="hs"><div className="hs-label"><CircleCheck size={14}/> Present + late</div><div className="hs-num">{presentCount}</div><div className="hs-sub">on selected date</div></div>
   <div className="hs"><div className="hs-label"><TriangleAlert size={14}/> Absent</div><div className="hs-num" style={absentCount?{color:"#f3c969"}:{}}>{absentCount}</div><div className="hs-sub">on selected date</div></div>
  </div></div>
  <div className="card lift noprint"><div className="card-title"><CalendarCheck2 size={19}/> Mark attendance</div>
  <div className="row"><select className="inp" style={{maxWidth:250}} value={cls} onChange={e=>setCls(e.target.value)}>{d.classes.map((c:any)=><option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}</select>
  <input className="inp" type="date" style={{maxWidth:180}} value={date} onChange={e=>setDate(e.target.value)}/>
  <button className="btn ghost" onClick={()=>markAll("present")}>All present</button>
  <button className="btn" onClick={saveAll}><Save size={16}/> Save attendance</button>
  <button className="btn ghost" onClick={()=>downloadCSV("register.csv",d.attendance.filter((a:any)=>a.class_id===cls).map((a:any)=>({date:a.date,student:d.students.find((s:any)=>s.id===a.student_id)?.full_name||"",status:a.status})))}><FileSpreadsheet size={15}/> Export register</button></div>
  {holSet.has(date)?<p style={{marginTop:10}}><span className="badge warn"><Umbrella size={13}/> Holiday on this date — excluded from %</span></p>:null}
  {curCls?<p className="small muted" style={{marginTop:10}}>{modeLabel(classMode(curCls))}{curCls.campus?` · ${curCls.campus} campus`:""} — roster shows {classMode(curCls)==="mixed"?"everyone":classMode(curCls)==="boys"?"boys (+ gender not set, shown ?)":"girls (+ gender not set, shown ?)"}{excluded?` · ${excluded} opposite-gender student(s) hidden by logic (still in Students list)`:""}</p>:null}</div>
  {studs.length?<div className="card" style={{marginTop:16}}>{studs.map((s:any)=><div key={s.id} className="row-item"><span><Link className="linkname" href={`/students/${s.id}`}><b>{s.full_name}</b></Link> <span className="badge" title={s.gender||"not set"}>{genderBadge(s.gender||"")}</span></span><span className="row">{STATUSES.map(st=><button key={st} className={`attbtn ${marks[s.id]===st?`sel-${st}`:""}`} onClick={()=>setMarks({...marks,[s.id]:st})}>{st==="present"?"P":st==="absent"?"A":st==="late"?"L":"Lv"}</button>)}</span></div>)}</div>
  :<div className="empty" style={{marginTop:16}}><span className="e-ico"><Users size={26}/></span><b>No students in this class yet</b>Add students from the Students page.</div>}
  <div className="sec-head"><span className="sec-ico"><CalendarDays size={19}/></span><h2>Monthly register — <span className="num">{date.slice(0,7)}</span></h2><span className="sp"/><span className="badge num">{studs.length} students</span></div>
  <div className="card" style={{overflowX:"auto",padding:6}}><table className="responsive"><thead><tr><th>Student</th><th>Days marked</th><th>Present+Late</th><th>% (holidays excluded)</th></tr></thead><tbody>
   {studs.map((s:any)=>{const rows=monthRows.filter((a:any)=>a.student_id===s.student_id); const p=percent(rows,holSet); return <tr key={s.id}><td data-label="Student"><Link className="linkname" href={`/students/${s.id}`}>{s.full_name}</Link></td><td data-label="Days marked" className="num">{rows.length}</td><td data-label="Present + Late" className="num">{rows.filter((r:any)=>r.status==="present"||r.status==="late").length}</td><td data-label="Attendance %"><span className={pctCls(p)+" num"}>{p}%</span></td></tr>;})}</tbody></table>{!studs.length?<div className="empty" style={{border:0,padding:"18px 10px"}}><b>No students in this class</b></div>:null}</div>
  <div className="sec-head"><span className="sec-ico gold"><Umbrella size={19}/></span><h2>Add holiday (gazetted)</h2></div>
  <form className="card lift" onSubmit={addHoliday}><div className="grid g2">
   <div><label>Date</label><input className="inp" type="date" required value={holiday.date} onChange={e=>setHoliday({...holiday,date:e.target.value})}/></div>
   <div><label>Title / reason</label><input className="inp" required value={holiday.title} onChange={e=>setHoliday({...holiday,title:e.target.value})} placeholder="Eid holiday"/></div>
   <div><label>Apply to</label><select className="inp" value={holiday.class_id} onChange={e=>setHoliday({...holiday,class_id:e.target.value})}><option value="">Whole organisation</option>{d.classes.map((c:any)=><option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)} only</option>)}</select></div>
   <div><label><input type="checkbox" checked={holiday.announce} onChange={e=>setHoliday({...holiday,announce:e.target.checked})}/> Announce to everyone</label></div></div>
   <button className="btn" style={{marginTop:12}}><CalendarPlus size={16}/> Save holiday</button></form>
  <div className="sec-head"><span className="sec-ico"><Umbrella size={19}/></span><h2>Holidays list</h2><span className="sp"/><span className="badge num">{d.holidays.length}</span></div>
  {d.holidays.length?<div className="card">{d.holidays.map((h:any)=><div key={h.id} className="row-item"><span className="small"><span className="num">{String(h.date).slice(0,10)}</span> — <b>{h.title}</b></span><span className={h.class_id?"badge":"badge gold"}>{h.class_id?"one class":"whole org"}</span></div>)}</div>
  :<div className="empty"><span className="e-ico"><Umbrella size={26}/></span><b>No holidays yet</b>Gazetted holidays added here are excluded from attendance %.</div>}
 </Shell></Gate>;
}
