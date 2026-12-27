"use client";
import { useEffect, useState } from "react"; import Link from "next/link"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp } from "@/lib/store"; import { fetchAll, className } from "@/lib/data";
export default function Exam(){
 const {profile,scopeOrg,ownerId}=useApp(); const [d,setD]=useState<any>(null); useEffect(()=>{ if(profile) fetchAll(scopeOrg(),ownerId(),profile).then(setD); },[profile]);
 if(!d) return <Gate><Shell title="Exams"><p className="muted">Loading…</p></Shell></Gate>;
 const upcoming=d.tests.filter((t:any)=>t.status==="scheduled").sort((a:any,b:any)=>String(a.test_date)<String(b.test_date)?-1:1);
 const byDate:Record<string,any[]>={}; upcoming.forEach((t:any)=>{const k=String(t.test_date||"").slice(0,10); (byDate[k]=byDate[k]||[]).push(t);});
 const clash=Object.entries(byDate).filter(([_,v])=>v.length>1);
 return <Gate roles={["exam_controller","principal"]}><Shell title="Exam Controller" sub="Month planner, admit list and result readiness.">
  <div className="grid g3"><div className="card"><div className="muted small">Scheduled</div><b style={{fontSize:24}}>{upcoming.length}</b></div><div className="card"><div className="muted small">Done (marks entered)</div><b style={{fontSize:24}}>{d.tests.filter((t:any)=>t.status==="done").length}</b></div><div className="card"><div className="muted small">Same-day clashes</div><b style={{fontSize:24}}>{clash.length}</b></div></div>
  {clash.map(([date,v]:any)=><div key={date} className="card" style={{marginTop:12,borderColor:"var(--warn)"}}><b>{date}</b>: {v.length} tests same day — consider rescheduling from Tests page.</div>)}
  <h2>Upcoming — admit-card list</h2><div className="card noprint">{upcoming.map((t:any)=><div key={t.id} style={{borderBottom:"1px solid var(--line)",padding:"8px 0"}}><b>{t.title}</b> · {className(d.classes,t.class_id)} · {String(t.test_date||"").slice(0,10)} · {t.test_type}<div className="small muted">Students: {d.students.filter((s:any)=>s.class_id===t.class_id).map((s:any)=>s.full_name).join(", ")||"—"}</div></div>)}</div>
  <p><Link className="btn" href="/tests">Schedule / reschedule tests</Link> <Link className="btn gold" href="/results">Result cards</Link></p>
 </Shell></Gate>;
}
