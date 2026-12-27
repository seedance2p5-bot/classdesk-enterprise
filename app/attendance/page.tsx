"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { STATUSES, percent, holidayDates } from "@/lib/attendance";
import { downloadCSV } from "@/lib/csv";
import { classMode, modeLabel, studentFitsClass, genderBadge, classSuffix } from "@/lib/flex";
import { Modal, Field, ChipSelect, PageHeader, AddBtn, FAB, EmptyState, SkeletonCards, SkeletonHero, Avatar, useToast } from "@/components/ui";
import { CalendarCheck2, CalendarDays, CircleCheck, Users, Save, FileSpreadsheet, Umbrella, CalendarPlus, TriangleAlert, CircleAlert } from "lucide-react";

export default function Attendance() {
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [cls, setCls] = useState(""); const [date, setDate] = useState("");
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [holiday, setHoliday] = useState<any>({ date: "", title: "", class_id: "", announce: true });
  const [holOpen, setHolOpen] = useState(false); const [busy, setBusy] = useState(false); const [herr, setHerr] = useState("");

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then((x) => { setD(x); const qp = typeof window !== "undefined" ? new URLSearchParams(location.search).get("class") : null; const want = qp && x.classes.some((c: any) => c.id === qp) ? qp : null; if (want) setCls(want); else if (!cls && x.classes[0]) setCls(x.classes[0].id); });
  useEffect(() => { if (!date) setDate(new Date().toISOString().slice(0, 10)); if (profile) load(); }, [profile, date]); // eslint-disable-line
  useEffect(() => { if (d) { const m: Record<string, string> = {}; d.attendance.filter((a: any) => String(a.date).slice(0, 10) === date).forEach((a: any) => (m[a.student_id] = a.status)); setMarks(m); } }, [d, date]);

  async function saveAll() {
    setBusy(true);
    const rows = d.students.filter((s: any) => s.class_id === cls && s.is_active && studentFitsClass(s, d.classes.find((c: any) => c.id === cls))).map((s: any) => ({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: s.id, class_id: cls, date, status: marks[s.id] || "present", marked_by: profile?.id }));
    const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "student_id,date" });
    setBusy(false);
    if (error) { toast.error("Could not save attendance", error.message); return; }
    await audit(profile, scopeOrg(), "attendance_marked", "class", `${date} ${rows.length} students`);
    toast.success("Attendance saved", `${rows.length} students · ${date}`);
    load();
  }
  function markAll(v: string) { const m: any = {}; d.students.filter((s: any) => s.class_id === cls && studentFitsClass(s, d.classes.find((c: any) => c.id === cls))).forEach((s: any) => (m[s.id] = v)); setMarks(m); }
  async function addHoliday(e: any) {
    e.preventDefault(); setHerr("");
    if (!holiday.date || !holiday.title.trim()) { setHerr("Date and title are required."); return; }
    setBusy(true);
    const { error } = await supabase.from("holidays").insert({ organization_id: scopeOrg(), owner_id: ownerId(), date: holiday.date, title: holiday.title.trim(), class_id: holiday.class_id || null, announce: holiday.announce });
    if (error) { setBusy(false); setHerr(error.message); toast.error("Could not save holiday", error.message); return; }
    if (holiday.announce) await supabase.from("announcements").insert({ organization_id: scopeOrg(), owner_id: ownerId(), title: `Holiday: ${holiday.title}`, body: `${holiday.date} — holiday${holiday.class_id ? " for one class" : " for whole organisation"}.`, kind: "holiday" });
    setBusy(false);
    await audit(profile, scopeOrg(), "holiday_added", "holiday", holiday.title);
    toast.success("Holiday saved", `${holiday.title} · ${holiday.date} — excluded from %`);
    setHoliday({ date: "", title: "", class_id: "", announce: true }); setHolOpen(false); load();
  }

  if (!d) return <Gate><Shell title="Attendance"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const curCls = d.classes.find((c: any) => c.id === cls);
  const allInCls = d.students.filter((s: any) => s.class_id === cls && s.is_active);
  const studs = allInCls.filter((s: any) => studentFitsClass(s, curCls));
  const excluded = allInCls.length - studs.length;
  const holSet = holidayDates(d.holidays, cls);
  const monthRows = d.attendance.filter((a: any) => a.class_id === cls && String(a.date).startsWith(date.slice(0, 7)));
  const markedCount = studs.filter((s: any) => marks[s.id]).length;
  const presentCount = studs.filter((s: any) => marks[s.id] === "present" || marks[s.id] === "late").length;
  const absentCount = studs.filter((s: any) => marks[s.id] === "absent").length;
  const pctCls = (v: number) => v >= 90 ? "badge ok" : v >= 75 ? "badge gold" : "badge bad";
  const openHol = () => { setHerr(""); setHolOpen(true); };

  return <Gate><Shell title="Daily attendance" sub="One tap per student: Present, Absent, Late, Leave. Then Save.">
    <PageHeader icon={CalendarCheck2} title="Daily attendance" sub="One tap per student — holidays never spoil the percentage."
      stats={[
        { icon: Users, label: "Roster", value: studs.length, sub: curCls ? `${curCls.name} ${curCls.section || ""}` : "choose a class" },
        { icon: CalendarCheck2, label: "Marked", value: `${markedCount}/${studs.length}`, sub: date || "—" },
        { icon: CircleCheck, label: "Present + late", value: presentCount, sub: "on selected date" },
        { icon: TriangleAlert, label: "Absent", value: absentCount, sub: "on selected date" },
      ]}
      actions={canWrite ? <AddBtn onClick={openHol} icon={CalendarPlus}>Add holiday</AddBtn> : null} />

    <div className="card lift noprint"><div className="card-title"><CalendarCheck2 size={19} /> Mark attendance</div>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <select className="inp" style={{ maxWidth: 250 }} value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Class">{d.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}</select>
        <input className="inp" type="date" style={{ maxWidth: 180 }} value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
        <button className="btn ghost" onClick={() => markAll("present")}>All present</button>
        <button className="btn gold" onClick={saveAll} disabled={busy}><Save size={16} />{busy ? "Saving…" : "Save attendance"}</button>
        <button className="btn ghost" onClick={() => downloadCSV("register.csv", d.attendance.filter((a: any) => a.class_id === cls).map((a: any) => ({ date: a.date, student: d.students.find((s: any) => s.id === a.student_id)?.full_name || "", status: a.status })))}><FileSpreadsheet size={15} /> Export register</button>
      </div>
      {holSet.has(date) ? <p style={{ marginTop: 10 }}><span className="badge warn"><Umbrella size={13} /> Holiday on this date — excluded from %</span></p> : null}
      {curCls ? <p className="small muted" style={{ marginTop: 10 }}>{modeLabel(classMode(curCls))}{curCls.campus ? ` · ${curCls.campus} campus` : ""} — roster shows {classMode(curCls) === "mixed" ? "everyone" : classMode(curCls) === "boys" ? "boys (+ gender not set, shown ?)" : "girls (+ gender not set, shown ?)"}{excluded ? ` · ${excluded} opposite-gender student(s) hidden by logic (still in Students list)` : ""}</p> : null}
    </div>

    {!studs.length ? <div style={{ marginTop: 16 }}><EmptyState icon={Users} title="No students in this class yet" text="Add students from the Students page, then come back to mark attendance." actionLabel={canWrite ? "Add holiday instead" : undefined} onAction={openHol} /></div>
      : <div className="card" style={{ marginTop: 16, padding: 6 }}>
        {studs.map((s: any) => <div key={s.id} className="row-item">
          <span><Avatar name={s.full_name} size={38} /> <Link className="linkname" href={`/students/${s.id}`} style={{ marginLeft: 6 }}><b>{s.full_name}</b></Link> <span className="badge" title={s.gender || "not set"}>{genderBadge(s.gender || "")}</span></span>
          <span className="row">{STATUSES.map((st: string) => <button key={st} className={`attbtn ${marks[s.id] === st ? `sel-${st}` : ""}`} onClick={() => canWrite && setMarks({ ...marks, [s.id]: st })} aria-label={`${s.full_name}: ${st}`}>{st === "present" ? "P" : st === "absent" ? "A" : st === "late" ? "L" : "Lv"}</button>)}</span>
        </div>)}
      </div>}

    <div className="sec-head"><span className="sec-ico"><CalendarDays size={19} /></span><h2 style={{ margin: 0 }}>Monthly register — <span className="num">{date.slice(0, 7)}</span></h2><span className="sp" /><span className="badge num">{studs.length} students</span></div>
    <div className="card" style={{ overflowX: "auto", padding: 6 }}>
      <table className="responsive"><thead><tr><th>Student</th><th>Days marked</th><th>Present+Late</th><th>% (holidays excluded)</th></tr></thead><tbody>
        {studs.map((s: any) => { const rows = monthRows.filter((a: any) => a.student_id === s.id); const p = percent(rows, holSet); return <tr key={s.id}><td data-label="Student"><Link className="linkname" href={`/students/${s.id}`}>{s.full_name}</Link></td><td data-label="Days marked" className="num">{rows.length}</td><td data-label="Present + Late" className="num">{rows.filter((r: any) => r.status === "present" || r.status === "late").length}</td><td data-label="Attendance %"><span className={pctCls(p) + " num"}>{p}%</span></td></tr>; })}
      </tbody></table>
      {!studs.length ? <div className="empty" style={{ border: 0, padding: "18px 10px" }}><b>No students in this class</b></div> : null}
    </div>

    <div className="sec-head"><span className="sec-ico"><Umbrella size={19} /></span><h2 style={{ margin: 0 }}>Holidays</h2><span className="sp" /><span className="badge num">{d.holidays.length}</span>
      {canWrite ? <button className="btn small gold" onClick={openHol}><CalendarPlus size={15} /> Add holiday</button> : null}</div>
    {!d.holidays.length ? <EmptyState icon={Umbrella} title="No holidays yet" text="Gazetted holidays added here are excluded from attendance % automatically." actionLabel={canWrite ? "Add holiday" : undefined} onAction={openHol} />
      : <div className="card" style={{ padding: 6 }}>{d.holidays.map((h: any) => <div key={h.id} className="row-item"><span className="small"><span className="num">{String(h.date).slice(0, 10)}</span> — <b>{h.title}</b></span><span className={h.class_id ? "badge" : "badge gold"}>{h.class_id ? "one class" : "whole org"}</span></div>)}</div>}

    {canWrite ? <FAB onClick={openHol} label="Holiday" icon={CalendarPlus} /> : null}

    <Modal open={holOpen} onClose={() => setHolOpen(false)} title="Add holiday" sub="Excluded from attendance % automatically." icon={Umbrella} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setHolOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addHoliday} disabled={busy}><CalendarPlus size={17} />{busy ? "Saving…" : "Save holiday"}</button></>}>
      {herr ? <div className="msgbar err"><CircleAlert size={17} /><span>{herr}</span></div> : null}
      <form onSubmit={addHoliday}>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Date" required><input className="inp" type="date" required value={holiday.date} onChange={(e) => setHoliday({ ...holiday, date: e.target.value })} /></Field>
          <Field label="Title / reason" icon={Umbrella} required><input className="inp" required value={holiday.title} onChange={(e) => setHoliday({ ...holiday, title: e.target.value })} placeholder="Eid holiday" /></Field>
        </div>
        <Field label="Apply to" hint="Whole organisation, or just one class.">
          <select className="inp" value={holiday.class_id} onChange={(e) => setHoliday({ ...holiday, class_id: e.target.value })}><option value="">Whole organisation</option>{d.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)} only</option>)}</select>
        </Field>
        <Field label="Announce">
          <ChipSelect value={holiday.announce ? "yes" : "no"} onChange={(v) => setHoliday({ ...holiday, announce: v === "yes" })} options={[{ value: "yes", label: "Announce to everyone" }, { value: "no", label: "Just save it" }]} />
        </Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  </Shell></Gate>;
}
