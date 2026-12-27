"use client";
import { useEffect, useState } from "react"; import Link from "next/link"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp } from "@/lib/store"; import { fetchAll, className } from "@/lib/data"; import { CalendarClock, FileCheck2, TriangleAlert, FileText, ArrowRight, Award } from "lucide-react";
export default function Exam(){
 const {profile,scopeOrg,ownerId}=useApp(); const [d,setD]=useState<any>(null); useEffect(()=>{ if(profile) fetchAll(scopeOrg(),ownerId(),profile).then(setD); },[profile]);
 if(!d) return <Gate><Shell title="Exam Controller"><div className="grid g3"><div className="skel" style={{height:104}}/><div className="skel" style={{height:104}}/><div className="skel" style={{height:104}}/></div><div className="skel" style={{height:180,marginTop:16}}/></Shell></Gate>;
 const upcoming=d.tests.filter((t:any)=>t.status==="scheduled").sort((a:any,b:any)=>String(a.test_date)<String(b.test_date)?-1:1);
 const done=d.tests.filter((t:any)=>t.status==="done").length;
 const byDate:Record<string,any[]>={}; upcoming.forEach((t:any)=>{const k=String(t.test_date||"").slice(0,10); (byDate[k]=byDate[k]||[]).push(t);});
 const clash=Object.entries(byDate).filter(([_,v])=>v.length>1);
 return <Gate roles={["exam_controller","principal"]}><Shell title="Exam Controller" sub="Month planner, admit list and result readiness.">
  <div className="hero" style={{marginBottom:18}}><div className="hero-stats">
   <div className="hs"><div className="hs-label"><CalendarClock size={14}/> Scheduled</div><div className="hs-num">{upcoming.length}</div><div className="hs-sub">upcoming tests</div></div>
   <div className="hs"><div className="hs-label"><FileCheck2 size={14}/> Done</div><div className="hs-num">{done}</div><div className="hs-sub">marks entered</div></div>
   <div className="hs"><div className="hs-label"><TriangleAlert size={14}/> Same-day clashes</div><div className="hs-num" style={clash.length?{color:"#f3c969"}:{}}>{clash.length}</div><div className="hs-sub">{clash.length?"needs rescheduling":"all clear"}</div></div>
  </div></div>
  {clash.map(([date,v]:any)=><div key={date} className="msgbar err" style={{background:"#fdf6e9",borderColor:"#ecd9a8",color:"#7c5a10"}}><TriangleAlert size={18}/><span><b>{date}</b>: {v.length} tests on the same day — consider rescheduling from the Tests page.</span></div>)}
  <div className="sec-head"><span className="sec-ico"><CalendarClock size={19}/></span><h2>Upcoming — admit-card list</h2><span className="sp"/><Link className="btn small ghost" href="/tests">Schedule / reschedule <ArrowRight size={14}/></Link></div>
  {upcoming.length?<div className="card noprint">{upcoming.map((t:any)=><div key={t.id} className="row-item" style={{alignItems:"flex-start"}}><div><b>{t.title}</b> <span className="badge gold">{t.test_type}</span><div className="small muted" style={{marginTop:3}}><Link className="linkname" href={`/classes/${t.class_id}`}>{className(d.classes,t.class_id)}</Link> · <span className="num">{String(t.test_date||"").slice(0,10)}</span></div><div className="small" style={{marginTop:5}}>Students: {(()=>{const ss=d.students.filter((s:any)=>s.class_id===t.class_id); return ss.length?ss.map((s:any,i:number)=><span key={s.id}><Link className="linkname" href={`/students/${s.id}`}>{s.full_name}</Link>{i<ss.length-1?", ":""}</span>):"—";})()}</div></div><span className="badge num">{String(t.test_date||"").slice(5,10)}</span></div>)}</div>
  :<div className="empty"><span className="e-ico"><FileText size={26}/></span><b>Nothing scheduled</b>No upcoming tests. Create one from the Tests page.<div style={{marginTop:12}}><Link className="btn small" href="/tests">Open Tests</Link></div></div>}
  <p style={{marginTop:18}}><Link className="btn" href="/tests">Schedule / reschedule tests</Link> <Link className="btn gold" href="/results"><Award size={16}/> Result cards</Link></p>
 </Shell></Gate>;
}
