"use client";
import { useEffect, useState } from "react"; import Link from "next/link"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp } from "@/lib/store"; import { fetchAll, className, fmtRs } from "@/lib/data";
export default function Home(){ const {profile,org,scopeOrg,ownerId}=useApp(); const [d,setD]=useState<any>(null); const [showGraphs,setShowGraphs]=useState(true);
 useEffect(()=>{ if(profile) fetchAll(scopeOrg(),ownerId(),profile).then(setD); },[profile,scopeOrg()]);
 if(!d) return <Gate><Shell title="Dashboard"><p className="muted">Loading…</p></Shell></Gate>;
 const role=profile?.role; const today=new Date().toISOString().slice(0,10);
 const attToday=d.attendance.filter((a:any)=>a.date===today); const present=attToday.filter((a:any)=>a.status==="present"||a.status==="late").length;
 const feesToday=d.fees.filter((f:any)=>String(f.created_at).slice(0,10)===today).reduce((s:any,f:any)=>s+Number(f.amount),0);
 const feesMonth=d.fees.filter((f:any)=>String(f.created_at).slice(0,7)===today.slice(0,7)).reduce((s:any,f:any)=>s+Number(f.amount),0);
 const teachersPresent=new Set(attToday.map((a:any)=>a.marked_by).filter(Boolean)).size;
 const alerts=[...d.attendance.filter((a:any)=>a.status==="absent"&&a.date===today).slice(0,5).map((a:any)=>{const s=d.students.find((x:any)=>x.id===a.student_id); return `Absent today: ${s?.full_name||"student"} (${className(d.classes,s?.class_id)})`;}), ...(org?.trial_end && new Date(org.trial_end)<new Date(Date.now()+3*864e5)?[`Trial ends soon: ${org.trial_end}`]:[]), ...(org?.paid_until && new Date(org.paid_until)<new Date()?["Paid days finished — ask Abdullah to add days."]:[])];
 const manager=["super_admin","principal","hr","accountant"].includes(role||"");
 const dow=new Date().getDay()||7; const mySlots=d.slots.filter((s:any)=>s.day_of_week===dow).sort((a:any,b:any)=>a.period-b.period);
 const bars=[["Present today",present,d.students.filter((s:any)=>s.is_active).length||1],["Fees today (Rs 000)",feesToday/1000,Math.max(1,feesMonth/1000)],["Tests coming",d.tests.filter((t:any)=>t.status==="scheduled").length,10],["Classes",d.classes.length,10]];
 return <Gate><Shell title={`Dashboard — ${d.students[0]?.is_sample?"": ""}${org?.name||"My desk"}`} sub={`${profile?.full_name||""} · Active students: ${d.students.filter((s:any)=>s.is_active).length} ${d.students.some((s:any)=>s.is_sample)?"· SAMPLE data":""}`}>
  {alerts.length?<div className="card" style={{borderColor:"var(--gold)",marginBottom:16}}><b>Alerts</b><ul style={{margin:"6px 0 0"}}>{alerts.map((a:string,i:number)=><li key={i}>{a}</li>)}</ul></div>:null}
  <div className="grid g4">
   <div className="card"><div className="muted small">Active students</div><div style={{fontSize:28,fontWeight:800}}>{d.students.filter((s:any)=>s.is_active).length}</div></div>
   <div className="card"><div className="muted small">Present today</div><div style={{fontSize:28,fontWeight:800}}>{present}</div><div className="small muted">of {attToday.length} marked</div></div>
   <div className="card"><div className="muted small">Collection today</div><div style={{fontSize:28,fontWeight:800}}>{fmtRs(feesToday)}</div></div>
   <div className="card"><div className="muted small">Collection this month</div><div style={{fontSize:28,fontWeight:800}}>{fmtRs(feesMonth)}</div></div>
   <div className="card"><div className="muted small">Teachers present (marked today)</div><div style={{fontSize:28,fontWeight:800}}>{teachersPresent}</div></div>
   <div className="card"><div className="muted small">Upcoming tests</div><div style={{fontSize:28,fontWeight:800}}>{d.tests.filter((t:any)=>t.status==="scheduled").length}</div></div>
  </div>
  {manager?<><div className="between" style={{marginTop:16}}><h2 style={{margin:0}}>Graphs</h2><button className="btn small ghost" onClick={()=>setShowGraphs(!showGraphs)}>{showGraphs?"Hide graphs":"Show graphs"}</button></div>
  {showGraphs?<div className="grid g2" style={{marginTop:8}}>{bars.map(([l,v,m]:any)=><div key={l} className="card"><div className="small muted">{l}</div><div className="bar" style={{marginTop:8}}><i style={{width:Math.min(100,Math.round(v/m*100))+"%"}}/></div><div className="small" style={{marginTop:4}}>{v}</div></div>)}</div>:null}</>:null}
  {(role==="teacher"||role==="solo_teacher")?<><h2>Today's lectures first</h2><div className="card">{mySlots.length?mySlots.map((s:any)=><div key={s.id} className="between" style={{borderBottom:"1px solid var(--line)",padding:"8px 0"}}><span><b>Period {s.period}</b> · {className(d.classes,s.class_id)} · {d.subjects.find((x:any)=>x.id===s.subject_id)?.name||""}</span><span className="muted small">{s.start_time}-{s.end_time}</span></div>):<p className="muted">No lecture today in timetable. <Link href="/timetable">Open timetable</Link></p>}</div></>:null}
  <h2>Quick actions</h2><div className="row">
   <Link className="btn" href="/attendance">Mark attendance</Link><Link className="btn gold" href="/students">Students</Link><Link className="btn ghost" href="/fees">Take fee</Link><Link className="btn ghost" href="/tests">Tests & marks</Link><Link className="btn ghost" href="/whatsapp">WhatsApp parents</Link></div>
  <h2>Latest notices</h2><div className="card">{d.announcements.length?d.announcements.slice(0,5).map((a:any)=><div key={a.id} style={{borderBottom:"1px solid var(--line)",padding:"6px 0"}}><b>{a.title}</b> <span className="muted small">{a.kind}</span><div className="small">{a.body}</div></div>):<p className="muted">No notice yet. <Link href="/announcements">Add one</Link></p>}</div>
 </Shell></Gate>;
}
