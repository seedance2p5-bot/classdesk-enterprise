"use client";
import { useEffect, useState } from "react"; import Link from "next/link"; import { useParams } from "next/navigation"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp, audit } from "@/lib/store"; import { fetchAll, className } from "@/lib/data"; import { supabase } from "@/lib/supabase"; import { ROLES } from "@/lib/roles"; import { CalendarRange, Users, PencilLine, ChevronRight, CircleCheck, CircleAlert } from "lucide-react";
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export default function TeacherDetail() {
  const { id } = useParams() as any; const { profile, scopeOrg, ownerId, canWrite } = useApp(); const [d, setD] = useState<any>(null); const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [name, setName] = useState(""); const [campPref, setCampPref] = useState("all");
  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then((x) => { setD(x); const t = x.profiles.find((y: any) => y.id === id); if (t) { setName(t.full_name || ""); setCampPref(t.campus_pref || "all"); } });
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line
  if (!d) return <Gate><Shell title="Teacher"><div className="skel" style={{ height: 180 }} /></Shell></Gate>;
  const t = d.profiles.find((x: any) => x.id === id);
  if (!t) return <Gate><Shell title="Teacher"><div className="card"><p>Teacher not found here.</p><Link href="/hr">Back to HR</Link></div></Shell></Gate>;
  const myAssign = d.assignments.filter((a: any) => a.teacher_id === id);
  const mySlots = d.slots.filter((s: any) => s.teacher_id === id).sort((a: any, b: any) => a.day_of_week - b.day_of_week || a.period - b.period);
  const classIds = [...new Set([...myAssign.map((a: any) => a.class_id), ...mySlots.map((s: any) => s.class_id)].filter(Boolean))];
  const studCount = d.students.filter((s: any) => classIds.includes(s.class_id)).length;
  const dow = new Date().getDay() || 7; const todaySlots = mySlots.filter((s: any) => s.day_of_week === dow);
  async function save(e: any) { e.preventDefault(); setErr(""); const { error } = await supabase.from("profiles").update({ full_name: name, campus_pref: campPref }).eq("id", id); if (error) { setErr(error.message); return; } await audit(profile, scopeOrg(), "teacher_edited", "teacher", name); setMsg("Teacher saved."); load(); }
  return <Gate><Shell title={t.full_name} sub={`${ROLES[t.role]?.label || t.role} · ${t.department_id ? "department member" : "no department"} · campus view: ${t.campus_pref || "all"}`}>
    {msg ? <div className="msgbar"><CircleCheck size={18}/><span>{msg}</span></div> : null}{err ? <div className="msgbar err"><CircleAlert size={18}/><span>{err}</span></div> : null}
    <div className="card" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
      <span className="avatar" style={{ width: 60, height: 60, fontSize: 20 }}>{(t.full_name || "?").split(" ").map((w: string) => w[0]).slice(0, 2).join("")}</span>
      <div style={{ flex: 1, minWidth: 200 }}><div className="serif" style={{ fontSize: 22, fontWeight: 800 }}>{t.full_name}</div>
        <div className="row" style={{ marginTop: 4 }}><span className="badge">{ROLES[t.role]?.label || t.role}</span>{t.is_test ? <span className="badge gold">TEST account</span> : null}<span className="badge">{t.email}</span></div></div>
      <div className="row">
        <span className="kpi" style={{ minWidth: 90 }}><span className="k-label" style={{ color: "var(--muted)" }}>Classes</span><span className="k-value num" style={{ fontSize: 24 }}>{classIds.length}</span></span>
        <span className="kpi" style={{ minWidth: 90 }}><span className="k-label" style={{ color: "var(--muted)" }}>Students</span><span className="k-value num" style={{ fontSize: 24 }}>{studCount}</span></span>
        <span className="kpi" style={{ minWidth: 110 }}><span className="k-label" style={{ color: "var(--muted)" }}>Lectures today</span><span className="k-value num" style={{ fontSize: 24 }}>{todaySlots.length}</span></span>
      </div>
    </div>
    <div className="grid g2" style={{ marginTop: 16, alignItems: "start" }}>
      <div className="card"><h3 style={{ marginTop: 0 }}><CalendarRange size={17} style={{ verticalAlign: -3 }} /> Today&apos;s lectures</h3>
        {todaySlots.length ? todaySlots.map((s: any) => <Link key={s.id} href={`/classes/${s.class_id}`} className="tt-block today lift" style={{ marginBottom: 8 }}><div className="small muted">Period {s.period} · {s.start_time}-{s.end_time}</div><b>{className(d.classes, s.class_id)}</b><div className="small">{d.subjects.find((x: any) => x.id === s.subject_id)?.name || ""}</div></Link>) : <p className="muted small">No lectures today. <Link href="/timetable">Open timetable →</Link></p>}
        <h3><CalendarRange size={17} style={{ verticalAlign: -3 }} /> Full week</h3>
        {mySlots.length ? mySlots.map((s: any) => <div key={s.id} className="row-item small"><span><span className="badge">{DAYS[(s.day_of_week || 1) - 1]} · P{s.period}</span> <Link href={`/classes/${s.class_id}`}>{className(d.classes, s.class_id)}</Link></span><span className="muted">{d.subjects.find((x: any) => x.id === s.subject_id)?.name || ""} · {s.start_time}-{s.end_time}</span></div>) : <p className="muted small">No timetable slots assigned yet.</p>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="card"><h3 style={{ marginTop: 0 }}><Users size={17} style={{ verticalAlign: -3 }} /> Assigned classes ({classIds.length})</h3>
          {classIds.length ? classIds.map((cid: string) => { const c = d.classes.find((x: any) => x.id === cid); const subs = [...new Set(myAssign.filter((a: any) => a.class_id === cid).map((a: any) => d.subjects.find((x: any) => x.id === a.subject_id)?.name).filter(Boolean))]; const n = d.students.filter((s: any) => s.class_id === cid).length; return c ? <div key={cid} className="row-item"><span><Link href={`/classes/${cid}`}><b>{c.name} {c.section}</b></Link> <span className="muted small">{subs.join(", ") || "in-charge"}</span></span><span className="badge">{n} students</span></div> : null; }) : <p className="muted small">No classes assigned yet — principal/HR can assign from Timetable.</p>}
          <p className="small" style={{ marginTop: 8 }}><Link href="/timetable">Open timetable <ChevronRight size={14} /></Link></p>
        </div>
        {canWrite ? <form className="card" onSubmit={save}><h3 style={{ marginTop: 0 }}><PencilLine size={17} style={{ verticalAlign: -3 }} /> Edit teacher (right here)</h3>
          <label>Full name</label><input className="inp" value={name} onChange={(e) => setName(e.target.value)} required />
          <label>Campus view preference</label><select className="inp" value={campPref} onChange={(e) => setCampPref(e.target.value)}><option value="all">All campuses</option><option value="boys">Boys campus only</option><option value="girls">Girls campus only</option></select>
          <button className="btn small" style={{ marginTop: 12 }}>Save teacher</button></form> : null}
      </div>
    </div>
  </Shell></Gate>;
}
