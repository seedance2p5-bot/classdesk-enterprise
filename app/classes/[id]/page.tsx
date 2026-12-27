"use client";
import { useEffect, useState } from "react"; import Link from "next/link"; import { useParams } from "next/navigation"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp, audit } from "@/lib/store"; import { fetchAll, fmtRs } from "@/lib/data"; import { supabase } from "@/lib/supabase"; import { classMode, modeLabel, genderBadge } from "@/lib/flex"; import { CalendarCheck2, ClipboardList, Users, Clock3, UserCheck, PencilLine, ChevronRight, CircleCheck, CircleAlert } from "lucide-react";
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export default function ClassDetail() {
  const { id } = useParams() as any; const { profile, scopeOrg, ownerId, canWrite } = useApp(); const [d, setD] = useState<any>(null); const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [edit, setEdit] = useState<any>(null);
  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then((x) => { setD(x); const c = x.classes.find((y: any) => y.id === id); if (c) setEdit({ name: c.name, section: c.section || "", gender_mode: classMode(c), campus: c.campus || "" }); });
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line
  if (!d) return <Gate><Shell title="Class"><div className="skel" style={{ height: 180 }} /></Shell></Gate>;
  const c = d.classes.find((x: any) => x.id === id);
  if (!c) return <Gate><Shell title="Class"><div className="card"><p>Class not found in this organisation.</p><Link href="/students">Back to students</Link></div></Shell></Gate>;
  const studs = d.students.filter((s: any) => s.class_id === id);
  const today = new Date().toISOString().slice(0, 10);
  const attT = d.attendance.filter((a: any) => a.class_id === id && a.date === today);
  const present = attT.filter((a: any) => a.status === "present" || a.status === "late").length;
  const slots = d.slots.filter((s: any) => s.class_id === id).sort((a: any, b: any) => a.day_of_week - b.day_of_week || a.period - b.period);
  const tests = d.tests.filter((t: any) => t.class_id === id);
  const teachIds = [...new Set(d.assignments.filter((a: any) => a.class_id === id).map((a: any) => a.teacher_id))];
  const monthKey = today.slice(0, 7); const paidMap = new Map<string, number>(); d.fees.filter((f: any) => f.month_label === monthKey).forEach((f: any) => paidMap.set(f.student_id, (paidMap.get(f.student_id) || 0) + Number(f.amount || 0)));
  const feePaid = (s: any) => (paidMap.get(s.id) || 0) >= Number(s.monthly_fee || 0) * (1 - (s.discount_pct || 0) / 100) - 0.5;
  async function saveEdit(e: any) { e.preventDefault(); setErr(""); const { error } = await supabase.from("classes").update({ name: edit.name, section: edit.section, gender_mode: edit.gender_mode, campus: edit.campus }).eq("id", id); if (error) { setErr(error.message); return; } await audit(profile, scopeOrg(), "class_edited", "class", edit.name); setMsg("Class saved."); load(); }
  return <Gate><Shell title={c.name} sub={`${c.section || ""} ${c.batch ? `· ${c.batch}${c.start_date ? ` (starts ${String(c.start_date).slice(0, 10)})` : ""}` : ""} · ${c.campus ? `${c.campus} campus` : "single / merged campus"} · ${modeLabel(classMode(c))}`}>
    {msg ? <div className="msgbar"><CircleCheck size={18}/><span>{msg}</span></div> : null}{err ? <div className="msgbar err"><CircleAlert size={18}/><span>{err}</span></div> : null}
    <div className="card" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
      <span className="avatar" style={{ width: 60, height: 60, fontSize: 20 }}>{(c.name || "C").split(" ").filter(Boolean).slice(0, 2).map((w: string) => w[0]).join("")}</span>
      <div style={{ flex: 1, minWidth: 200 }}><div className="serif" style={{ fontSize: 22, fontWeight: 800 }}>{c.name} {c.section}</div>
        <div className="row" style={{ marginTop: 4 }}><span className="badge">{modeLabel(classMode(c))}</span>{c.campus ? <span className="badge gold">{c.campus} campus</span> : <span className="badge">merged / single campus</span>}{c.batch ? <span className="badge">{c.batch}</span> : null}{studs.some((s: any) => s.is_sample) ? <span className="badge gold">SAMPLE</span> : null}</div></div>
      <div className="row">
        <span className="kpi" style={{ minWidth: 96 }}><span className="k-label" style={{ color: "var(--muted)" }}>Students</span><span className="k-value num" style={{ fontSize: 24 }}>{studs.length}</span></span>
        <span className="kpi" style={{ minWidth: 120 }}><span className="k-label" style={{ color: "var(--muted)" }}>Present today</span><span className="k-value num" style={{ fontSize: 24 }}>{attT.length ? `${present}/${attT.length}` : "—"}</span></span>
        <span className="kpi" style={{ minWidth: 110 }}><span className="k-label" style={{ color: "var(--muted)" }}>Fees this month</span><span className="k-value num" style={{ fontSize: 24 }}>{studs.filter((s: any) => feePaid(s)).length}/{studs.length}</span></span>
      </div>
      <div className="row">
        <Link className="btn" href={`/attendance?class=${id}`}><CalendarCheck2 size={16} /> Mark attendance</Link>
        <Link className="btn ghost" href={`/students?view=class`}><Users size={16} /> All students</Link>
        <Link className="btn ghost" href="/tests"><ClipboardList size={16} /> Tests</Link>
      </div>
    </div>
    <div className="grid g2" style={{ marginTop: 16, alignItems: "start" }}>
      <div className="card"><h3 style={{ marginTop: 0 }}>Students ({studs.length})</h3>
        {studs.length ? studs.map((s: any) => <div key={s.id} className="row-item"><Link href={`/students/${s.id}`}><b>{s.full_name}</b></Link><span className="row"><span className="badge" title={s.gender || "not set"}>{genderBadge(s.gender || "")}</span>{feePaid(s) ? <span className="badge ok">fee paid</span> : <span className="badge warn">fee pending</span>}<span className="small muted">{fmtRs(s.monthly_fee)}</span></span></div>) : <p className="muted">No students in this class yet. <Link href="/students">Add students →</Link></p>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="card"><h3 style={{ marginTop: 0 }}><Clock3 size={17} style={{ verticalAlign: -3 }} /> Timetable this week</h3>
          {slots.length ? slots.map((s: any) => <div key={s.id} className="row-item small"><span><span className="badge">{DAYS[(s.day_of_week || 1) - 1]} · P{s.period}</span> <b>{d.subjects.find((x: any) => x.id === s.subject_id)?.name || "—"}</b></span><span className="muted">{d.profiles.find((x: any) => x.id === s.teacher_id)?.full_name || ""} {s.start_time}-{s.end_time}</span></div>) : <p className="muted small">No timetable yet. <Link href="/timetable">Add timetable →</Link></p>}
          <p className="small" style={{ marginTop: 8 }}><Link href="/timetable">Open full timetable <ChevronRight size={14} /></Link></p>
        </div>
        <div className="card"><h3 style={{ marginTop: 0 }}><UserCheck size={17} style={{ verticalAlign: -3 }} /> Teachers</h3>
          {teachIds.length ? teachIds.map((tid: any) => { const t = d.profiles.find((x: any) => x.id === tid); return t ? <div key={tid} className="small" style={{ padding: "4px 0" }}><Link href={`/teachers/${tid}`}>{t.full_name}</Link> <span className="muted">· {[...new Set(d.assignments.filter((a: any) => a.class_id === id && a.teacher_id === tid).map((a: any) => d.subjects.find((x: any) => x.id === a.subject_id)?.name).filter(Boolean))].join(", ")}</span></div> : null; }) : <p className="muted small">No teacher assigned yet.</p>}
        </div>
        <div className="card"><h3 style={{ marginTop: 0 }}><ClipboardList size={17} style={{ verticalAlign: -3 }} /> Tests ({tests.length})</h3>
          {tests.length ? tests.map((t: any) => <div key={t.id} className="row-item small"><span><b>{t.title}</b> <span className="muted">{t.test_type} · {String(t.test_date || "").slice(0, 10)}</span></span><span className={`badge ${t.status === "done" ? "ok" : "warn"}`}>{t.status}</span></div>) : <p className="muted small">No tests yet. <Link href="/tests">Create a test →</Link></p>}
        </div>
        {canWrite && edit ? <form className="card" onSubmit={saveEdit}><h3 style={{ marginTop: 0 }}><PencilLine size={17} style={{ verticalAlign: -3 }} /> Edit class (right here)</h3>
          <div className="grid g2" style={{ gap: 10 }}>
            <div><label>Name</label><input className="inp" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} required /></div>
            <div><label>Section</label><input className="inp" value={edit.section} onChange={(e) => setEdit({ ...edit, section: e.target.value })} /></div>
            <div><label>Type</label><select className="inp" value={edit.gender_mode} onChange={(e) => setEdit({ ...edit, gender_mode: e.target.value })}><option value="mixed">Mixed — boys + girls</option><option value="boys">Boys class</option><option value="girls">Girls class</option></select></div>
            <div><label>Campus (optional)</label><select className="inp" value={edit.campus} onChange={(e) => setEdit({ ...edit, campus: e.target.value })}><option value="">Single / merged</option><option value="boys">Boys campus</option><option value="girls">Girls campus</option></select></div>
          </div><button className="btn small" style={{ marginTop: 12 }}>Save class</button></form> : null}
      </div>
    </div>
  </Shell></Gate>;
}
