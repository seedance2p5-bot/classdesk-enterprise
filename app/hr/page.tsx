"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll, fmtRs } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { Modal, Confirm, Field, PageHeader, AddBtn, FAB, EmptyState, SkeletonCards, SkeletonHero, Avatar, useToast } from "@/components/ui";
import { Briefcase, Umbrella, CalendarCheck2, Wallet, UserPlus, Users, Clock3, CircleAlert, Phone } from "lucide-react";

export default function Hr() {
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [a, setA] = useState<any>({ name: "", phone: "", subject: "" });
  const [lv, setLv] = useState<any>({ teacher_id: "", from_date: "", to_date: "", reason: "" });
  const [rate, setRate] = useState(8000);
  const [appOpen, setAppOpen] = useState(false); const [lvOpen, setLvOpen] = useState(false);
  const [busy, setBusy] = useState(false); const [aerr, setAerr] = useState(""); const [lerr, setLerr] = useState("");
  const [rejectFor, setRejectFor] = useState<any>(null); const [rejBusy, setRejBusy] = useState(false);

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then(setD);
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  async function addApplicant(e: any) {
    e.preventDefault(); setAerr("");
    if (!a.name.trim()) { setAerr("Name is required."); return; }
    setBusy(true);
    const { error } = await supabase.from("applicants").insert({ organization_id: scopeOrg(), owner_id: ownerId(), ...a, name: a.name.trim(), status: "enquiry" });
    setBusy(false);
    if (error) { setAerr(error.message); toast.error("Could not save applicant", error.message); return; }
    await audit(profile, scopeOrg(), "applicant_added", "hr", a.name);
    toast.success("Applicant saved", a.name);
    setA({ name: "", phone: "", subject: "" }); setAppOpen(false); load();
  }
  async function move(id: string, status: string, name: string) {
    const { error } = await supabase.from("applicants").update({ status }).eq("id", id);
    if (error) { toast.error("Could not update applicant", error.message); return; }
    toast.success(status === "interview" ? "Moved to interview" : status === "hired" ? "Marked hired" : "Applicant rejected", name);
    load();
  }
  async function applyLeave(e: any) {
    e.preventDefault(); setLerr("");
    if (!lv.from_date || !lv.to_date) { setLerr("From and to dates are required."); return; }
    setBusy(true);
    const { error } = await supabase.from("leaves").insert({ organization_id: scopeOrg(), owner_id: ownerId(), teacher_id: lv.teacher_id || null, from_date: lv.from_date || null, to_date: lv.to_date || null, reason: lv.reason, status: "pending" });
    setBusy(false);
    if (error) { setLerr(error.message); toast.error("Could not submit leave", error.message); return; }
    await audit(profile, scopeOrg(), "leave_applied", "leave", lv.reason);
    toast.success("Leave request submitted", "Pending — decide below.");
    setLv({ teacher_id: "", from_date: "", to_date: "", reason: "" }); setLvOpen(false); load();
  }
  async function decide(id: string, status: string, label: string) {
    const { error } = await supabase.from("leaves").update({ status }).eq("id", id);
    if (error) { toast.error("Could not update leave", error.message); return; }
    await audit(profile, scopeOrg(), `leave_${status}`, "leave", id);
    toast.success(status === "approved" ? "Leave approved" : "Leave rejected", label);
    load();
  }

  if (!d) return <Gate roles={["hr", "principal", "super_admin"]}><Shell title="HR"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const teachers = d.profiles.filter((p: any) => p.role === "teacher");
  const pendLeave = d.leaves.filter((x: any) => x.status === "pending").length;
  const appCls = (s: string) => s === "hired" ? "badge ok" : s === "interview" ? "badge gold" : s === "rejected" ? "badge bad" : "badge warn";
  const leaveCls = (s: string) => s === "approved" ? "badge ok" : s === "rejected" ? "badge bad" : "badge warn";
  const tName = (id: string) => d.profiles.find((p: any) => p.id === id)?.full_name;
  const openApp = () => { setAerr(""); setAppOpen(true); };
  const openLv = () => { setLerr(""); setLvOpen(true); };

  return <Gate roles={["hr", "principal", "super_admin"]}><Shell title="HR" sub="Hiring, leave, payroll — teacher attendance today comes from the Attendance marks.">
    <PageHeader icon={Briefcase} title="HR desk" sub="Hiring pipeline, leave decisions and simple payroll — records linked everywhere."
      stats={[
        { icon: Users, label: "Teachers", value: teachers.length, sub: "in organisation" },
        { icon: Briefcase, label: "Applicants", value: d.applicants.length, sub: "hiring pipeline" },
        { icon: Umbrella, label: "Leave pending", value: pendLeave, sub: "awaiting decision" },
        { icon: Clock3, label: "Lectures/week", value: d.slots.length, sub: "timetable slots" },
      ]}
      actions={canWrite ? <><AddBtn onClick={openApp}>New applicant</AddBtn><button className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.45)", background: "rgba(255,255,255,.08)" }} onClick={openLv}><Umbrella size={16} /> Apply leave</button></> : null} />

    <div className="sec-head"><span className="sec-ico"><Briefcase size={19} /></span><h2 style={{ margin: 0 }}>Hiring pipeline</h2></div>
    {!d.applicants.length ? <EmptyState icon={Briefcase} title="No applicants yet" text="Saved applicants appear here — interview, hire or reject in one tap." actionLabel={canWrite ? "New applicant" : undefined} onAction={openApp} />
      : <div className="grid g3">{d.applicants.map((x: any, i: number) => (
        <div key={x.id} className="entity-card ui-in" style={{ animationDelay: `${Math.min(i * 45, 400)}ms` }}>
          <Avatar name={x.name} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="ec-title">{x.name}</span>
            <span className="ec-meta">{x.subject || "—"}{x.phone ? ` · ${x.phone}` : ""}</span>
            <span className="ec-badges"><span className={appCls(x.status)}>{x.status}</span></span>
          </span>
          {canWrite ? <span className="ec-side">
            {x.status !== "interview" ? <button className="btn small ghost" onClick={() => move(x.id, "interview", x.name)}>Interview</button> : null}
            {x.status !== "hired" ? <button className="btn small" onClick={() => move(x.id, "hired", x.name)}>Hired</button> : null}
            {x.status !== "rejected" ? <button className="btn small danger" onClick={() => setRejectFor(x)}>Reject</button> : null}
          </span> : null}
        </div>))}</div>}

    <div className="sec-head"><span className="sec-ico gold"><Umbrella size={19} /></span><h2 style={{ margin: 0 }}>Leave requests</h2><span className="sp" />{canWrite ? <button className="btn small gold" onClick={openLv}><Umbrella size={15} /> Apply leave</button> : null}</div>
    {!d.leaves.length ? <EmptyState icon={Umbrella} title="No leave requests" text="Requests submitted by teachers appear here for your decision." actionLabel={canWrite ? "Apply leave" : undefined} onAction={openLv} />
      : <div className="card" style={{ padding: 6 }}>{d.leaves.map((x: any) => (
        <div key={x.id} className="row-item" style={{ flexWrap: "wrap", gap: 8 }}>
          <span>{x.teacher_id ? <Link className="linkname" href={`/teachers/${x.teacher_id}`}>{tName(x.teacher_id) || "Teacher"}</Link> : "Teacher"} <span className="muted small num">{String(x.from_date || "").slice(0, 10)} → {String(x.to_date || "").slice(0, 10)}</span> · {x.reason} <span className={leaveCls(x.status)}>{x.status}</span></span>
          {canWrite && x.status === "pending" ? <span className="row"><button className="btn small" onClick={() => decide(x.id, "approved", tName(x.teacher_id) || "Teacher")}>Approve</button><button className="btn small danger" onClick={() => decide(x.id, "rejected", tName(x.teacher_id) || "Teacher")}>Reject</button></span> : null}
        </div>))}</div>}

    <div className="sec-head"><span className="sec-ico"><CalendarCheck2 size={19} /></span><h2 style={{ margin: 0 }}>Teacher attendance today</h2></div>
    <div className="card" style={{ overflowX: "auto", padding: 6 }}>
      <table className="responsive"><thead><tr><th>Teacher</th><th>Today</th><th>Classes marked</th></tr></thead><tbody>
        {teachers.map((tt: any) => { const rows = d.attendance.filter((a: any) => a.marked_by === tt.id && String(a.date).slice(0, 10) === new Date().toISOString().slice(0, 10)); return <tr key={tt.id}><td data-label="Teacher"><Link className="linkname" href={`/teachers/${tt.id}`}>{tt.full_name}</Link></td><td data-label="Today">{rows.length ? <span className="badge ok">Present</span> : <span className="badge warn">Not marked yet</span>}</td><td data-label="Classes marked" className="num">{new Set(rows.map((r: any) => r.class_id)).size}</td></tr>; })}
      </tbody></table>
      {!teachers.length ? <div className="empty" style={{ border: 0, padding: "18px 10px" }}><b>No teachers yet</b></div> : null}
      <p className="small muted" style={{ padding: "8px 10px 4px" }}>Source: Attendance page (marked_by).</p>
    </div>

    <div className="sec-head"><span className="sec-ico gold"><Wallet size={19} /></span><h2 style={{ margin: 0 }}>Payroll (simple)</h2><span className="sp" /><Link className="btn small ghost" href="/timetable">Timetable organiser</Link></div>
    <div className="card">
      <label style={{ marginTop: 2 }}>Monthly rate per teacher (Rs)</label>
      <div className="row"><input className="inp" style={{ maxWidth: 200 }} type="number" value={rate} onChange={(e) => setRate(Number(e.target.value))} aria-label="Monthly rate per teacher" /></div>
      <div style={{ overflowX: "auto", marginTop: 12 }}>
        <table className="responsive"><thead><tr><th>Teacher</th><th>Lectures/week</th><th>Payroll this month (rate)</th></tr></thead><tbody>
          {teachers.map((t: any) => <tr key={t.id}><td data-label="Teacher"><Link className="linkname" href={`/teachers/${t.id}`}>{t.full_name}</Link></td><td data-label="Lectures / week" className="num">{d.slots.filter((s: any) => s.teacher_id === t.id).length}</td><td data-label="Payroll" className="num"><b>{fmtRs(rate)}</b></td></tr>)}
        </tbody></table>
      </div>
      <p className="small muted" style={{ marginTop: 8 }}>Rate-based monthly salary; deduct leave days manually with Accounts if needed. Decisions are written to audit.</p>
    </div>

    {canWrite ? <FAB onClick={openApp} label="Applicant" icon={UserPlus} /> : null}

    <Modal open={appOpen} onClose={() => setAppOpen(false)} title="New applicant" sub="Goes into the hiring pipeline below." icon={UserPlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setAppOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addApplicant} disabled={busy}><UserPlus size={17} />{busy ? "Saving…" : "Save applicant"}</button></>}>
      {aerr ? <div className="msgbar err"><CircleAlert size={17} /><span>{aerr}</span></div> : null}
      <form onSubmit={addApplicant}>
        <Field label="Name" icon={Users} required><input className="inp" required autoFocus value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} placeholder="Applicant name" /></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Phone" icon={Phone}><input className="inp" value={a.phone} onChange={(e) => setA({ ...a, phone: e.target.value })} placeholder="0300 1234567" /></Field>
          <Field label="Subject"><input className="inp" value={a.subject} onChange={(e) => setA({ ...a, subject: e.target.value })} placeholder="e.g. Mathematics" /></Field>
        </div>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Modal open={lvOpen} onClose={() => setLvOpen(false)} title="Apply leave" sub="Goes in as pending — HR/principal decides below." icon={Umbrella} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setLvOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={applyLeave} disabled={busy}><Umbrella size={17} />{busy ? "Submitting…" : "Submit leave"}</button></>}>
      {lerr ? <div className="msgbar err"><CircleAlert size={17} /><span>{lerr}</span></div> : null}
      <form onSubmit={applyLeave}>
        <Field label="Teacher"><select className="inp" value={lv.teacher_id} onChange={(e) => setLv({ ...lv, teacher_id: e.target.value })}><option value="">Choose…</option>{teachers.map((t: any) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="From" required><input className="inp" type="date" required value={lv.from_date} onChange={(e) => setLv({ ...lv, from_date: e.target.value })} /></Field>
          <Field label="To" required><input className="inp" type="date" required value={lv.to_date} onChange={(e) => setLv({ ...lv, to_date: e.target.value })} /></Field>
        </div>
        <Field label="Reason"><input className="inp" value={lv.reason} onChange={(e) => setLv({ ...lv, reason: e.target.value })} placeholder="e.g. Family work" /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Confirm open={!!rejectFor} onClose={() => setRejectFor(null)} busy={rejBusy} title="Reject this applicant?" confirmLabel="Yes, reject"
      body={rejectFor ? `“${rejectFor.name}” will be marked rejected. They stay in the pipeline history.` : undefined}
      onConfirm={async () => { if (!rejectFor) return; setRejBusy(true); await move(rejectFor.id, "rejected", rejectFor.name); setRejBusy(false); setRejectFor(null); }} />
  </Shell></Gate>;
}
