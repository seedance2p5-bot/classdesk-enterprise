"use client";
import { useEffect, useRef, useState } from "react"; import Link from "next/link"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp } from "@/lib/store"; import { fetchAll, className, fmtRs } from "@/lib/data"; import { percent, holidayDates } from "@/lib/attendance"; import { waLink, fillTemplate } from "@/lib/whatsapp"; import { supabase } from "@/lib/supabase";
import { classSuffix } from "@/lib/flex";
export default function Results(){
 const {profile,org,scopeOrg,ownerId}=useApp(); const [d,setD]=useState<any>(null); const [cls,setCls]=useState(""); const [type,setType]=useState(""); const [subject,setSubject]=useState(""); const [studentId,setStudentId]=useState(""); const [allAtt,setAllAtt]=useState<any[]>([]);
 useEffect(()=>{ if(profile) fetchAll(scopeOrg(),ownerId(),profile).then(x=>{setD(x); if(x.classes[0]) setCls(x.classes[0].id);}); supabase.from("attendance").select("*").then(({data})=>setAllAtt(data||[])); },[profile]);
 if(!d) return <Gate><Shell title="Results"><p className="muted">Loading…</p></Shell></Gate>;
 const tests=d.tests.filter((t:any)=>(!cls||t.class_id===cls)&&(!type||t.test_type===type)&&(!subject||t.subject_id===subject));
 const students=d.students.filter((s:any)=>!cls||s.class_id===cls);
 const sel=students.find((s:any)=>s.id===studentId)||students[0];
 const rows=sel?tests.map((t:any)=>{const m=d.marks.find((x:any)=>x.test_id===t.id&&x.student_id===sel.id); return {t,m};}).filter((r:any)=>r.m):[];
 const total=rows.reduce((a:any,r:any)=>a+Number(r.m.marks_obtained||0),0); const maxTot=rows.reduce((a:any,r:any)=>a+Number(r.t.max_marks),0);
 const attPct=sel?percent(allAtt.filter((a:any)=>a.student_id===sel.id),holidayDates(d.holidays,sel.class_id)):0;
 const wa=sel?waLink(sel.parent_whatsapp,fillTemplate("Assalam-o-Alaikum, {parent}. Result of {student}: {marks} in {tests} tests at {org}. Attendance {pct}%. — {org}",{parent:sel.parent_name||"",student:sel.full_name,marks:rows.length?`${total}/${maxTot}`:"—",tests:String(rows.length),org:org?.name||"",pct:String(attPct)})):"";
 return <Gate><Shell title="Result cards & attendance cards" sub="Single, combined, by type/subject/term. Print or WhatsApp text + card image (Print → Save as PDF/image).">
  <div className="row noprint"><select className="inp" style={{maxWidth:180}} value={cls} onChange={e=>setCls(e.target.value)}><option value="">All classes</option>{d.classes.map((c:any)=><option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}</select>
  <select className="inp" style={{maxWidth:160}} value={type} onChange={e=>setType(e.target.value)}><option value="">All types</option>{["weekly","monthly","quiz","assignment","term","final"].map(x=><option key={x}>{x}</option>)}</select>
  <select className="inp" style={{maxWidth:180}} value={subject} onChange={e=>setSubject(e.target.value)}><option value="">All subjects</option>{d.subjects.map((s:any)=><option key={s.id} value={s.id}>{s.name}</option>)}</select>
  <select className="inp" style={{maxWidth:220}} value={sel?.id||""} onChange={e=>setStudentId(e.target.value)}>{students.map((s:any)=><option key={s.id} value={s.id}>{s.full_name}</option>)}</select>
  <button className="btn gold" onClick={()=>window.print()}>Print / save card</button>{sel?.parent_whatsapp?<a className="btn" href={wa} target="_blank" rel="noreferrer">WhatsApp result text</a>:null}</div>
  {sel?<div className="card" style={{marginTop:16,maxWidth:800,marginLeft:"auto",marginRight:"auto",borderTop:"6px solid var(--gold)"}}>
   <div className="between"><div><div style={{fontWeight:800,fontSize:20}}>{org?.name||"ClassDesk"}</div><div className="small muted">Result Card {sel.is_sample?"· SAMPLE":""}</div></div><div className="small">Class: <b>{className(d.classes,sel.class_id)}</b> · Roll {sel.roll_no||"—"}</div></div>
   <h3 style={{textAlign:"center"}}>{sel.full_name}</h3>
   <table><thead><tr><th>Test</th><th>Type</th><th>Subject</th><th>Date</th><th>Marks</th><th>Result</th></tr></thead><tbody>{rows.map(({t,m}:any)=><tr key={m.id}><td>{t.title}</td><td>{t.test_type}</td><td>{d.subjects.find((s:any)=>s.id===t.subject_id)?.name||"—"}</td><td>{String(t.test_date||"").slice(0,10)}</td><td>{m.marks_obtained}/{t.max_marks}</td><td>{Number(m.marks_obtained)>=Number(t.pass_marks)?<span className="badge ok">Pass</span>:<span className="badge bad">Fail</span>}</td></tr>)}
   {!rows.length?<tr><td colSpan={6} className="muted">No marks in this filter.</td></tr>:null}</tbody></table>
   <div className="between" style={{marginTop:12}}><span>Total <b>{total}/{maxTot}</b></span><span>Attendance (all time, holidays excluded): <b>{attPct}%</b></span><span>Fees paid: <b>{fmtRs(d.fees.filter((f:any)=>f.student_id===sel.id).reduce((a:any,f:any)=>a+Number(f.amount),0))}</b></span></div>
   <p className="small muted" style={{marginTop:12}}>Monthly attendance card: open student profile → Attendance tab for the full-year calendar. Parent link shows the same latest performance.</p></div>
  :<p className="muted">No student in this class.</p>}
  <h2>Class summary</h2><div className="card" style={{overflowX:"auto"}}><table><thead><tr><th>Student</th><th>Tests</th><th>Average %</th><th>Attendance %</th></tr></thead><tbody>{students.map((s:any)=>{const ms=tests.flatMap((t:any)=>{const m=d.marks.find((x:any)=>x.test_id===t.id&&x.student_id===s.id); return m?[{m,t}]:[];}); const avg=ms.length?Math.round(ms.reduce((a:any,r:any)=>a+Number(r.m.marks_obtained)/Number(r.t.max_marks)*100,0)/ms.length):0; return <tr key={s.id}><td><Link href={`/students/${s.id}`}>{s.full_name}</Link></td><td>{ms.length}</td><td>{avg}%</td><td>{percent(allAtt.filter((a:any)=>a.student_id===s.id),holidayDates(d.holidays,s.class_id))}%</td></tr>;})}</tbody></table></div>
 </Shell></Gate>;
}
