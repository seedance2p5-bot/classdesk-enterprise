"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll, className } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { ROLES } from "@/lib/roles";
import { classSuffix } from "@/lib/flex";
import { Modal, Field, ChipSelect, PageHeader, EmptyState, SkeletonCards, SkeletonHero, useToast } from "@/components/ui";
import { GraduationCap, CalendarRange, Users, PencilLine, ChevronRight, CircleAlert, School } from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function TeacherDetail() {
  const { id } = useParams() as any;
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");
  const [name, setName] = useState(""); const [campPref, setCampPref] = useState("all");

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then((x) => { setD(x); const t = x.profiles.find((y: any) => y.id === id); if (t) { setName(t.full_name || ""); setCampPref(t.campus_pref || "all"); } });
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  if (!d) return <Gate><Shell title="Teacher"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const t = d.profiles.find((x: any) => x.id === id);
  if (!t) return <Gate><Shell title="Teacher"><EmptyState icon={GraduationCap} title="Teacher not found" text="This teacher isn't in your organisation." actionLabel="Back to teachers" onAction={() => location.assign("/teachers")} /></Shell></Gate>;

  const myAssign = d.assignments.filter((a: any) => a.teacher_id === id);
  const mySlots = d.slots.filter((s: any) => s.teacher_id === id).sort((x: any, y: any) => x.day_of_week - y.day_of_week || x.period - y.period);
  const classIds = [...new Set([...myAssign.map((a: any) => a.class_id), ...mySlots.map((s: any) => s.class_id)].filter(Boolean))];
  const studCount = d.students.filter((s: any) => classIds.includes(s.class_id)).length;
  const dow = new Date().getDay() || 7;
  const todaySlots = mySlots.filter((s: any) => s.day_of_week === dow);
  const mySubjects = [...new Set(myAssign.map((a: any) => d.subjects.find((x: any) => x.id === a.subject_id)?.name).filter(Boolean))];

  async function save(e: any) {
    e.preventDefault(); setFerr(""); setBusy(true);
    const { error } = await supabase.from("profiles").update({ full_name: name, campus_pref: campPref }).eq("id", id);
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not save teacher", error.message); return; }
    await audit(profile, scopeOrg(), "teacher_edited", "teacher", name);
    toast.success("Teacher saved", name); setOpen(false); load();
  }

  return <Gate><Shell title={t.full_name} sub={`${ROLES[t.role]?.label || t.role} · campus view: ${t.campus_pref || "all"}`}>
    <PageHeader icon={GraduationCap} title={t.full_name}
      sub={`${ROLES[t.role]?.label || t.role}${mySubjects.length ? ` · ${mySubjects.join(", ")}` : ""} · ${t.email || ""}`}
      stats={[
        { icon: School, label: "Classes", value: classIds.length, sub: "assigned" },
        { icon: Users, label: "Students", value: studCount, sub: "in your classes" },
        { icon: CalendarRange, label: "Lectures today", value: todaySlots.length, sub: DAYS[dow - 1] },
      ]}
      actions={canWrite ? <button className="btn gold add-btn noprint" onClick={() => { setFerr(""); setOpen(true); }}><PencilLine size={17} /> Edit teacher</button> : null} />
    <div className="row" style={{ marginBottom: 14 }}>{t.is_test ? <span className="badge gold">TEST account</span> : null}<span className="badge">{t.email}</span><span className="badge">{t.campus_pref && t.campus_pref !== "all" ? `${t.campus_pref} campus view` : "all campuses"}</span></div>

    <div className="grid g2" style={{ alignItems: "start" }}>
      <div className="card"><div className="card-title"><CalendarRange size={19} /> Today&apos;s lectures</div>
        {todaySlots.length ? todaySlots.map((s: any) => <Link key={s.id} href={`/classes/${s.class_id}`} className="tt-block today lift" style={{ marginBottom: 8 }}><div className="small muted">Period {s.period} · {s.start_time}-{s.end_time}</div><b>{className(d.classes, s.class_id)}</b><div className="small">{d.subjects.find((x: any) => x.id === s.subject_id)?.name || ""}</div></Link>) : <p className="muted small">No lectures today. <Link href="/timetable">Open timetable →</Link></p>}
        <div className="card-title" style={{ marginTop: 16 }}><CalendarRange size={19} /> Full week</div>
        {mySlots.length ? mySlots.map((s: any) => <div key={s.id} className="row-item small"><span><span className="badge">{DAYS[(s.day_of_week || 1) - 1]} · P{s.period}</span> <Link href={`/classes/${s.class_id}`}>{className(d.classes, s.class_id)}</Link></span><span className="muted">{d.subjects.find((x: any) => x.id === s.subject_id)?.name || ""} · {s.start_time}-{s.end_time}</span></div>) : <p className="muted small">No timetable slots assigned yet.</p>}
      </div>
      <div className="card"><div className="card-title"><Users size={19} /> Assigned classes ({classIds.length})</div>
        {classIds.length ? classIds.map((cid: string) => { const c = d.classes.find((x: any) => x.id === cid); if (!c) return null; const subs = [...new Set(myAssign.filter((a: any) => a.class_id === cid).map((a: any) => d.subjects.find((x: any) => x.id === a.subject_id)?.name).filter(Boolean))]; const n = d.students.filter((s: any) => s.class_id === cid).length; return <Link key={cid} href={`/classes/${cid}`} className="row-item" style={{ color: "var(--ink)" }}><span><b>{c.name} {c.section}{classSuffix(c)}</b> <span className="muted small">{subs.join(", ") || "in-charge"}</span></span><span className="row"><span className="badge">{n} students</span><ChevronRight size={16} className="muted" /></span></Link>; }) : <p className="muted small">No classes assigned yet — principal/HR can assign from Timetable.</p>}
        <p className="small" style={{ marginTop: 8 }}><Link href="/timetable">Open timetable <ChevronRight size={14} /></Link></p>
      </div>
    </div>

    <Modal open={open} onClose={() => setOpen(false)} title="Edit teacher" sub={t.email || undefined} icon={PencilLine} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save teacher"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={save}>
        <Field label="Full name" icon={GraduationCap} required><input className="inp" required autoFocus value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Campus view preference" hint="Default view for this teacher. Never locks data.">
          <ChipSelect value={campPref} onChange={setCampPref} options={[{ value: "all", label: "All campuses" }, { value: "boys", label: "Boys only" }, { value: "girls", label: "Girls only" }]} />
        </Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  </Shell></Gate>;
}
