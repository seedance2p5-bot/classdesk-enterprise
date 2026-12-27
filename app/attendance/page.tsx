"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { percent, holidayDates } from "@/lib/attendance";
import { downloadCSV } from "@/lib/csv";
import { classMode, modeLabel, studentFitsClass, genderBadge, classSuffix } from "@/lib/flex";
import { Modal, Field, ChipSelect, PageHeader, AddBtn, FAB, EmptyState, SkeletonCards, SkeletonHero, Avatar, IconAction, useToast } from "@/components/ui";
import { CalendarCheck2, CalendarDays, CircleCheck, Users, Save, FileSpreadsheet, Umbrella, CalendarPlus, CircleAlert, Search, MessageCircle, Sparkles, Eye, Lock, SendHorizonal, Inbox, ShieldCheck, X } from "lucide-react";

const REASONS = [
  { v: "sick", label: "Sick" }, { v: "family", label: "Family" }, { v: "transport", label: "Transport" },
  { v: "unexcused", label: "Unexcused" }, { v: "other", label: "Other" },
];
type Mark = { status: string; reason?: string; note?: string };

export default function Attendance() {
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [cls, setCls] = useState(""); const [date, setDate] = useState("");
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [q, setQ] = useState("");
  const [reasonFor, setReasonFor] = useState<any>(null);
  const [reasonSel, setReasonSel] = useState("sick"); const [reasonNote, setReasonNote] = useState("");
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [holiday, setHoliday] = useState<any>({ date: "", title: "", class_id: "", announce: true });
  const [holOpen, setHolOpen] = useState(false); const [busy, setBusy] = useState(false); const [herr, setHerr] = useState("");
  const [reqOpen, setReqOpen] = useState(false); const [reqMsg, setReqMsg] = useState(""); const [reqBusy, setReqBusy] = useState(false); const [reqErr, setReqErr] = useState("");

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then((x) => { setD(x); const qp = typeof window !== "undefined" ? new URLSearchParams(location.search).get("class") : null; const want = qp && x.classes.some((c: any) => c.id === qp) ? qp : null; if (want) setCls(want); else if (!cls && x.classes[0]) setCls(x.classes[0].id); });
  useEffect(() => { if (!date) setDate(new Date().toISOString().slice(0, 10)); if (profile) load(); }, [profile, date]); // eslint-disable-line
  useEffect(() => {
    if (!d || !date) return;
    const m: Record<string, Mark> = {};
    d.attendance.filter((a: any) => String(a.date).slice(0, 10) === date).forEach((a: any) => { m[a.student_id] = { status: a.status, reason: a.reason || "", note: a.note || "" }; });
    setMarks(m);
  }, [d, date, cls]); // eslint-disable-line

  const curCls = d?.classes.find((c: any) => c.id === cls);
  const roster = useMemo(() => !d || !curCls ? [] : d.students.filter((s: any) => s.class_id === cls && s.is_active && studentFitsClass(s, curCls)), [d, cls]); // eslint-disable-line
  const visibleRoster = q.trim() ? roster.filter((s: any) => s.full_name.toLowerCase().includes(q.trim().toLowerCase())) : roster;
  const counts = useMemo(() => {
    let p = 0, a = 0, l = 0, lv = 0, marked = 0;
    for (const s of roster) { const st = marks[s.id]?.status; if (!st) continue; marked++; if (st === "present") p++; else if (st === "absent") a++; else if (st === "late") l++; else if (st === "leave") lv++; }
    const pct = marked ? Math.round((p + l) / marked * 100) : null;
    return { p, a, l, lv, marked, pct };
  }, [marks, roster]);

  function setStatus(s: any, status: string) {
    if (!canWrite) return;
    if (status === "absent" || status === "leave") { setReasonFor({ ...s, _status: status }); setReasonSel(marks[s.id]?.reason || "sick"); setReasonNote(marks[s.id]?.note || ""); return; }
    setMarks((prev) => ({ ...prev, [s.id]: { status, reason: "", note: marks[s.id]?.note || "" } }));
  }
  function applyReason() {
    if (!reasonFor) return;
    const st = reasonFor._status as string;
    setMarks((prev) => ({ ...prev, [reasonFor.id]: { status: st, reason: reasonSel, note: reasonNote } }));
    setReasonFor(null);
  }
  function markAllPresent() {
    if (!canWrite) return;
    if (!canMarkDirect) { toast.error("Not your period", "You can view this class, but only its in-charge can mark it today. Send a request instead."); return; }
    const m: Record<string, Mark> = { ...marks };
    roster.forEach((s: any) => { m[s.id] = { status: "present", reason: "", note: m[s.id]?.note || "" }; });
    setMarks(m);
    toast.success("Everyone marked present", `${roster.length} students — now tap only the absent / late / leave ones.`);
  }
  async function saveAll() {
    if (!roster.length) return;
    if (!canMarkDirect) { toast.error("Not your period", "Direct marking is locked for this class/date. Use “Request to mark” — the class in-charge approves it."); return; }
    setBusy(true);
    const rows = roster.map((s: any) => { const mk = marks[s.id] || { status: "present" }; return { organization_id: scopeOrg(), owner_id: ownerId(), student_id: s.id, class_id: cls, date, status: mk.status || "present", reason: (mk.status === "absent" || mk.status === "leave") ? (mk.reason || "") : null, note: mk.note || null, marked_by: profile?.id }; });
    const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "student_id,date" });
    setBusy(false);
    if (error) { toast.error("Could not save attendance", error.message); return; }
    await audit(profile, scopeOrg(), "attendance_marked", "class", `${curCls?.name || cls} ${curCls?.section || ""} · ${date} · P${counts.p} A${counts.a} L${counts.l} Lv${counts.lv}`);
    toast.success("Attendance saved", `${rows.length} students · ${date} · ${counts.pct !== null ? counts.pct + "% present" : ""}`);
    load();
  }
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

  async function notifyUser(userId: string | null, title: string, body: string) {
    try { await supabase.from("notifications").insert({ organization_id: scopeOrg(), user_id: userId, role_target: userId ? null : "principal", title, body, is_read: false }); } catch {}
  }
  async function sendRequest() {
    setReqErr(""); if (!profile) return;
    const entries = roster.filter((s: any) => marks[s.id]?.status).map((s: any) => ({ student_id: s.id, student_name: s.full_name, status: marks[s.id].status, reason: marks[s.id].reason || null, note: marks[s.id].note || null }));
    setReqBusy(true);
    const { error } = await supabase.from("attendance_requests").insert({ organization_id: scopeOrg(), owner_id: ownerId(), class_id: cls, date, rows: entries, note: reqMsg.trim() || null, requested_by: profile.id, requested_by_name: profile.full_name, status: "pending", is_demo: false });
    setReqBusy(false);
    if (error) { setReqErr(error.message); toast.error("Could not send request", error.message); return; }
    await notifyUser(curCls?.incharge_id || null, "Attendance request", `${profile.full_name} wants to mark ${curCls?.name || "a class"} (${date}) — tap to approve.`);
    await audit(profile, scopeOrg(), "attendance_request_sent", "class", `${curCls?.name || ""} ${date} · ${entries.length} student row(s)`);
    toast.success("Request sent", "The class in-charge (or principal) will see it under Requests below.");
    setReqMsg(""); setReqOpen(false); load();
  }
  async function reviewRequest(r: any, approve: boolean) {
    setReqBusy(true);
    if (approve && Array.isArray(r.rows) && r.rows.length) {
      const arows = r.rows.map((x: any) => ({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: x.student_id, class_id: r.class_id, date: r.date, status: x.status, reason: x.reason || null, note: x.note || null, marked_by: profile?.id }));
      const { error } = await supabase.from("attendance").upsert(arows, { onConflict: "student_id,date" });
      if (error) { setReqBusy(false); toast.error("Could not apply attendance", error.message); return; }
    }
    const { error } = await supabase.from("attendance_requests").update({ status: approve ? "approved" : "rejected", reviewed_by: profile?.id, reviewed_by_name: profile?.full_name, reviewed_at: new Date().toISOString() }).eq("id", r.id);
    setReqBusy(false);
    if (error) { toast.error("Could not update request", error.message); return; }
    await notifyUser(r.requested_by, approve ? "Request approved" : "Request rejected", `Your attendance request for ${String(r.date).slice(0, 10)} was ${approve ? "approved and applied" : "rejected"} by ${profile?.full_name}.`);
    await audit(profile, scopeOrg(), approve ? "attendance_request_approved" : "attendance_request_rejected", "class", `${String(r.date).slice(0, 10)} · requested by ${r.requested_by_name || "teacher"}`);
    toast.success(approve ? "Request approved" : "Request rejected", approve ? "Attendance applied to the register." : "The teacher has been notified.");
    load();
  }

  const regMap = useMemo(() => {
    const m = new Map<string, Record<string, string>>();
    (d?.attendance || []).filter((a: any) => String(a.date).startsWith(month) && (!cls || a.class_id === cls)).forEach((a: any) => { const r = m.get(a.student_id) || {}; r[String(a.date).slice(0, 10)] = a.status; m.set(a.student_id, r); });
    return m;
  }, [d, month, cls]);

  if (!d) return <Gate><Shell title="Attendance"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const holSet = holidayDates(d.holidays, cls);
  const isHoliday = holSet.has(date);
  const openHol = () => { setHerr(""); setHolOpen(true); };
  const teacherMode = profile?.role === "teacher" || profile?.role === "class_incharge" || profile?.role === "solo_teacher";
  const dowOf = (ds: string) => { const dd = new Date(ds + "T12:00:00").getDay(); return dd === 0 ? 7 : dd; };
  const amIncharge = !!profile && !!curCls && curCls.incharge_id === profile.id;
  const myInchargeClasses = new Set<string>((d.classes || []).filter((c: any) => c.incharge_id === profile?.id).map((c: any) => c.id));
  const mySlotToday = !!profile && !!cls && (d.slots || []).some((s: any) => s.teacher_id === profile.id && s.class_id === cls && s.day_of_week === dowOf(date));
  const isManagerRole = ["principal", "hod", "super_admin", "exam_controller", "hr", "accountant", "reception"].includes(profile?.role || "");
  const canMarkDirect = !!canWrite && (!teacherMode || profile?.role === "solo_teacher" || amIncharge || mySlotToday || isManagerRole);
  const pendingReqs = (d.requests || []).filter((r: any) => r.status === "pending" && (myInchargeClasses.has(r.class_id) || ["principal", "super_admin", "hod"].includes(profile?.role || "")));
  const myReqs = (d.requests || []).filter((r: any) => r.requested_by === profile?.id);
  const canReviewRegister = amIncharge || isManagerRole;
  const regDetail = canReviewRegister ? (d.attendance || []).filter((a: any) => a.class_id === cls && String(a.date).startsWith(month)).slice().sort((x: any, y: any) => String(y.created_at || "").localeCompare(String(x.created_at || ""))).slice(0, 40) : [];

  // register grid data for selected month
  const daysInMonth = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  const regLetter = (st?: string) => st === "present" ? "P" : st === "absent" ? "A" : st === "late" ? "L" : st === "leave" ? "Lv" : "·";
  const regBg = (st?: string, hol?: boolean) => hol ? "#fdf3d7" : st === "present" ? "#e6f4ec" : st === "absent" ? "#fdecea" : st === "late" ? "#fff4e0" : st === "leave" ? "#eef0ff" : "#f7f7f4";

  const statusBtn = (s: any, v: string, label: string, selCls: string) => (
    <button key={v} type="button" disabled={!canMarkDirect} title={canMarkDirect ? v : "Locked — not your period for this class"} onClick={() => setStatus(s, v)} aria-label={`${s.full_name}: ${v}`}
      className={`attbtn ${marks[s.id]?.status === v ? selCls : ""}`} style={{ minWidth: 46, height: 44, fontSize: 14 }}>{label}</button>
  );

  return <Gate><Shell title="Attendance" sub={teacherMode ? "Only your classes. One tap: mark all present, then fix the few exceptions." : "Pick a class and date — holidays never spoil the percentage."}>
    <PageHeader icon={CalendarCheck2} title="Attendance register" sub={teacherMode ? "Your classes only (assigned / in-charge). Past dates stay editable." : "Whole organisation view; teachers see only their own classes."}
      stats={[
        { icon: CircleCheck, label: "Present", value: counts.p, sub: `${counts.pct !== null ? counts.pct + "% of marked" : "not marked yet"}` },
        { icon: Users, label: "Absent", value: counts.a, sub: counts.lv ? `+ ${counts.lv} on leave` : "tap A for the reason" },
        { icon: CalendarCheck2, label: "Late", value: counts.l, sub: `${counts.marked}/${roster.length} marked` },
        { icon: Umbrella, label: "Selected date", value: date ? date.slice(5) : "—", sub: isHoliday ? "HOLIDAY — excluded" : (curCls ? `${curCls.name} ${curCls.section || ""}` : "—") },
      ]}
      actions={canWrite ? <AddBtn onClick={openHol} icon={CalendarPlus}>Add holiday</AddBtn> : null} />

    <div className="card lift noprint">
      <div className="card-title"><CalendarCheck2 size={19} /> {teacherMode ? "Mark my class" : "Mark attendance"}</div>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10 }}>
        <Field label={teacherMode ? "My class" : "Class"} icon={Users}>
          <select className="inp" value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Class">{d.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}</select>
        </Field>
        <Field label="Date" icon={CalendarDays} hint="Today default — past days editable."><input className="inp" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" /></Field>
        <Field label="Find student" icon={Search}><input className="inp" placeholder="Search roster…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search students" /></Field>
      </div>
      {isHoliday ? <p style={{ marginTop: 10 }}><span className="badge warn"><Umbrella size={13} /> Holiday on this date — excluded from %</span></p> : null}
      {curCls ? <p className="small muted" style={{ marginTop: 8 }}>{modeLabel(classMode(curCls))}{curCls.campus ? ` · ${curCls.campus} campus` : ""} · {roster.length} students in roster</p> : null}
      {teacherMode && profile?.role !== "solo_teacher" ? <div className="row" style={{ marginTop: 8, flexWrap: "wrap" }}>
        {amIncharge ? <span className="badge gold"><ShieldCheck size={13} /> You are class in-charge — full register + request approvals</span>
          : mySlotToday ? <span className="badge ok"><CircleCheck size={13} /> Your period today — you may mark this class</span>
          : <span className="badge warn"><Lock size={13} /> Not your period today — marking locked. View only, or send a request to the in-charge.</span>}
      </div> : null}
      <div className="row" style={{ marginTop: 12, flexWrap: "wrap" }}>
        {canMarkDirect ? <button className="btn gold" onClick={markAllPresent}><Sparkles size={17} /> Mark ALL present</button> : null}
        {canMarkDirect ? <button className="btn" onClick={saveAll} disabled={busy || !roster.length}><Save size={16} />{busy ? "Submitting…" : "Submit / save"}</button> : null}
        {canWrite && !canMarkDirect ? <button className="btn gold" onClick={() => { setReqErr(""); setReqOpen(true); }}><SendHorizonal size={16} /> Request to mark this class</button> : null}
        {counts.a > 0 ? <Link className="btn gold" href="/whatsapp" style={{ textDecoration: "none" }}><MessageCircle size={16} /> WhatsApp absent parents ({counts.a})</Link> : null}
        <button className="btn ghost" onClick={() => downloadCSV("register.csv", d.attendance.filter((a: any) => a.class_id === cls).map((a: any) => ({ date: a.date, student: d.students.find((s: any) => s.id === a.student_id)?.full_name || "", status: a.status, reason: a.reason || "" })))}><FileSpreadsheet size={15} /> Export register</button>
        <span className="small muted">Tap <b>A</b> or <b>Lv</b> → choose the reason. Tap <b>P</b>/<b>L</b> directly.</span>
      </div>
      <div className="row" style={{ marginTop: 10, flexWrap: "wrap", gap: 8 }}>
        <span className="badge ok num">P {counts.p}</span><span className="badge bad num">A {counts.a}</span><span className="badge warn num">L {counts.l}</span><span className="badge num">Lv {counts.lv}</span>
        <span className="badge num">{counts.pct !== null ? counts.pct + "% present" : "—"}</span>
      </div>
    </div>

    {!roster.length ? <div style={{ marginTop: 16 }}><EmptyState icon={Users} title={d.classes.length ? "No students in this class yet" : "No classes assigned"} text="Students appear here once added to the class." /></div>
      : <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(min(380px,100%),1fr))", gap: 10, marginTop: 14 }}>
        {visibleRoster.map((s: any) => { const mk = marks[s.id]; return (
          <div key={s.id} className="card lift" style={{ padding: "10px 12px", display: "flex", alignItems: "center", gap: 10 }}>
            <Avatar name={s.full_name} size={40} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <Link className="linkname" href={`/students/${s.id}`}><b style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.full_name}</b></Link>
              <span className="small muted">{genderBadge(s.gender || "")}{s.roll_no ? ` · Roll ${s.roll_no}` : ""}{mk?.reason ? ` · ${mk.reason}` : ""}{mk?.note ? ` · “${mk.note}”` : ""}</span>
            </span>
            <span className="row" style={{ gap: 4, flex: "none" }}>
              {statusBtn(s, "present", "P", "sel-present")}{statusBtn(s, "absent", "A", "sel-absent")}{statusBtn(s, "late", "L", "sel-late")}{statusBtn(s, "leave", "Lv", "sel-leave")}
            </span>
          </div>); })}
        {!visibleRoster.length ? <EmptyState icon={Search} title="No student matches" text="Clear the search to see the whole roster." actionLabel="Clear search" onAction={() => setQ("")} /> : null}
      </div>}

    {(pendingReqs.length || myReqs.length) ? <div style={{ marginTop: 18 }}>
      <div className="sec-head"><span className="sec-ico gold"><Inbox size={19} /></span><h2 style={{ margin: 0 }}>Attendance requests</h2><span className="sp" />{pendingReqs.length ? <span className="badge gold num">{pendingReqs.length} pending</span> : null}</div>
      {pendingReqs.length ? <div className="card" style={{ padding: 6 }}>{pendingReqs.map((r: any) => { const rc = d.classes.find((c: any) => c.id === r.class_id); return (
        <div key={r.id} className="row-item" style={{ alignItems: "flex-start" }}>
          <span className="small" style={{ flex: 1, minWidth: 0 }}><b>{r.requested_by_name || "Teacher"}</b> · {rc ? `${rc.name} ${rc.section || ""}` : "Class"} · <span className="num">{String(r.date).slice(0, 10)}</span> · {(Array.isArray(r.rows) ? r.rows.length : 0)} student row(s){r.note ? <><br /><span className="muted">“{r.note}”</span></> : null}</span>
          <span className="row" style={{ gap: 6, flex: "none" }}>
            <button className="btn small gold" disabled={reqBusy} onClick={() => reviewRequest(r, true)}><CircleCheck size={14} /> Approve &amp; apply</button>
            <button className="btn small ghost" disabled={reqBusy} onClick={() => reviewRequest(r, false)}><X size={14} /> Reject</button>
          </span>
        </div>); })}</div> : null}
      {myReqs.length ? <div className="card" style={{ padding: 6, marginTop: pendingReqs.length ? 10 : 0 }}><div className="small" style={{ padding: "6px 10px" }}><b>My requests</b></div>{myReqs.slice(0, 8).map((r: any) => { const rc = d.classes.find((c: any) => c.id === r.class_id); return (
        <div key={r.id} className="row-item"><span className="small">{rc ? `${rc.name} ${rc.section || ""}` : "Class"} · <span className="num">{String(r.date).slice(0, 10)}</span> · {(Array.isArray(r.rows) ? r.rows.length : 0)} row(s){r.reviewed_by_name ? ` · by ${r.reviewed_by_name}` : ""}</span><span className={`badge ${r.status === "approved" ? "ok" : r.status === "rejected" ? "bad" : "gold"}`}>{r.status}</span></div>); })}</div> : null}
    </div> : null}

    <div className="sec-head"><span className="sec-ico"><CalendarDays size={19} /></span><h2 style={{ margin: 0 }}>Register — {month}</h2><span className="sp" />
      <input className="inp noprint" type="month" style={{ width: 170, padding: "7px 10px" }} value={month} onChange={(e) => setMonth(e.target.value || month)} aria-label="Register month" /></div>
    <div className="card" style={{ overflowX: "auto", padding: 6 }}>
      <table className="reg-grid"><thead><tr><th className="reg-stu">Student</th>{Array.from({ length: daysInMonth }, (_, i) => { const ds = `${month}-${String(i + 1).padStart(2, "0")}`; const hol = holSet.has(ds); const wknd = [0, 6].includes(new Date(ds + "T12:00:00").getDay()); return <th key={i} className="num" title={ds + (hol ? " · holiday" : "")} style={{ background: hol ? "#fdf3d7" : wknd ? "#f3f3f3" : undefined }}>{i + 1}</th>; })}</tr></thead>
      <tbody>{roster.map((s: any) => { const row = regMap.get(s.id) || {}; const rows = Object.values(row); const mine = (d.attendance || []).filter((a: any) => a.student_id === s.id && String(a.date).startsWith(month)); const p = percent(mine, holSet); return (
        <tr key={s.id}><td className="reg-stu"><Link className="linkname" href={`/students/${s.id}?tab=attendance`}>{s.full_name}</Link> <span className="badge num" title="Month % (holidays excluded)">{p}%</span></td>
        {Array.from({ length: daysInMonth }, (_, i) => { const ds = `${month}-${String(i + 1).padStart(2, "0")}`; const st = row[ds]; return <td key={i} className="num" title={ds + (st ? " · " + st : holSet.has(ds) ? " · holiday" : "")} style={{ background: regBg(st, holSet.has(ds)), fontWeight: st ? 700 : 400, fontSize: 11 }}>{holSet.has(ds) && !st ? "H" : regLetter(st)}</td>; })}</tr>); })}</tbody></table>
      {!roster.length ? <div className="empty" style={{ border: 0, padding: "18px 10px" }}><b>No students in this class</b></div> : null}
      <p className="small muted" style={{ padding: "8px 10px", margin: 0 }}>P present · A absent · L late · Lv leave · H holiday · grey = weekend/unmarked. Tap a student name for their full history. Demo history is seeded for past months.</p>
    </div>

    {canReviewRegister ? <div style={{ marginTop: 18 }}>
      <div className="sec-head"><span className="sec-ico"><Eye size={19} /></span><h2 style={{ margin: 0 }}>Who marked what — {month}</h2><span className="sp" /><span className="badge num">{regDetail.length}</span></div>
      <div className="card" style={{ padding: 6 }}>
        {regDetail.length ? regDetail.map((a: any) => { const stu = d.students.find((s: any) => s.id === a.student_id); const by = d.profiles.find((p: any) => p.id === a.marked_by); return (
          <div key={a.id} className="row-item"><span className="small" style={{ flex: 1, minWidth: 0 }}><b>{stu?.full_name || "Student"}</b> · <span className="num">{String(a.date).slice(0, 10)}</span> · {a.status}{a.reason ? ` · ${a.reason}` : ""}{a.note ? ` · “${a.note}”` : ""}</span><span className="small muted">by <b>{by?.full_name || "—"}</b>{a.created_at ? ` · ${new Date(a.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}</span></div>); })
          : <p className="small muted" style={{ padding: "10px 12px", margin: 0 }}>No marks this month for the selected class yet.</p>}
      </div>
    </div> : null}

    <div className="sec-head"><span className="sec-ico gold"><Umbrella size={19} /></span><h2 style={{ margin: 0 }}>Holidays</h2><span className="sp" /><span className="badge num">{d.holidays.length}</span>
      {canWrite ? <button className="btn small gold noprint" onClick={openHol}><CalendarPlus size={15} /> Add holiday</button> : null}</div>
    {!d.holidays.length ? <EmptyState icon={Umbrella} title="No holidays yet" text="Gazetted holidays added here are excluded from attendance % automatically." actionLabel={canWrite ? "Add holiday" : undefined} onAction={openHol} />
      : <div className="card" style={{ padding: 6 }}>{d.holidays.map((h: any) => <div key={h.id} className="row-item"><span className="small"><span className="num">{String(h.date).slice(0, 10)}</span> — <b>{h.title}</b></span><span className={h.class_id ? "badge" : "badge gold"}>{h.class_id ? "one class" : "whole org"}</span></div>)}</div>}

    {null}

    <Modal open={reqOpen} onClose={() => setReqOpen(false)} title="Request to mark attendance" sub="The class in-charge (or principal) approves it — then your marks go straight onto the register." icon={SendHorizonal} locked={reqBusy}
      footer={<><button className="btn ghost" onClick={() => setReqOpen(false)} disabled={reqBusy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={sendRequest} disabled={reqBusy}><SendHorizonal size={16} />{reqBusy ? "Sending…" : "Send request"}</button></>}>
      {reqErr ? <div className="msgbar err" style={{ marginBottom: 10 }}><CircleAlert size={16} /><span>{reqErr}</span></div> : null}
      <p className="small"><b>{curCls ? `${curCls.name} ${curCls.section || ""}` : "Class"}</b> · <span className="num">{date}</span> · {roster.filter((s: any) => marks[s.id]?.status).length} student(s) tapped so far will be attached; none tapped = request to mark from scratch.</p>
      <Field label="Message for the in-charge (optional)" hint="e.g. I covered your period today — students are present, 2 absent (sick)."><textarea className="inp" rows={3} value={reqMsg} onChange={(e) => setReqMsg(e.target.value)} placeholder="Short note…" /></Field>
    </Modal>

    <Modal open={!!reasonFor} onClose={() => setReasonFor(null)} title={reasonFor ? `${reasonFor._status === "leave" ? "Leave" : "Absent"} — ${reasonFor.full_name}` : ""} sub="Recorded with today's register and shown on the student's history." icon={CircleAlert} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setReasonFor(null)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={applyReason} disabled={busy}><CircleCheck size={17} /> Save reason</button></>}>
      <Field label="Reason">
        <div className="row" style={{ flexWrap: "wrap" }}>{REASONS.map((r) => <button key={r.v} type="button" className={reasonSel === r.v ? "btn small" : "btn small ghost"} onClick={() => setReasonSel(r.v)}>{r.label}</button>)}</div>
      </Field>
      <Field label="Note (optional)" hint="Short detail, e.g. clinic slip submitted."><input className="inp" value={reasonNote} onChange={(e) => setReasonNote(e.target.value)} placeholder="Optional note…" /></Field>
    </Modal>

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
          <ChipSelect value={holiday.announce ? "yes" : "no"} onChange={(e) => setHoliday({ ...holiday, announce: e === "yes" })} options={[{ value: "yes", label: "Announce to everyone" }, { value: "no", label: "Just save it" }]} />
        </Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  </Shell></Gate>;
}
