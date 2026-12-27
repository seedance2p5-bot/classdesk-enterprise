"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll, className, fmtRs } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { ROLES } from "@/lib/roles";
import { classSuffix, genderBadge } from "@/lib/flex";
import { Modal, Field, ChipSelect, Tabs, Avatar, EntityCard, EmptyState, SkeletonCards, IconAction, useToast } from "@/components/ui";
import { GraduationCap, CalendarRange, Users, PencilLine, ChevronRight, CircleAlert, School, ClipboardList, CalendarCheck2, Phone, MessageCircle, Wallet, DoorOpen } from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function TeacherDetail() {
  const { id } = useParams() as any;
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [depts, setDepts] = useState<any[]>([]);
  const [tab, setTab] = useState("classes");
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");
  const [name, setName] = useState(""); const [campPref, setCampPref] = useState("all");

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then((x) => { setD(x); const t = x.profiles.find((y: any) => y.id === id); if (t) { setName(t.full_name || ""); setCampPref(t.campus_pref || "all"); } });
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line
  useEffect(() => { supabase.from("departments").select("id,name").then(({ data }) => setDepts(data || [])); }, []);
  useEffect(() => { try { const t = new URLSearchParams(location.search).get("tab"); if (t) setTab(t); } catch {} }, []);

  const calc = useMemo(() => {
    if (!d) return null;
    const t = d.profiles.find((x: any) => x.id === id); if (!t) return null;
    const myAssign = d.assignments.filter((a: any) => a.teacher_id === id);
    const mySlots = d.slots.filter((s: any) => s.teacher_id === id).sort((a: any, b: any) => (a.day_of_week - b.day_of_week) || ((a.period || 0) - (b.period || 0)));
    const classIds = [...new Set([...myAssign.map((a: any) => a.class_id), ...mySlots.map((s: any) => s.class_id)].filter(Boolean))];
    const myStudents = d.students.filter((s: any) => classIds.includes(s.class_id));
    const dow = new Date().getDay() || 7;
    const todaySlots = mySlots.filter((s: any) => s.day_of_week === dow);
    const mySubjects = [...new Set(myAssign.map((a: any) => d.subjects.find((x: any) => x.id === a.subject_id)?.name).filter((x: string | undefined): x is string => Boolean(x)))] as string[];
    const mySubjectIds = new Set(myAssign.map((a: any) => a.subject_id).filter(Boolean));
    // tests conducted: tests in their classes for subjects they teach there (or any subject if no assignment rows)
    const myTests = d.tests.filter((t2: any) => classIds.includes(t2.class_id) && (!mySubjectIds.size || !t2.subject_id || mySubjectIds.has(t2.subject_id)));
    const myTestIds = new Set(myTests.map((t2: any) => t2.id));
    const marksArr = d.marks.filter((m: any) => myTestIds.has(m.test_id)).map((m: any) => { const tt = d.tests.find((x: any) => x.id === m.test_id); return tt?.max_marks ? (Number(m.marks_obtained) / Number(tt.max_marks)) * 100 : null; }).filter((v: any) => v !== null);
    const avgPct = marksArr.length ? Math.round(marksArr.reduce((a: number, b: number) => a + b, 0) / marksArr.length) : null;
    const todayStr = new Date().toISOString().slice(0, 10);
    const markedByMeToday = d.attendance.filter((a: any) => a.marked_by === id && String(a.date).slice(0, 10) === todayStr).length;
    const myLeaves = (d.leaves || []).filter((l: any) => l.teacher_id === id);
    const monthKey = todayStr.slice(0, 7);
    const paidMap = new Map<string, number>();
    d.fees.filter((f: any) => f.month_label === monthKey).forEach((f: any) => paidMap.set(f.student_id, (paidMap.get(f.student_id) || 0) + Number(f.amount || 0)));
    const feePaid = (s: any) => (paidMap.get(s.id) || 0) >= Number(s.monthly_fee || 0) * (1 - (s.discount_pct || 0) / 100) - 0.5;
    return { t, myAssign, mySlots, classIds, myStudents, dow, todaySlots, mySubjects, myTests, avgPct, markedByMeToday, myLeaves, feePaid, todayStr };
  }, [d, id]);

  if (!d || !calc) return <Gate><Shell title="Teacher"><div className="skel-hero" aria-hidden="true"><div className="skel-line light" style={{ width: 200, height: 20 }} /><div className="skel-line light" style={{ width: 300, height: 12 }} /></div><SkeletonCards count={4} /></Shell></Gate>;
  const { t, myAssign, mySlots, classIds, myStudents, dow, todaySlots, mySubjects, myTests, avgPct, markedByMeToday, myLeaves, feePaid, todayStr } = calc;
  if (!t) return <Gate><Shell title="Teacher"><EmptyState icon={GraduationCap} title="Teacher not found" text="This teacher isn't in your organisation." actionLabel="Back to teachers" onAction={() => location.assign("/teachers")} /></Shell></Gate>;
  const deptName = (t as any).department_id ? depts.find((x: any) => x.id === (t as any).department_id)?.name : null;

  async function save(e: any) {
    e.preventDefault(); setFerr(""); setBusy(true);
    const { error } = await supabase.from("profiles").update({ full_name: name, campus_pref: campPref }).eq("id", id);
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not save teacher", error.message); return; }
    await audit(profile, scopeOrg(), "teacher_edited", "teacher", name);
    toast.success("Teacher saved", name); setOpen(false); load();
  }

  const tabs = [
    { key: "classes", label: "Classes", icon: School, count: classIds.length },
    { key: "timetable", label: "Timetable", icon: CalendarRange, count: mySlots.length },
    { key: "attendance", label: "Attendance & Leave", icon: CalendarCheck2 },
    { key: "students", label: "Students", icon: Users, count: myStudents.length },
    { key: "performance", label: "Performance", icon: ClipboardList },
  ];

  return <Gate><Shell title={t.full_name} sub={`${ROLES[t.role]?.label || t.role} · campus view: ${t.campus_pref || "all"}`}>
    <div className="page-hero ui-in" style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
        <Avatar name={t.full_name} size={76} />
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1 className="ph-title" style={{ margin: 0 }}>{t.full_name} {t.is_test ? <span className="badge gold" style={{ verticalAlign: "middle" }}>TEST</span> : null}</h1>
          <p className="ph-sub" style={{ margin: "4px 0 8px" }}>{ROLES[t.role]?.label || t.role}{mySubjects.length ? ` · ${mySubjects.join(", ")}` : ""}{deptName ? ` · ${deptName}` : ""} · {t.email || ""}</p>
          <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
            <span className="badge">{t.campus_pref && t.campus_pref !== "all" ? `${t.campus_pref} campus view` : "all campuses"}</span>
            {mySubjects.map((s: string) => <span key={s} className="badge gold">{s}</span>)}
            <span className="badge num">{mySlots.length} lectures/week</span>
          </div>
        </div>
        {canWrite ? <button className="btn gold add-btn noprint" onClick={() => { setFerr(""); setOpen(true); }}><PencilLine size={17} /> Edit teacher</button> : null}
      </div>
      <div className="ph-stats" style={{ marginTop: 14 }}>
        <div className="ph-stat"><span className="ph-stat-label"><School size={13} /> Classes</span><span className="ph-stat-value num">{classIds.length}</span><span className="ph-stat-sub">assigned</span></div>
        <div className="ph-stat"><span className="ph-stat-label"><Users size={13} /> Students</span><span className="ph-stat-value num">{myStudents.length}</span><span className="ph-stat-sub">in your classes</span></div>
        <div className="ph-stat"><span className="ph-stat-label"><CalendarRange size={13} /> Lectures today</span><span className="ph-stat-value num">{todaySlots.length}</span><span className="ph-stat-sub">{DAYS[dow - 1]}</span></div>
        <div className="ph-stat"><span className="ph-stat-label"><ClipboardList size={13} /> Avg results</span><span className="ph-stat-value num">{avgPct !== null ? avgPct + "%" : "—"}</span><span className="ph-stat-sub">{myTests.length} tests conducted</span></div>
      </div>
    </div>

    <Tabs tabs={tabs} value={tab} onChange={setTab} />

    {tab === "classes" ? <div>
      {classIds.length ? <div className="grid g3">{classIds.map((cid: string, i: number) => { const c = d.classes.find((x: any) => x.id === cid); if (!c) return null; const subs = [...new Set(myAssign.filter((a: any) => a.class_id === cid).map((a: any) => d.subjects.find((x: any) => x.id === a.subject_id)?.name).filter(Boolean))]; const n = d.students.filter((s: any) => s.class_id === cid).length; const slotsToday = mySlots.filter((s: any) => s.class_id === cid && s.day_of_week === dow).length; return (
        <EntityCard key={cid} href={`/classes/${cid}`} name={`${c.name} ${c.section || ""}`} index={i}
          title={<>{c.name} {c.section}{classSuffix(c)}</>}
          meta={<>{subs.join(", ") || "in-charge"}{c.campus ? ` · ${c.campus} campus` : ""}</>}
          badges={<>{slotsToday ? <span className="badge ok">{slotsToday} lecture(s) today</span> : <span className="badge">no lecture today</span>}</>}
          stats={[{ label: "Students", value: n }, { label: "Lectures/week", value: mySlots.filter((s: any) => s.class_id === cid).length }]} />
      ); })}</div>
        : <EmptyState icon={School} title="No classes assigned yet" text="Principal/HR can assign classes from the Timetable." actionLabel="Open timetable" onAction={() => location.assign("/timetable")} />}
    </div> : null}

    {tab === "timetable" ? <div>
      <div className="sec-head" style={{ marginTop: 0 }}><span className="sec-ico"><CalendarRange size={18} /></span><h2 style={{ margin: 0 }}>Today — {DAYS[dow - 1]}</h2></div>
      {todaySlots.length ? <div className="grid g3" style={{ marginBottom: 18 }}>{todaySlots.map((s: any, i: number) => (
        <Link key={s.id} href={`/classes/${s.class_id}`} className="tt-block today lift ui-in" style={{ animationDelay: `${i * 40}ms` }}><div className="small muted">Period {s.period} · {s.start_time}-{s.end_time}</div><b>{className(d.classes, s.class_id)}</b><div className="small">{d.subjects.find((x: any) => x.id === s.subject_id)?.name || ""} {d.rooms.find((x: any) => x.id === s.room_id)?.name ? `· ${d.rooms.find((x: any) => x.id === s.room_id)?.name}` : ""}</div></Link>))}
      </div> : <p className="muted small" style={{ marginBottom: 18 }}>No lectures today. <Link href="/timetable">Open timetable →</Link></p>}
      <div className="sec-head"><span className="sec-ico gold"><CalendarRange size={18} /></span><h2 style={{ margin: 0 }}>Full week ({mySlots.length})</h2></div>
      {mySlots.length ? <div className="grid g3">{DAYS.map((day, di) => { const ds = mySlots.filter((s: any) => s.day_of_week === di + 1); return (
        <div key={day} className="card lift" style={{ padding: 12, opacity: di + 1 === dow ? 1 : 0.92, borderColor: di + 1 === dow ? "var(--gold)" : undefined }}>
          <div className="between"><b>{day}</b>{di + 1 === dow ? <span className="badge gold">TODAY</span> : <span className="badge num">{ds.length}</span>}</div>
          {ds.length ? ds.map((s: any) => <Link key={s.id} href={`/classes/${s.class_id}`} className="row-item small" style={{ padding: "8px 2px", color: "var(--ink)" }}><span><span className="badge">P{s.period}</span> <b>{className(d.classes, s.class_id)}</b></span><span className="muted">{d.subjects.find((x: any) => x.id === s.subject_id)?.name || ""} · {s.start_time}-{s.end_time} <ChevronRight size={13} style={{ verticalAlign: -2 }} /></span></Link>) : <p className="small muted" style={{ margin: "8px 0 0" }}>Free day.</p>}
        </div>); })}</div>
        : <EmptyState icon={CalendarRange} title="No timetable slots" text="This teacher has no lectures scheduled yet." />}
    </div> : null}

    {tab === "attendance" ? <div className="grid g2" style={{ alignItems: "start" }}>
      <div className="card lift"><div className="card-title"><CalendarCheck2 size={19} /> Attendance taken today</div>
        <div style={{ fontSize: 30, fontWeight: 800 }} className="num">{markedByMeToday}</div>
        <p className="small muted" style={{ marginTop: 2 }}>student marks recorded by {t.full_name.split(" ")[0]} on {todayStr} · {todaySlots.length} lecture(s) today.</p>
        <div style={{ marginTop: 10 }}>{todaySlots.map((s: any) => { const n = d.attendance.filter((a: any) => a.class_id === s.class_id && String(a.date).slice(0, 10) === todayStr && a.marked_by === id).length; return <div key={s.id} className="row-item small"><span><span className="badge">P{s.period}</span> <Link className="linkname" href={`/classes/${s.class_id}?tab=attendance`}>{className(d.classes, s.class_id)}</Link></span><span className="badge num">{n} marked</span></div>; })}
        {!todaySlots.length ? <p className="muted small">No lectures today.</p> : null}</div>
        <div style={{ marginTop: 10 }}><Link className="btn small ghost" href="/attendance">Open attendance <DoorOpen size={14} /></Link></div>
      </div>
      <div className="card lift"><div className="card-title"><CalendarRange size={19} /> Leave record</div>
        {myLeaves.length ? myLeaves.slice(0, 10).map((l: any) => <div key={l.id} className="row-item"><span className="small"><b className="num">{String(l.from_date).slice(0, 10)} → {String(l.to_date).slice(0, 10)}</b><div className="muted">{l.reason || "—"}</div></span><span className={`badge ${l.status === "approved" ? "ok" : l.status === "rejected" ? "bad" : "warn"}`}>{l.status}</span></div>)
          : <p className="muted small">No leave applications from this teacher.</p>}
      </div>
    </div> : null}

    {tab === "students" ? <div>
      {myStudents.length ? <div className="grid g3">{[...myStudents].sort((a: any, b: any) => a.full_name.localeCompare(b.full_name)).map((s: any, i: number) => { const paid = feePaid(s); return (
        <EntityCard key={s.id} href={`/students/${s.id}`} name={s.full_name} index={i}
          title={<>{s.full_name} {s.is_sample ? <span className="badge gold">SAMPLE</span> : null}</>}
          meta={<>{genderBadge(s.gender || "")} {className(d.classes, s.class_id)}{s.parent_whatsapp ? ` · ${s.parent_whatsapp}` : ""}</>}
          badges={<span className={`badge ${paid ? "ok" : "warn"}`}>{paid ? "fee paid" : "fee pending"}</span>}
          stats={[{ label: "Monthly fee", value: fmtRs(s.monthly_fee) }]}
          actions={<>{s.parent_whatsapp ? <IconAction external href={`https://wa.me/${(s.parent_whatsapp || "").replace(/[^0-9]/g, "").replace(/^0/, "92")}`} label="WhatsApp parent" icon={MessageCircle} /> : null}{s.parent_whatsapp ? <IconAction href={`tel:${s.parent_whatsapp}`} label="Call parent" icon={Phone} /> : null}</>} />
      ); })}</div>
        : <EmptyState icon={Users} title="No students yet" text="Students appear here once this teacher has assigned classes." />}
    </div> : null}

    {tab === "performance" ? <div className="grid g2" style={{ alignItems: "start" }}>
      <div className="card lift"><div className="card-title"><ClipboardList size={19} /> Tests conducted ({myTests.length})</div>
        {myTests.length ? <>{[...myTests].sort((a: any, b: any) => String(b.test_date) < String(a.test_date) ? -1 : 1).slice(0, 10).map((tt: any) => { const ms = d.marks.filter((m: any) => m.test_id === tt.id); const av = ms.length && tt.max_marks ? Math.round(ms.reduce((a: number, m: any) => a + Number(m.marks_obtained) / Number(tt.max_marks) * 100, 0) / ms.length) : null; return (
          <div key={tt.id} className="row-item"><span className="small"><b>{tt.title}</b> <span className="muted">{className(d.classes, tt.class_id)} · <span className="num">{String(tt.test_date || "").slice(0, 10)}</span></span></span><span className="row" style={{ gap: 6 }}><span className="badge num">{ms.length} marks</span>{av !== null ? <span className={`badge ${av >= 55 ? "ok" : "bad"}`}>{av}% avg</span> : <span className="badge warn">{tt.status}</span>}</span></div>); })}
          <p className="small" style={{ marginTop: 10 }}><Link href="/tests">Open tests <ChevronRight size={14} /></Link></p>
        </> : <p className="muted small">No tests in this teacher&apos;s classes/subjects yet.</p>}
      </div>
      <div className="card lift"><div className="card-title"><GraduationCap size={19} /> At a glance</div>
        <div className="row-item"><span className="small muted">Lectures / week</span><b className="num">{mySlots.length}</b></div>
        <div className="row-item"><span className="small muted">Classes taught</span><b className="num">{classIds.length}</b></div>
        <div className="row-item"><span className="small muted">Students reached</span><b className="num">{myStudents.length}</b></div>
        <div className="row-item"><span className="small muted">Average result</span><b className="num">{avgPct !== null ? avgPct + "%" : "—"}</b></div>
        <div className="row-item"><span className="small muted">Attendance taken today</span><b className="num">{markedByMeToday} marks</b></div>
        <div className="row-item"><span className="small muted">Pending leave</span><b className="num">{myLeaves.filter((l: any) => l.status === "pending").length}</b></div>
        <div className="row-item"><span className="small muted">Subjects</span><b>{mySubjects.join(", ") || "—"}</b></div>
      </div>
    </div> : null}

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
