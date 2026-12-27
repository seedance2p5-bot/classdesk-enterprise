"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll, fmtRs } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { canAddGender, classMode, modeLabel, genderBadge } from "@/lib/flex";
import { Modal, Field, ChipSelect, PageHeader, AddBtn, FAB, EntityCard, EmptyState, SkeletonCards, SkeletonHero, IconAction, Avatar, useToast } from "@/components/ui";
import { School, Users, UserPlus, CalendarCheck2, ClipboardList, Clock3, UserCheck, PencilLine, ChevronRight, Phone, MessageCircle, Wallet, CircleAlert, GraduationCap } from "lucide-react";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const waDigits = (w: string) => { const d = (w || "").replace(/\D/g, ""); return d.startsWith("0") ? "92" + d.slice(1) : d; };

export default function ClassDetail() {
  const { id } = useParams() as any;
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [editOpen, setEditOpen] = useState(false); const [addOpen, setAddOpen] = useState(false);
  const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState(""); const [aerr, setAerr] = useState("");
  const [edit, setEdit] = useState<any>(null);
  const [ns, setNs] = useState<any>({ full_name: "", parent_name: "", parent_whatsapp: "", monthly_fee: 3000, gender: "" });

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then((x) => { setD(x); const c = x.classes.find((y: any) => y.id === id); if (c) setEdit({ name: c.name, section: c.section || "", gender_mode: classMode(c), campus: c.campus || "" }); });
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  const monthKey = new Date().toISOString().slice(0, 7);
  const paidMap = useMemo(() => { const m = new Map<string, number>(); (d?.fees || []).filter((f: any) => f.month_label === monthKey).forEach((f: any) => m.set(f.student_id, (m.get(f.student_id) || 0) + Number(f.amount || 0))); return m; }, [d, monthKey]);

  if (!d) return <Gate><Shell title="Class"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const c = d.classes.find((x: any) => x.id === id);
  if (!c) return <Gate><Shell title="Class"><EmptyState icon={School} title="Class not found" text="This class isn't in your organisation (or was deleted)." actionLabel="Back to classes" onAction={() => location.assign("/classes")} /></Shell></Gate>;

  const studs = d.students.filter((s: any) => s.class_id === id);
  const today = new Date().toISOString().slice(0, 10);
  const attT = d.attendance.filter((a: any) => a.class_id === id && String(a.date).slice(0, 10) === today);
  const present = attT.filter((a: any) => a.status === "present" || a.status === "late").length;
  const slots = d.slots.filter((s: any) => s.class_id === id).sort((x: any, y: any) => x.day_of_week - y.day_of_week || x.period - y.period);
  const tests = d.tests.filter((t: any) => t.class_id === id);
  const teachIds = [...new Set(d.assignments.filter((a: any) => a.class_id === id).map((a: any) => a.teacher_id))];
  const feePaid = (s: any) => (paidMap.get(s.id) || 0) >= Number(s.monthly_fee || 0) * (1 - (s.discount_pct || 0) / 100) - 0.5;
  const feesPaidCount = studs.filter(feePaid).length;
  const mode = classMode(c);

  async function saveEdit(e: any) {
    e.preventDefault(); setFerr(""); setBusy(true);
    const { error } = await supabase.from("classes").update({ name: edit.name, section: edit.section, gender_mode: edit.gender_mode, campus: edit.campus }).eq("id", id);
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not save class", error.message); return; }
    await audit(profile, scopeOrg(), "class_edited", "class", edit.name);
    toast.success("Class saved", edit.name); setEditOpen(false); load();
  }

  async function addStudent(e: any) {
    e.preventDefault(); setAerr("");
    const chk = canAddGender(ns.gender, c); if (!chk.ok) { setAerr(chk.msg); toast.error("Gender doesn't fit this class", chk.msg); return; }
    if (!ns.full_name.trim()) { setAerr("Full name is required."); return; }
    setBusy(true);
    const { data, error } = await supabase.from("students").insert({ full_name: ns.full_name.trim(), parent_name: ns.parent_name, parent_whatsapp: ns.parent_whatsapp, monthly_fee: Number(ns.monthly_fee) || 0, gender: ns.gender || "", campus: c.campus || "", class_id: id, organization_id: scopeOrg(), owner_id: ownerId(), is_sample: true }).select().single();
    setBusy(false);
    if (error) { setAerr(error.message); toast.error("Could not add student", error.message); return; }
    await supabase.from("class_history").insert({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: data.id, class_name: c.name, from_date: new Date().toISOString().slice(0, 10) });
    await audit(profile, scopeOrg(), "student_added", "student", data.full_name);
    toast.success("Student added to " + c.name, data.full_name);
    setNs({ full_name: "", parent_name: "", parent_whatsapp: "", monthly_fee: 3000, gender: "" });
    setAddOpen(false); load();
  }

  return <Gate><Shell title={c.name} sub={`${c.section || ""} ${c.batch ? `· ${c.batch}${c.start_date ? ` (starts ${String(c.start_date).slice(0, 10)})` : ""}` : ""} · ${c.campus ? `${c.campus} campus` : "single / merged campus"} · ${modeLabel(mode)}`}>
    <PageHeader icon={School} title={`${c.name} ${c.section || ""}`.trim()}
      sub={`${modeLabel(mode)} · ${c.campus ? `${c.campus} campus` : "single / merged campus"}${c.room ? ` · ${c.room}` : ""}${c.batch ? ` · ${c.batch}` : ""}`}
      stats={[
        { icon: Users, label: "Students", value: studs.length, sub: "in this class" },
        { icon: CalendarCheck2, label: "Present today", value: attT.length ? `${present}/${attT.length}` : "—", sub: today },
        { icon: Wallet, label: "Fees paid", value: `${feesPaidCount}/${studs.length}`, sub: monthKey },
        { icon: GraduationCap, label: "Teachers", value: teachIds.length, sub: "assigned" },
      ]}
      actions={<>
        <Link className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.4)" }} href={`/attendance?class=${id}`}><CalendarCheck2 size={16} /> Attendance</Link>
        {canWrite ? <button className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.4)" }} onClick={() => { setFerr(""); setEditOpen(true); }}><PencilLine size={16} /> Edit class</button> : null}
        {canWrite ? <AddBtn onClick={() => { setAerr(""); setAddOpen(true); }}>Add student</AddBtn> : null}
      </>} />

    <div className="sec-head"><span className="sec-ico"><Users size={18} /></span><h2 style={{ margin: 0 }}>Students ({studs.length})</h2><span className="sp" /><span className="small muted">{c.name} · {modeLabel(mode)}</span></div>
    {!studs.length ? <EmptyState icon={UserPlus} title="No students in this class yet" text={`Add the first student to ${c.name} — they'll appear in attendance, fees and tests instantly.`} actionLabel={canWrite ? "Add student" : undefined} onAction={() => setAddOpen(true)} />
      : <div className="grid g3">
        {studs.map((s: any, i: number) => { const paid = feePaid(s); return (
          <EntityCard key={s.id} href={`/students/${s.id}`} name={s.full_name} index={i}
            title={<>{s.full_name} {s.is_sample ? <span className="badge gold">SAMPLE</span> : null}</>}
            meta={<>{genderBadge(s.gender || "")} {s.gender || "gender not set"}{s.parent_whatsapp ? ` · ${s.parent_whatsapp}` : ""}</>}
            badges={<><span className={`badge ${paid ? "ok" : "warn"}`}>{paid ? "fee paid" : "fee pending"}</span>{!s.is_active ? <span className="badge bad">inactive</span> : null}</>}
            stats={[{ label: "Monthly fee", value: fmtRs(s.monthly_fee) }]}
            actions={<>
              {s.parent_whatsapp ? <IconAction external href={`https://wa.me/${waDigits(s.parent_whatsapp)}`} label="WhatsApp parent" icon={MessageCircle} /> : null}
              {s.parent_whatsapp ? <IconAction external href={`tel:${s.parent_whatsapp}`} label="Call parent" icon={Phone} /> : null}
            </>} />
        ); })}
      </div>}

    <div className="grid g2" style={{ marginTop: 18, alignItems: "start" }}>
      <div className="card"><div className="card-title"><Clock3 size={19} /> Timetable this week</div>
        {slots.length ? slots.map((s: any) => <div key={s.id} className="row-item small"><span><span className="badge">{DAYS[(s.day_of_week || 1) - 1]} · P{s.period}</span> <b>{d.subjects.find((x: any) => x.id === s.subject_id)?.name || "—"}</b></span><span className="muted">{d.profiles.find((x: any) => x.id === s.teacher_id)?.full_name || ""} {s.start_time}-{s.end_time}</span></div>) : <p className="muted small">No timetable yet. <Link href="/timetable">Add timetable →</Link></p>}
        <p className="small" style={{ marginTop: 8 }}><Link href="/timetable">Open full timetable <ChevronRight size={14} /></Link></p>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="card"><div className="card-title"><UserCheck size={19} /> Teachers</div>
          {teachIds.length ? teachIds.map((tid: any) => { const t = d.profiles.find((x: any) => x.id === tid); return t ? <Link key={tid} href={`/teachers/${tid}`} className="row-item" style={{ color: "var(--ink)" }}><span className="row" style={{ gap: 10 }}><Avatar name={t.full_name} size={36} /><span><b>{t.full_name}</b> <span className="muted small">· {[...new Set(d.assignments.filter((a: any) => a.class_id === id && a.teacher_id === tid).map((a: any) => d.subjects.find((x: any) => x.id === a.subject_id)?.name).filter(Boolean))].join(", ") || "in-charge"}</span></span></span><ChevronRight size={17} className="muted" /></Link> : null; }) : <p className="muted small">No teacher assigned yet.</p>}
        </div>
        <div className="card"><div className="card-title"><ClipboardList size={19} /> Tests ({tests.length})</div>
          {tests.length ? tests.map((t: any) => <div key={t.id} className="row-item small"><span><b>{t.title}</b> <span className="muted">{t.test_type} · {String(t.test_date || "").slice(0, 10)}</span></span><span className={`badge ${t.status === "done" ? "ok" : "warn"}`}>{t.status}</span></div>) : <p className="muted small">No tests yet. <Link href="/tests">Create a test →</Link></p>}
          <p className="small" style={{ marginTop: 8 }}><Link href="/tests">Open tests <ChevronRight size={14} /></Link></p>
        </div>
      </div>
    </div>

    {canWrite ? <FAB onClick={() => { setAerr(""); setAddOpen(true); }} label="Add student" icon={UserPlus} /> : null}

    <Modal open={addOpen} onClose={() => setAddOpen(false)} title={`Add student to ${c.name}`} sub={`${modeLabel(mode)} · ${c.campus ? `${c.campus} campus` : "merged campus"} — class is fixed.`} icon={UserPlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setAddOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addStudent} disabled={busy}><UserPlus size={17} />{busy ? "Adding…" : "Add student"}</button></>}>
      {aerr ? <div className="msgbar err"><CircleAlert size={17} /><span>{aerr}</span></div> : null}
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
  </Shell></Gate>;
}
