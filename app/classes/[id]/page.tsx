"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll, fmtRs, className } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { canAddGender, classMode, modeLabel, genderBadge } from "@/lib/flex";
import { percent, holidayDates } from "@/lib/attendance";
import { downloadCSV } from "@/lib/csv";
import { Modal, Confirm, Field, ChipSelect, Tabs, PageHeader, AddBtn, FAB, EntityCard, EmptyState, SkeletonCards, SkeletonHero, IconAction, Avatar, BulkBar, InsightCard, useToast } from "@/components/ui";
import { School, Users, UserPlus, CalendarCheck2, ClipboardList, Clock3, UserCheck, PencilLine, ChevronRight, Phone, MessageCircle, Wallet, CircleAlert, GraduationCap, LayoutGrid, Check, Trash2, Download, Bell, SquarePlus, ListChecks } from "lucide-react";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAYS_FULL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const waDigits = (w: string) => { const d = (w || "").replace(/[^0-9]/g, ""); return d.startsWith("0") ? "92" + d.slice(1) : d; };
const TEST_TYPES = ["weekly", "monthly", "quiz", "assignment", "term", "final"];

export default function ClassDetail() {
  const { id } = useParams() as any;
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [tab, setTab] = useState("overview");
  const [editOpen, setEditOpen] = useState(false); const [addOpen, setAddOpen] = useState(false);
  const [testOpen, setTestOpen] = useState(false); const [slotOpen, setSlotOpen] = useState(false);
  const [bulkClassOpen, setBulkClassOpen] = useState(false); const [bulkAttOpen, setBulkAttOpen] = useState(false);
  const [delSlot, setDelSlot] = useState<any>(null);
  const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");
  const [edit, setEdit] = useState<any>(null);
  const [ns, setNs] = useState<any>({ full_name: "", parent_name: "", parent_whatsapp: "", monthly_fee: 3000, gender: "" });
  const [nt, setNt] = useState<any>({ title: "", test_type: "weekly", subject_id: "", test_date: "", max_marks: 100, pass_marks: 40 });
  const [nslot, setNslot] = useState<any>({ day_of_week: 1, period: 1, start_time: "08:00", end_time: "08:45", subject_id: "", teacher_id: "", room_id: "" });
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [bulkClass, setBulkClass] = useState("");
  const [bulkAtt, setBulkAtt] = useState<any>({ date: "", status: "present" });
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [marksToday, setMarksToday] = useState<Record<string, string>>({});

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then((x) => { setD(x); const c = x.classes.find((y: any) => y.id === id); if (c) setEdit({ name: c.name, section: c.section || "", gender_mode: classMode(c), campus: c.campus || "" }); });
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line
  useEffect(() => { try { const t = new URLSearchParams(location.search).get("tab"); if (t) setTab(t); } catch {} }, []);

  const monthKey = new Date().toISOString().slice(0, 7);
  const today = new Date().toISOString().slice(0, 10);

  const calc = useMemo(() => {
    if (!d) return null;
    const c = d.classes.find((x: any) => x.id === id); if (!c) return null;
    const studs = d.students.filter((s: any) => s.class_id === id);
    const slots = d.slots.filter((s: any) => s.class_id === id).sort((a: any, b: any) => a.day_of_week - b.day_of_week || a.period - b.period);
    const tests = d.tests.filter((t: any) => t.class_id === id).sort((a: any, b: any) => String(b.test_date) < String(a.test_date) ? -1 : 1);
    const teachIds = [...new Set(d.assignments.filter((a: any) => a.class_id === id).map((a: any) => a.teacher_id))];
    const paidMap = new Map<string, number>();
    d.fees.filter((f: any) => f.month_label === monthKey).forEach((f: any) => paidMap.set(f.student_id, (paidMap.get(f.student_id) || 0) + Number(f.amount || 0)));
    const dueOf = (s: any) => Number(s.monthly_fee || 0) * (1 - (s.discount_pct || 0) / 100);
    const feePaid = (s: any) => (paidMap.get(s.id) || 0) >= dueOf(s) - 0.5;
    const feesPaidCount = studs.filter(feePaid).length;
    const expected = studs.reduce((a: number, s: any) => a + dueOf(s), 0);
    const collected = studs.reduce((a: number, s: any) => a + (paidMap.get(s.id) || 0), 0);
    const pendingAmt = studs.reduce((a: number, s: any) => a + Math.max(0, dueOf(s) - (paidMap.get(s.id) || 0)), 0);
    const defaulters = studs.filter((s: any) => !feePaid(s));
    const attT = d.attendance.filter((a: any) => a.class_id === id && String(a.date).slice(0, 10) === today);
    const present = attT.filter((a: any) => a.status === "present" || a.status === "late").length;
    const hol = holidayDates(d.holidays, id);
    const monthAvg = studs.length ? Math.round(studs.reduce((a: number, s: any) => a + percent(d.attendance.filter((x: any) => x.student_id === s.id), hol), 0) / studs.length) : 0;
    return { c, studs, slots, tests, teachIds, feePaid, feesPaidCount, expected, collected, pendingAmt, defaulters, attT, present, monthAvg, dueOf };
  }, [d, id, monthKey, today]);

  useEffect(() => { if (calc) { const m: Record<string, string> = {}; calc.attT.forEach((a: any) => { m[a.student_id] = a.status; }); setMarksToday(m); } }, [calc?.attT]); // eslint-disable-line

  if (!d || !calc) return <Gate><Shell title="Class"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const { c, studs, slots, tests, teachIds, feePaid, feesPaidCount, expected, collected, pendingAmt, defaulters, attT, present, monthAvg, dueOf } = calc;
  const mode = classMode(c);
  const todayMarks = d.attendance.filter((a: any) => a.class_id === id && String(a.date).slice(0, 10) === attDate);
  const picked = studs.filter((s: any) => sel.has(s.id));

  const toggleSel = (sid: string) => setSel((prev) => { const n = new Set(prev); if (n.has(sid)) n.delete(sid); else n.add(sid); return n; });

  async function saveEdit(e: any) {
    e.preventDefault(); setFerr(""); setBusy(true);
    const { error } = await supabase.from("classes").update({ name: edit.name, section: edit.section, gender_mode: edit.gender_mode, campus: edit.campus }).eq("id", id);
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not save class", error.message); return; }
    await audit(profile, scopeOrg(), "class_edited", "class", edit.name);
    toast.success("Class saved", edit.name); setEditOpen(false); load();
  }
  async function addStudent(e: any) {
    e.preventDefault(); setFerr("");
    const chk = canAddGender(ns.gender, c); if (!chk.ok) { setFerr(chk.msg); toast.error("Gender doesn't fit this class", chk.msg); return; }
    if (!ns.full_name.trim()) { setFerr("Full name is required."); return; }
    setBusy(true);
    const { data, error } = await supabase.from("students").insert({ full_name: ns.full_name.trim(), parent_name: ns.parent_name, parent_whatsapp: ns.parent_whatsapp, monthly_fee: Number(ns.monthly_fee) || 0, gender: ns.gender || "", campus: c.campus || "", class_id: id, organization_id: scopeOrg(), owner_id: ownerId(), is_sample: true }).select().single();
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not add student", error.message); return; }
    await supabase.from("class_history").insert({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: data.id, class_name: c.name, from_date: today });
    await audit(profile, scopeOrg(), "student_added", "student", data.full_name);
    toast.success("Student added to " + c.name, data.full_name);
    setNs({ full_name: "", parent_name: "", parent_whatsapp: "", monthly_fee: 3000, gender: "" });
    setAddOpen(false); load();
  }
  async function quickMark(s: any, status: string) {
    setMarksToday((m) => ({ ...m, [s.id]: status }));
    const { error } = await supabase.from("attendance").upsert([{ organization_id: scopeOrg(), owner_id: ownerId(), student_id: s.id, class_id: id, date: attDate, status, marked_by: profile?.id }], { onConflict: "student_id,date" });
    if (error) { toast.error("Could not save mark", error.message); setMarksToday((m) => { const n = { ...m }; delete n[s.id]; return n; }); return; }
    load();
  }
  async function addTest(e: any) {
    e.preventDefault(); setFerr("");
    if (!nt.title.trim()) { setFerr("Test title is required."); return; }
    setBusy(true);
    const { error } = await supabase.from("tests").insert({ title: nt.title.trim(), test_type: nt.test_type, subject_id: nt.subject_id || null, class_id: id, test_date: nt.test_date || today, max_marks: Number(nt.max_marks), pass_marks: Number(nt.pass_marks), organization_id: scopeOrg(), owner_id: ownerId(), status: "scheduled" });
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not create test", error.message); return; }
    await audit(profile, scopeOrg(), "test_created", "test", nt.title);
    toast.success("Test scheduled", nt.title); setTestOpen(false); setNt({ title: "", test_type: "weekly", subject_id: "", test_date: "", max_marks: 100, pass_marks: 40 }); load();
  }
  async function addSlot(e: any) {
    e.preventDefault(); setFerr(""); setBusy(true);
    const { error } = await supabase.from("timetable_slots").insert({ organization_id: scopeOrg(), owner_id: ownerId(), class_id: id, subject_id: nslot.subject_id || null, teacher_id: nslot.teacher_id || null, room_id: nslot.room_id || null, day_of_week: Number(nslot.day_of_week), period: Number(nslot.period), start_time: nslot.start_time, end_time: nslot.end_time });
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not add slot", error.message); return; }
    await audit(profile, scopeOrg(), "timetable_slot_added", "class", `${c.name} ${DAYS_FULL[Number(nslot.day_of_week) - 1]} P${nslot.period}`);
    toast.success("Slot added", `${DAYS_FULL[Number(nslot.day_of_week) - 1]} · Period ${nslot.period}`); setSlotOpen(false); load();
  }
  async function deleteSlot() {
    if (!delSlot) return; setBusy(true);
    const { error } = await supabase.from("timetable_slots").delete().eq("id", delSlot.id);
    setBusy(false);
    if (error) { toast.error("Could not delete slot", error.message); return; }
    await audit(profile, scopeOrg(), "timetable_slot_deleted", "class", c.name);
    toast.success("Slot removed"); setDelSlot(null); load();
  }
  async function bulkMove(e: any) {
    e.preventDefault(); setFerr("");
    const dest = d.classes.find((x: any) => x.id === bulkClass);
    if (!dest) { setFerr("Choose the destination class."); return; }
    const blocked = picked.filter((s: any) => !canAddGender(s.gender || "", dest).ok);
    if (blocked.length) { setFerr(`${blocked.length} student(s) don't fit ${dest.name} (${modeLabel(classMode(dest))}). Remove them from the selection first.`); return; }
    setBusy(true);
    for (const s of picked) {
      await supabase.from("class_history").update({ to_date: today }).eq("student_id", s.id).is("to_date", null);
      await supabase.from("students").update({ class_id: dest.id }).eq("id", s.id);
      await supabase.from("class_history").insert({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: s.id, class_name: dest.name, from_date: today, note: `Transferred from ${c.name} (bulk)` });
    }
    setBusy(false);
    await audit(profile, scopeOrg(), "students_transferred_bulk", "class", `${picked.length} → ${dest.name}`);
    toast.success(`${picked.length} student(s) moved`, `Now in ${dest.name} · history saved`);
    setBulkClassOpen(false); setSel(new Set()); load();
  }
  async function bulkMark(e: any) {
    e.preventDefault(); setFerr("");
    if (!bulkAtt.date) { setFerr("Choose a date."); return; }
    setBusy(true);
    const rows = picked.map((s: any) => ({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: s.id, class_id: id, date: bulkAtt.date, status: bulkAtt.status, marked_by: profile?.id }));
    const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "student_id,date" });
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not mark attendance", error.message); return; }
    await audit(profile, scopeOrg(), "attendance_marked_bulk", "class", `${picked.length} on ${bulkAtt.date}`);
    toast.success("Attendance saved", `${picked.length} student(s) · ${bulkAtt.date} · ${bulkAtt.status}`);
    setBulkAttOpen(false); setSel(new Set()); load();
  }
  function bulkCSV() {
    downloadCSV(`${c.name.replace(/[^\w]+/g, "-")}-students.csv`, picked.map((s: any) => ({ name: s.full_name, roll: s.roll_no || "", gender: s.gender || "", parent: s.parent_name || "", whatsapp: s.parent_whatsapp || "", monthly_fee: s.monthly_fee, fee_status: feePaid(s) ? "paid" : "pending" })));
    toast.success("CSV exported", `${picked.length} student(s)`);
  }
  function bulkRemind() {
    const dues = picked.filter((s: any) => !feePaid(s) && s.parent_whatsapp);
    if (!dues.length) { toast.info("No reminders to send", "Selected students are fee-clear or have no WhatsApp number."); return; }
    const s0 = dues[0];
    window.open(`https://wa.me/${waDigits(s0.parent_whatsapp)}?text=${encodeURIComponent(`Assalam-o-Alaikum ${s0.parent_name || "Parent"}, fee of Rs ${Math.max(0, dueOf(s0) - 0).toLocaleString()} for ${monthKey} is pending for ${s0.full_name} (${c.name}). Please clear it. — ${orgName()}`)}`, "_blank");
    toast.info("Opening WhatsApp…", `${dues.length} parent(s) selected — after sending, repeat from the Fees tab for the rest.`);
  }
  const orgName = () => d.org?.name || "ClassDesk";

  const tabs = [
    { key: "overview", label: "Overview", icon: School },
    { key: "students", label: "Students", icon: Users, count: studs.length },
    { key: "attendance", label: "Attendance", icon: CalendarCheck2 },
    { key: "tests", label: "Tests", icon: ClipboardList, count: tests.length },
    { key: "timetable", label: "Timetable", icon: Clock3, count: slots.length },
    { key: "fees", label: "Fees", icon: Wallet, count: defaulters.length },
  ];

  return <Gate><Shell title={c.name} sub={`${c.section || ""} ${c.batch ? `· ${c.batch}${c.start_date ? ` (starts ${String(c.start_date).slice(0, 10)})` : ""}` : ""} · ${c.campus ? `${c.campus} campus` : "single / merged campus"} · ${modeLabel(mode)}`}>
    <PageHeader icon={School} title={`${c.name} ${c.section || ""}`.trim()}
      sub={`${modeLabel(mode)} · ${c.campus ? `${c.campus} campus` : "single / merged campus"}${c.room ? ` · ${c.room}` : ""}${c.batch ? ` · ${c.batch}` : ""}`}
      stats={[
        { icon: Users, label: "Students", value: studs.length, sub: "in this class" },
        { icon: CalendarCheck2, label: "Present today", value: attT.length ? `${present}/${attT.length}` : "—", sub: `${today} · month avg ${monthAvg}%` },
        { icon: Wallet, label: "Fees paid", value: `${feesPaidCount}/${studs.length}`, sub: `${monthKey} · ${fmtRs(pendingAmt)} pending` },
        { icon: GraduationCap, label: "Teachers", value: teachIds.length, sub: "assigned" },
      ]}
      actions={<>
        <Link className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.4)" }} href={`/attendance?class=${id}`}><CalendarCheck2 size={16} /> Attendance</Link>
        {canWrite ? <button className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.4)" }} onClick={() => { setFerr(""); setEditOpen(true); }}><PencilLine size={16} /> Edit class</button> : null}
        {canWrite ? <AddBtn onClick={() => { setFerr(""); setAddOpen(true); }}>Add student</AddBtn> : null}
      </>} />

    <Tabs tabs={tabs} value={tab} onChange={setTab} />

    {tab === "overview" ? <div>
      <div className="grid g3" style={{ marginBottom: 16 }}>
        <InsightCard icon={Wallet} tone="amber" title="Fees pending" badge={`${defaulters.length} students`} badgeTone="warn" index={0}
          footer={<button className="btn small gold" onClick={() => setTab("fees")}>See defaulters <ChevronRight size={14} /></button>}>
          <div style={{ fontSize: 22, fontWeight: 800 }} className="num">{fmtRs(pendingAmt)}</div><p className="small muted" style={{ margin: 0 }}>still to collect in {monthKey}</p>
        </InsightCard>
        <InsightCard icon={ClipboardList} tone="teal" title="Upcoming tests" badge={`${tests.filter((t: any) => t.status === "scheduled").length}`} index={1}
          footer={<button className="btn small ghost" onClick={() => setTab("tests")}>Open tests <ChevronRight size={14} /></button>}>
          {tests.filter((t: any) => t.status === "scheduled").slice(0, 2).map((t: any) => <div key={t.id} className="small"><b>{t.title}</b> <span className="muted num">· {String(t.test_date || "").slice(0, 10)}</span></div>)}
          {!tests.some((t: any) => t.status === "scheduled") ? <p className="small muted" style={{ margin: 0 }}>Nothing scheduled.</p> : null}
        </InsightCard>
        <InsightCard icon={CalendarCheck2} tone="green" title="Attendance today" badge={attT.length ? `${present}/${attT.length}` : "not marked"} badgeTone={attT.length ? "ok" : "warn"} index={2}
          footer={<button className="btn small ghost" onClick={() => setTab("attendance")}>Quick-mark today <ChevronRight size={14} /></button>}>
          <p className="small muted" style={{ margin: 0 }}>Month average <b className="num">{monthAvg}%</b> for this class (holidays excluded).</p>
        </InsightCard>
      </div>
      <div className="grid g2" style={{ alignItems: "start" }}>
        <div className="card lift"><div className="card-title"><UserCheck size={19} /> Teachers ({teachIds.length})</div>
          {teachIds.length ? teachIds.map((tid: any) => { const t = d.profiles.find((x: any) => x.id === tid); return t ? <Link key={tid} href={`/teachers/${tid}`} className="row-item" style={{ color: "var(--ink)" }}><span className="row" style={{ gap: 10 }}><Avatar name={t.full_name} size={36} /><span><b>{t.full_name}</b> <span className="muted small">· {[...new Set(d.assignments.filter((a: any) => a.class_id === id && a.teacher_id === tid).map((a: any) => d.subjects.find((x: any) => x.id === a.subject_id)?.name).filter(Boolean))].join(", ") || "in-charge"}</span></span></span><ChevronRight size={17} className="muted" /></Link> : null; }) : <p className="muted small">No teacher assigned yet.</p>}
        </div>
        <div className="card lift"><div className="card-title"><Clock3 size={19} /> Timetable this week</div>
          {slots.length ? slots.slice(0, 8).map((s: any) => <div key={s.id} className="row-item small"><span><span className="badge">{DAYS[(s.day_of_week || 1) - 1]} · P{s.period}</span> <b>{d.subjects.find((x: any) => x.id === s.subject_id)?.name || "—"}</b></span><span className="muted">{d.profiles.find((x: any) => x.id === s.teacher_id)?.full_name || ""} {s.start_time}-{s.end_time}</span></div>) : <p className="muted small">No timetable yet.</p>}
          <p className="small" style={{ marginTop: 8 }}><button className="linkbtn" onClick={() => setTab("timetable")}>Open timetable tab <ChevronRight size={14} /></button> <Link href="/timetable">Full timetable →</Link></p>
        </div>
      </div>
    </div> : null}

    {tab === "students" ? <div>
      <div className="row" style={{ marginBottom: 10, flexWrap: "wrap" }}>
        <span className="small muted">{studs.length} student(s){picked.length ? ` · ${picked.length} selected — use the bar below` : canWrite ? " · tap the circle on a card to select for bulk actions" : ""}</span>
        <span className="sp" />
        {canWrite && studs.length ? <button className="btn small ghost" onClick={() => setSel(new Set(studs.map((s: any) => s.id)))}>Select all</button> : null}
        {canWrite ? <AddBtn onClick={() => { setFerr(""); setAddOpen(true); }}>Add student</AddBtn> : null}
      </div>
      {!studs.length ? <EmptyState icon={UserPlus} title="No students in this class yet" text={`Add the first student to ${c.name} — they'll appear in attendance, fees and tests instantly.`} actionLabel={canWrite ? "Add student" : undefined} onAction={() => setAddOpen(true)} />
        : <div className="grid g3">
          {studs.map((s: any, i: number) => { const paid = feePaid(s); const on = sel.has(s.id); return (
            <div key={s.id} style={{ position: "relative" }}>
              <EntityCard href={`/students/${s.id}`} name={s.full_name} index={i}
                title={<>{s.full_name} {s.is_sample ? <span className="badge gold">SAMPLE</span> : null}</>}
                meta={<>{genderBadge(s.gender || "")} {s.gender || "gender not set"}{s.parent_whatsapp ? ` · ${s.parent_whatsapp}` : ""}</>}
                badges={<><span className={`badge ${paid ? "ok" : "warn"}`}>{paid ? "fee paid" : "fee pending"}</span>{!s.is_active ? <span className="badge bad">inactive</span> : null}</>}
                stats={[{ label: "Monthly fee", value: fmtRs(s.monthly_fee) }]}
                actions={<>
                  {s.parent_whatsapp ? <IconAction external href={`https://wa.me/${waDigits(s.parent_whatsapp)}`} label="WhatsApp parent" icon={MessageCircle} /> : null}
                  {s.parent_whatsapp ? <IconAction href={`tel:${s.parent_whatsapp}`} label="Call parent" icon={Phone} /> : null}
                </>} />
              {canWrite ? <button aria-label={on ? "Deselect" : "Select"} onClick={() => toggleSel(s.id)}
                style={{ position: "absolute", top: 10, right: 10, width: 30, height: 30, borderRadius: "50%", border: on ? "2px solid var(--gold)" : "2px solid #c9d8d0", background: on ? "var(--gold)" : "#fff", color: on ? "#12211d" : "#8aa79a", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", zIndex: 2 }}>
                {on ? <Check size={16} strokeWidth={3} /> : null}</button> : null}
              {on ? <div className="sel-ring" style={{ position: "absolute", inset: 0, borderRadius: 16, pointerEvents: "none" }} /> : null}
            </div>); })}
        </div>}
      <BulkBar count={picked.length} noun="student(s) selected" onClear={() => setSel(new Set())}>
        <button className="btn small gold" onClick={bulkRemind}><Bell size={14} /> Remind fees</button>
        <button className="btn small ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.4)" }} onClick={bulkCSV}><Download size={14} /> CSV</button>
        <button className="btn small ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.4)" }} onClick={() => { setFerr(""); setBulkAttOpen(true); }}><CalendarCheck2 size={14} /> Mark attendance</button>
        <button className="btn small ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.4)" }} onClick={() => { setFerr(""); setBulkClassOpen(true); }}><Users size={14} /> Move class</button>
      </BulkBar>
    </div> : null}

    {tab === "attendance" ? <div>
      <div className="card lift">
        <div className="between" style={{ flexWrap: "wrap", gap: 10 }}><span className="card-title" style={{ margin: 0 }}><CalendarCheck2 size={19} /> Quick-mark roster</span>
          <span className="row" style={{ gap: 8, alignItems: "center" }}><label className="small muted" style={{ margin: 0 }}>Date</label><input className="inp" type="date" style={{ width: 160 }} value={attDate} onChange={(e) => setAttDate(e.target.value)} /></span></div>
        <p className="small muted" style={{ margin: "6px 0 0" }}>{todayMarks.length}/{studs.length} marked on {attDate}{attDate === today ? ` · present+late ${todayMarks.filter((a: any) => a.status === "present" || a.status === "late").length}` : ""}. Tap a letter — it saves instantly. Month average for the class: <b className="num">{monthAvg}%</b>.</p>
        <div style={{ marginTop: 10 }}>
          {studs.map((s: any, i: number) => { const cur = attDate === today ? marksToday[s.id] : todayMarks.find((a: any) => a.student_id === s.id)?.status; const mpct = percent(d.attendance.filter((x: any) => x.student_id === s.id), holidayDates(d.holidays, id)); return (
            <div key={s.id} className="row-item ui-in" style={{ animationDelay: `${Math.min(i * 30, 300)}ms` }}>
              <Link href={`/students/${s.id}`} className="row" style={{ gap: 10, flex: 1, minWidth: 0, color: "var(--ink)" }}>
                <Avatar name={s.full_name} size={36} />
                <span style={{ minWidth: 0, flex: 1 }}><b style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.full_name}</b><span className="small muted">Roll {s.roll_no || "—"} · month <b className="num" style={{ color: mpct >= 75 ? "var(--teal-700)" : "#b45309" }}>{mpct}%</b></span></span>
              </Link>
              {canWrite ? <span className="row" style={{ gap: 5, flex: "none" }}>
                {[["present", "P"], ["absent", "A"], ["late", "L"], ["leave", "Lv"]].map(([v, l]) => (
                  <button key={v} aria-label={`${l} — ${s.full_name}`} onClick={() => quickMark(s, v)}
                    style={{ width: 36, height: 36, borderRadius: 10, border: "1.5px solid var(--line)", fontWeight: 800, fontSize: 12.5, cursor: "pointer", background: cur === v ? (v === "absent" ? "#b42318" : v === "late" ? "#b45309" : "var(--teal-700)") : "#fff", color: cur === v ? "#fff" : "var(--ink)" }}>{l}</button>))}
              </span> : <span className={`badge ${cur === "absent" ? "bad" : cur ? "ok" : ""}`}>{cur || "not marked"}</span>}
            </div>); })}
          {!studs.length ? <p className="muted small">No students in this class yet.</p> : null}
        </div>
        <div style={{ marginTop: 12 }}><Link className="btn small ghost" href={`/attendance?class=${id}`}>Open full attendance <ChevronRight size={14} /></Link></div>
      </div>
    </div> : null}

    {tab === "tests" ? <div>
      <div className="row" style={{ marginBottom: 10 }}><span className="small muted">{tests.length} test(s) in {c.name}</span><span className="sp" />
        {canWrite ? <AddBtn onClick={() => { setFerr(""); setTestOpen(true); }}>New test</AddBtn> : null}</div>
      {tests.length ? <div className="card" style={{ padding: 6 }}>{tests.map((t: any, i: number) => { const ms = d.marks.filter((m: any) => m.test_id === t.id); return (
        <div key={t.id} className="row-item ui-in" style={{ animationDelay: `${Math.min(i * 35, 350)}ms` }}>
          <span style={{ flex: 1, minWidth: 0 }}><b>{t.title}</b> <span className="badge gold">{t.test_type}</span> <span className={`badge ${t.status === "done" ? "ok" : "warn"}`}>{t.status}</span>
            <div className="small muted num" style={{ marginTop: 3 }}>{String(t.test_date || "").slice(0, 10)} · {d.subjects.find((x: any) => x.id === t.subject_id)?.name || "—"} · max {t.max_marks} · pass {t.pass_marks} · {ms.length} marks entered</div></span>
          <Link className="btn small ghost" href="/tests">Enter marks <ChevronRight size={14} /></Link>
        </div>); })}</div>
        : <EmptyState icon={ClipboardList} title="No tests yet" text="Schedule the first test for this class — marks open right after." actionLabel={canWrite ? "New test" : undefined} onAction={() => setTestOpen(true)} />}
    </div> : null}

    {tab === "timetable" ? <div>
      <div className="row" style={{ marginBottom: 10 }}><span className="small muted">{slots.length} slot(s) this week</span><span className="sp" />
        {canWrite ? <AddBtn onClick={() => { setFerr(""); setSlotOpen(true); }}>Add slot</AddBtn> : null}</div>
      {slots.length ? <div className="grid g3">{DAYS.map((day, di) => { const ds = slots.filter((s: any) => s.day_of_week === di + 1); return (
        <div key={day} className="card lift" style={{ padding: 12 }}>
          <div className="between"><b>{DAYS_FULL[di]}</b><span className="badge num">{ds.length}</span></div>
          {ds.length ? ds.map((s: any) => (
            <div key={s.id} className="row-item small" style={{ padding: "8px 2px" }}>
              <span style={{ flex: 1, minWidth: 0 }}><span className="badge">P{s.period}</span> <b>{d.subjects.find((x: any) => x.id === s.subject_id)?.name || "—"}</b>
                <div className="muted num">{s.start_time}-{s.end_time}{d.profiles.find((x: any) => x.id === s.teacher_id) ? ` · ${d.profiles.find((x: any) => x.id === s.teacher_id)?.full_name}` : ""}{d.rooms.find((x: any) => x.id === s.room_id) ? ` · ${d.rooms.find((x: any) => x.id === s.room_id)?.name}` : ""}</div></span>
              {canWrite ? <IconAction label="Delete slot" icon={Trash2} onClick={() => setDelSlot(s)} /> : null}
            </div>)) : <p className="small muted" style={{ margin: "8px 0 0" }}>No lectures.</p>}
        </div>); })}</div>
        : <EmptyState icon={Clock3} title="No timetable yet" text="Add lectures day by day — they appear in dashboards and the timetable page instantly." actionLabel={canWrite ? "Add slot" : undefined} onAction={() => setSlotOpen(true)} />}
      <p className="small" style={{ marginTop: 12 }}><Link href="/timetable">Open full timetable <ChevronRight size={14} /></Link></p>
    </div> : null}

    {tab === "fees" ? <div>
      <div className="grid g3" style={{ marginBottom: 16 }}>
        <div className="card lift"><div className="small muted">Expected ({monthKey})</div><div style={{ fontSize: 24, fontWeight: 800 }} className="num">{fmtRs(expected)}</div></div>
        <div className="card lift"><div className="small muted">Collected</div><div style={{ fontSize: 24, fontWeight: 800, color: "var(--teal-700)" }} className="num">{fmtRs(collected)}</div></div>
        <div className="card lift"><div className="small muted">Pending — {defaulters.length} student(s)</div><div style={{ fontSize: 24, fontWeight: 800, color: "#b45309" }} className="num">{fmtRs(pendingAmt)}</div></div>
      </div>
      <div className="card lift" style={{ padding: 6 }}><div className="card-title" style={{ padding: "10px 12px 2px" }}><Wallet size={19} /> Defaulters this month ({defaulters.length})</div>
        {defaulters.length ? defaulters.map((s: any, i: number) => (
          <div key={s.id} className="row-item ui-in" style={{ animationDelay: `${Math.min(i * 35, 350)}ms` }}>
            <Link href={`/students/${s.id}?tab=fees`} className="row" style={{ gap: 10, flex: 1, minWidth: 0, color: "var(--ink)" }}>
              <Avatar name={s.full_name} size={38} />
              <span style={{ minWidth: 0 }}><b style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.full_name}</b><span className="small muted num">Roll {s.roll_no || "—"} · due {fmtRs(Math.max(0, dueOf(s) - (d.fees.filter((f: any) => f.student_id === s.id && f.month_label === monthKey).reduce((a: number, f: any) => a + Number(f.amount), 0))))} of {fmtRs(dueOf(s))}</span></span>
            </Link>
            <span className="row" style={{ gap: 6, flex: "none" }}>
              {s.parent_whatsapp ? <IconAction external href={`https://wa.me/${waDigits(s.parent_whatsapp)}?text=${encodeURIComponent(`Assalam-o-Alaikum ${s.parent_name || "Parent"}, fee for ${monthKey} is pending for ${s.full_name} (${c.name}). Please clear it soon. — ${orgName()}`)}`} label="Remind on WhatsApp" icon={MessageCircle} /> : null}
              <Link className="btn small gold" href={`/students/${s.id}?tab=fees`}>Take fee</Link>
            </span>
          </div>)) : <EmptyState icon={Wallet} title="Everyone's clear" text={`All ${studs.length} students have paid for ${monthKey}.`} />}
      </div>
    </div> : null}

    {canWrite ? <FAB onClick={() => { setFerr(""); setAddOpen(true); }} label="Add student" icon={UserPlus} /> : null}

    {/* Add student */}
    <Modal open={addOpen} onClose={() => setAddOpen(false)} title={`Add student to ${c.name}`} sub={`${modeLabel(mode)} · ${c.campus ? `${c.campus} campus` : "merged campus"} — class is fixed.`} icon={UserPlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setAddOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addStudent} disabled={busy}><UserPlus size={17} />{busy ? "Adding…" : "Add student"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={addStudent}>
        <Field label="Full name" icon={Users} required><input className="inp" required autoFocus value={ns.full_name} onChange={(e) => setNs({ ...ns, full_name: e.target.value })} placeholder="e.g. Ali Raza" /></Field>
        <Field label="Gender" hint={mode === "mixed" ? "Mixed class — any gender fits." : mode === "boys" ? "Boys class — male fits (female blocked)." : "Girls class — female fits (male blocked)."}>
          <ChipSelect value={ns.gender} onChange={(v) => setNs({ ...ns, gender: v })} options={[{ value: "", label: "Not set" }, { value: "male", label: "♂ Male" }, { value: "female", label: "♀ Female" }]} />
        </Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Parent name" icon={Users}><input className="inp" value={ns.parent_name} onChange={(e) => setNs({ ...ns, parent_name: e.target.value })} placeholder="Parent / guardian" /></Field>
          <Field label="Parent WhatsApp" icon={Phone}><input className="inp" value={ns.parent_whatsapp} onChange={(e) => setNs({ ...ns, parent_whatsapp: e.target.value })} placeholder="0300 1234567" /></Field>
        </div>
        <Field label="Monthly fee (Rs)" icon={Wallet}><input className="inp" type="number" min="0" value={ns.monthly_fee} onChange={(e) => setNs({ ...ns, monthly_fee: e.target.value })} /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    {/* Edit class */}
    <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit class" sub="Changes apply to this class everywhere." icon={PencilLine} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setEditOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={saveEdit} disabled={busy}>{busy ? "Saving…" : "Save class"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      {edit ? <form onSubmit={saveEdit}>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Name" icon={School} required><input className="inp" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
          <Field label="Section"><input className="inp" value={edit.section} onChange={(e) => setEdit({ ...edit, section: e.target.value })} /></Field>
        </div>
        <Field label="Class type" hint="Roster filter only — never locks data.">
          <ChipSelect value={edit.gender_mode} onChange={(v) => setEdit({ ...edit, gender_mode: v })} options={[{ value: "mixed", label: "Mixed" }, { value: "boys", label: "♂ Boys class" }, { value: "girls", label: "♀ Girls class" }]} />
        </Field>
        <Field label="Campus (optional)" hint="Leave unset for a single/merged campus.">
          <ChipSelect value={edit.campus} onChange={(v) => setEdit({ ...edit, campus: v })} options={[{ value: "", label: "Merged" }, { value: "boys", label: "Boys campus" }, { value: "girls", label: "Girls campus" }]} />
        </Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form> : null}
    </Modal>

    {/* New test */}
    <Modal open={testOpen} onClose={() => setTestOpen(false)} title="New test" sub={`${c.name} · scheduled instantly, enter marks whenever.`} icon={SquarePlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setTestOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addTest} disabled={busy}><SquarePlus size={17} />{busy ? "Saving…" : "Schedule test"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={addTest}>
        <Field label="Title" icon={ClipboardList} required><input className="inp" required autoFocus value={nt.title} onChange={(e) => setNt({ ...nt, title: e.target.value })} placeholder="e.g. Weekly Test 2 — Maths" /></Field>
        <Field label="Type"><ChipSelect value={nt.test_type} onChange={(v) => setNt({ ...nt, test_type: v })} options={TEST_TYPES.map((t) => ({ value: t, label: t }))} /></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Subject"><select className="inp" value={nt.subject_id} onChange={(e) => setNt({ ...nt, subject_id: e.target.value })}><option value="">Any</option>{d.subjects.map((x: any) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
          <Field label="Date"><input className="inp" type="date" value={nt.test_date} onChange={(e) => setNt({ ...nt, test_date: e.target.value })} /></Field>
        </div>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Max marks"><input className="inp" type="number" min="1" value={nt.max_marks} onChange={(e) => setNt({ ...nt, max_marks: e.target.value })} /></Field>
          <Field label="Pass marks"><input className="inp" type="number" min="0" value={nt.pass_marks} onChange={(e) => setNt({ ...nt, pass_marks: e.target.value })} /></Field>
        </div>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    {/* Add slot */}
    <Modal open={slotOpen} onClose={() => setSlotOpen(false)} title="Add timetable slot" sub={c.name} icon={Clock3} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setSlotOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addSlot} disabled={busy}><Clock3 size={17} />{busy ? "Saving…" : "Add slot"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={addSlot}>
        <Field label="Day" icon={Clock3}><ChipSelect value={String(nslot.day_of_week)} onChange={(v) => setNslot({ ...nslot, day_of_week: Number(v) })} options={DAYS.map((dn, i) => ({ value: String(i + 1), label: dn }))} /></Field>
        <div className="grid g3" style={{ gap: 12 }}>
          <Field label="Period"><input className="inp" type="number" min="1" max="12" value={nslot.period} onChange={(e) => setNslot({ ...nslot, period: e.target.value })} /></Field>
          <Field label="Start"><input className="inp" type="time" value={nslot.start_time} onChange={(e) => setNslot({ ...nslot, start_time: e.target.value })} /></Field>
          <Field label="End"><input className="inp" type="time" value={nslot.end_time} onChange={(e) => setNslot({ ...nslot, end_time: e.target.value })} /></Field>
        </div>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Subject"><select className="inp" value={nslot.subject_id} onChange={(e) => setNslot({ ...nslot, subject_id: e.target.value })}><option value="">Not set</option>{d.subjects.map((x: any) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
          <Field label="Room"><select className="inp" value={nslot.room_id} onChange={(e) => setNslot({ ...nslot, room_id: e.target.value })}><option value="">Not set</option>{d.rooms.map((x: any) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        </div>
        <Field label="Teacher"><select className="inp" value={nslot.teacher_id} onChange={(e) => setNslot({ ...nslot, teacher_id: e.target.value })}><option value="">Not set</option>{d.profiles.filter((x: any) => x.role === "teacher").map((x: any) => <option key={x.id} value={x.id}>{x.full_name}</option>)}</select></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    {/* Bulk: move class */}
    <Modal open={bulkClassOpen} onClose={() => setBulkClassOpen(false)} title={`Move ${picked.length} student(s)`} sub={`From ${c.name} — history saved per student.`} icon={Users} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setBulkClassOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={bulkMove} disabled={busy}>{busy ? "Moving…" : "Move selected"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={bulkMove}>
        <Field label="Destination class" icon={School} required hint="Students whose gender doesn't fit the destination are flagged before anything moves.">
          <select className="inp" required value={bulkClass} onChange={(e) => setBulkClass(e.target.value)}><option value="">Choose class…</option>{d.classes.filter((x: any) => x.id !== id).map((x: any) => <option key={x.id} value={x.id}>{x.name} {x.section} — {modeLabel(classMode(x))}{x.campus ? ` · ${x.campus}` : ""}</option>)}</select>
        </Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    {/* Bulk: mark attendance */}
    <Modal open={bulkAttOpen} onClose={() => setBulkAttOpen(false)} title={`Mark attendance — ${picked.length} selected`} sub={c.name} icon={CalendarCheck2} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setBulkAttOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={bulkMark} disabled={busy}>{busy ? "Saving…" : "Save marks"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={bulkMark}>
        <Field label="Date" icon={CalendarCheck2} required><input className="inp" type="date" required value={bulkAtt.date} onChange={(e) => setBulkAtt({ ...bulkAtt, date: e.target.value })} /></Field>
        <Field label="Status"><ChipSelect value={bulkAtt.status} onChange={(v) => setBulkAtt({ ...bulkAtt, status: v })} options={[{ value: "present", label: "Present" }, { value: "absent", label: "Absent" }, { value: "late", label: "Late" }, { value: "leave", label: "Leave" }]} /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Confirm open={!!delSlot} onClose={() => setDelSlot(null)} title="Delete this slot?" confirmLabel="Yes, delete slot"
      body={delSlot ? `${DAYS_FULL[(delSlot.day_of_week || 1) - 1]} · Period ${delSlot.period} · ${d.subjects.find((x: any) => x.id === delSlot.subject_id)?.name || "—"} (${delSlot.start_time}-${delSlot.end_time}). Removed from the timetable everywhere.` : ""}
      busy={busy} onConfirm={deleteSlot} />
  </Shell></Gate>;
}
