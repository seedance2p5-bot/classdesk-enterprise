"use client";
import { useEffect, useState } from "react"; import Link from "next/link"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp, audit } from "@/lib/store"; import { fetchAll } from "@/lib/data"; import { supabase } from "@/lib/supabase"; import { STATUSES, percent, holidayDates } from "@/lib/attendance"; import { downloadCSV } from "@/lib/csv"; import { classMode, modeLabel, studentFitsClass, genderBadge, classSuffix } from "@/lib/flex";
export default function Attendance(){
 const {profile,scopeOrg,ownerId}=useApp(); const [d,setD]=useState<any>(null); const [cls,setCls]=useState(""); const [date,setDate]=useState(""); const [marks,setMarks]=useState<Record<string,string>>({}); const [msg,setMsg]=useState(""); const [holiday,setHoliday]=useState<any>({date:"",title:"",class_id:"",announce:true});
 const load=()=>fetchAll(scopeOrg(),ownerId(),profile).then(x=>{setD(x); const qp=typeof window!=="undefined"?new URLSearchParams(location.search).get("class"):null; const want=qp&&x.classes.some((c:any)=>c.id===qp)?qp:null; if(want) setCls(want); else if(!cls&&x.classes[0]) setCls(x.classes[0].id);});
 useEffect(()=>{ if(!date) setDate(new Date().toISOString().slice(0,10)); if(profile)load()},[profile,date]);
 useEffect(()=>{ if(d){ const m:Record<string,string>={}; d.attendance.filter((a:any)=>a.date===date).forEach((a:any)=>m[a.student_id]=a.status); setMarks(m);} },[d,date]);
 async function saveAll(){ const rows=d.students.filter((s:any)=>s.class_id===cls&&s.is_active&&studentFitsClass(s,d.classes.find((c:any)=>c.id===cls))).map((s:any)=>({organization_id:scopeOrg(),owner_id:ownerId(),student_id:s.id,class_id:cls,date,status:marks[s.id]||"present",marked_by:profile?.id}));
  const {error}=await supabase.from("attendance").upsert(rows,{onConflict:"student_id,date"}); if(error){setMsg(error.message);return;}
  await audit(profile,scopeOrg(),"attendance_marked","class",`${date} ${rows.length} students`); setMsg(`Saved attendance for ${rows.length} students on ${date}.`); load(); }
 async function markAll(v:string){ const m:any={}; d.students.filter((s:any)=>s.class_id===cls&&studentFitsClass(s,d.classes.find((c:any)=>c.id===cls))).forEach((s:any)=>m[s.id]=v); setMarks(m); }
 async function addHoliday(e:any){ e.preventDefault(); const {error}=await supabase.from("holidays").insert({organization_id:scopeOrg(),owner_id:ownerId(),date:holiday.date,title:holiday.title,class_id:holiday.class_id||null,announce:holiday.announce}); if(error){setMsg(error.message);return;}
  if(holiday.announce) await supabase.from("announcements").insert({organization_id:scopeOrg(),owner_id:ownerId(),title:`Holiday: ${holiday.title}`,body:`${holiday.date} — holiday${holiday.class_id?" for one class":" for whole organisation"}.`,kind:"holiday"});
  await audit(profile,scopeOrg(),"holiday_added","holiday",holiday.title); setMsg("Holiday saved and excluded from %."); load(); }
 if(!d) return <Gate><Shell title="Attendance"><p className="muted">Loading…</p></Shell></Gate>;
 const curCls=d.classes.find((c:any)=>c.id===cls); const allInCls=d.students.filter((s:any)=>s.class_id===cls&&s.is_active); const studs=allInCls.filter((s:any)=>studentFitsClass(s,curCls)); const excluded=allInCls.length-studs.length;
 const holSet=holidayDates(d.holidays,cls); const monthRows=d.attendance.filter((a:any)=>a.class_id===cls&&String(a.date).startsWith(date.slice(0,7)));
 return <Gate><Shell title="Daily attendance" sub="One tap per student: Present, Absent, Late, Leave. Then Save.">
  {msg?<div className="card" style={{marginBottom:12}}>{msg}</div>:null}
  <div className="row noprint"><select className="inp" style={{maxWidth:220}} value={cls} onChange={e=>setCls(e.target.value)}>{d.classes.map((c:any)=><option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}</select>
  <input className="inp" type="date" style={{maxWidth:180}} value={date} onChange={e=>setDate(e.target.value)}/>
  <button className="btn ghost" onClick={()=>markAll("present")}>All present</button>
  <button className="btn" onClick={saveAll}>Save attendance</button>
  <button className="btn ghost" onClick={()=>downloadCSV("register.csv",d.attendance.filter((a:any)=>a.class_id===cls).map((a:any)=>({date:a.date,student:d.students.find((s:any)=>s.id===a.student_id)?.full_name||"",status:a.status})))}>Export register</button></div>
  {holSet.has(date)?<p><span className="badge warn">Holiday today — excluded from %</span></p>:null}
  {curCls?<p className="small muted" style={{marginTop:10}}>{modeLabel(classMode(curCls))}{curCls.campus?` · ${curCls.campus} campus`:""} — roster shows {classMode(curCls)==="mixed"?"everyone":classMode(curCls)==="boys"?"boys (+ gender not set, shown ?)":"girls (+ gender not set, shown ?)"}{excluded?` · ${excluded} opposite-gender student(s) hidden by logic (still in Students list)`:""}</p>:null}
  <div className="card" style={{marginTop:12}}>{studs.map((s:any)=><div key={s.id} className="between" style={{borderBottom:"1px solid var(--line)",padding:"8px 0"}}><Link href={`/students/${s.id}`}><b>{s.full_name}</b></Link> <span className="badge" title={s.gender||"not set"}>{genderBadge(s.gender||"")}</span><span className="row">{STATUSES.map(st=><button key={st} className={`attbtn ${marks[s.id]===st?`sel-${st}`:""}`} onClick={()=>setMarks({...marks,[s.id]:st})}>{st==="present"?"P":st==="absent"?"A":st==="late"?"L":"Lv"}</button>)}</span></div>)}
  {!studs.length?<p className="muted">No students in this class yet.</p>:null}</div>
  <h2>Monthly register — {date.slice(0,7)}</h2><div className="card" style={{overflowX:"auto"}}><table><thead><tr><th>Student</th><th>Days marked</th><th>Present+Late</th><th>% (holidays excluded)</th></tr></thead><tbody>
   {studs.map((s:any)=>{const rows=monthRows.filter((a:any)=>a.student_id===s.student_id); return <tr key={s.id}><td>{s.full_name}</td><td>{rows.length}</td><td>{rows.filter((r:any)=>r.status==="present"||r.status==="late").length}</td><td>{percent(rows,holSet)}%</td></tr>;})}</tbody></table></div>
  <h2>Add holiday (gazetted)</h2><form className="card" onSubmit={addHoliday}><div className="grid g2">
   <div><label>Date</label><input className="inp" type="date" required value={holiday.date} onChange={e=>setHoliday({...holiday,date:e.target.value})}/></div>
   <div><label>Title / reason</label><input className="inp" required value={holiday.title} onChange={e=>setHoliday({...holiday,title:e.target.value})} placeholder="Eid holiday"/></div>
   <div><label>Apply to</label><select className="inp" value={holiday.class_id} onChange={e=>setHoliday({...holiday,class_id:e.target.value})}><option value="">Whole organisation</option>{d.classes.map((c:any)=><option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)} only</option>)}</select></div>
   <div><label><input type="checkbox" checked={holiday.announce} onChange={e=>setHoliday({...holiday,announce:e.target.checked})}/> Announce to everyone</label></div></div>
   <button className="btn" style={{marginTop:12}}>Save holiday</button></form>
  <h2>Holidays list</h2><div className="card">{d.holidays.map((h:any)=><div key={h.id} className="small" style={{borderBottom:"1px solid var(--line)",padding:"5px 0"}}>{String(h.date).slice(0,10)} — <b>{h.title}</b> {h.class_id?"(one class)":"(whole org)"}</div>)}</div>
 </Shell></Gate>;
}
