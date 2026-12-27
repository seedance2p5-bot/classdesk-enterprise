"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll, className } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { waLink, fillTemplate } from "@/lib/whatsapp";
import { classSuffix } from "@/lib/flex";
import { Modal, Confirm, Field, ChipSelect, PageHeader, AddBtn, FAB, EmptyState, SkeletonCards, SkeletonHero, Avatar, useToast, Drawer } from "@/components/ui";
import { ClipboardList, CalendarClock, FileCheck2, CircleCheck, SquarePlus, MessageCircle, CalendarDays, PauseCircle, Ban, Save, CircleAlert, Hash, GraduationCap, Eye } from "lucide-react";

const TYPES = ["weekly", "monthly", "quiz", "assignment", "term", "final"];

export default function Tests() {
  const { profile, org, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [f, setF] = useState<any>({ title: "", test_type: "weekly", class_id: "", subject_id: "", test_date: "", max_marks: 100, pass_marks: 40 });
  const [selTest, setSelTest] = useState("");
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [drawerTest, setDrawerTest] = useState<any>(null); const [ferr, setFerr] = useState("");
  const [reFor, setReFor] = useState<any>(null); const [reDate, setReDate] = useState("");
  const [cancelFor, setCancelFor] = useState<any>(null); const [cancelBusy, setCancelBusy] = useState(false);

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then((x) => { setD(x); if (x.tests[0] && !selTest) setSelTest(x.tests[0].id); if (!f.class_id && x.classes[0]) setF((p: any) => ({ ...p, class_id: x.classes[0].id })); });
  useEffect(() => { if (profile) { if (!f.test_date) setF((p: any) => ({ ...p, test_date: new Date().toISOString().slice(0, 10) })); load(); } }, [profile]); // eslint-disable-line
  useEffect(() => { if (d && selTest) { const m: Record<string, string> = {}; d.marks.filter((x: any) => x.test_id === selTest).forEach((x: any) => (m[x.student_id] = String(x.marks_obtained ?? ""))); setMarks(m); } }, [d, selTest]);

  async function create(e: any) {
    e.preventDefault(); setFerr("");
    if (!f.title.trim()) { setFerr("Test title is required."); return; }
    setBusy(true);
    const { data, error } = await supabase.from("tests").insert({ ...f, title: f.title.trim(), max_marks: Number(f.max_marks), pass_marks: Number(f.pass_marks), organization_id: scopeOrg(), owner_id: ownerId(), status: "scheduled" }).select().single();
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not schedule test", error.message); return; }
    await audit(profile, scopeOrg(), "test_created", "test", f.title);
    toast.success("Test scheduled", f.title);
    setF({ ...f, title: "" }); setSelTest(data.id); setOpen(false); load();
  }
  async function setStatus(t: any, status: string) {
    const { error } = await supabase.from("tests").update({ status }).eq("id", t.id);
    if (error) { toast.error("Could not update test", error.message); return; }
    await audit(profile, scopeOrg(), `test_${status}`, "test", t.title);
    toast.success(status === "postponed" ? "Test postponed" : "Test cancelled", t.title);
    load();
  }
  async function reschedule(e: any) {
    e.preventDefault(); if (!reFor || !reDate) return; setBusy(true);
    const { error } = await supabase.from("tests").update({ test_date: reDate, status: "scheduled" }).eq("id", reFor.id);
    setBusy(false);
    if (error) { toast.error("Could not reschedule", error.message); return; }
    toast.success("Test rescheduled", `${reFor.title} → ${reDate}`);
    setReFor(null); load();
  }
  async function saveMarks() {
    const t = d.tests.find((x: any) => x.id === selTest); if (!t) return;
    const studs = d.students.filter((s: any) => s.class_id === t.class_id);
    const bad = studs.filter((s: any) => marks[s.id] !== "" && marks[s.id] != null && (Number(marks[s.id]) < 0 || Number(marks[s.id]) > Number(t.max_marks)));
    if (bad.length) { toast.error(`Marks out of range (0-${t.max_marks})`, `${bad.length} student(s) need fixing.`); return; }
    setBusy(true);
    const rows = studs.filter((s: any) => marks[s.id] !== "").map((s: any) => ({ organization_id: scopeOrg(), owner_id: ownerId(), test_id: selTest, student_id: s.id, marks_obtained: Number(marks[s.id]) }));
    const { error } = await supabase.from("marks").upsert(rows, { onConflict: "test_id,student_id" });
    if (error) { setBusy(false); toast.error("Could not save marks", error.message); return; }
    await supabase.from("tests").update({ status: "done" }).eq("id", selTest);
    setBusy(false);
    await audit(profile, scopeOrg(), "marks_entered", "test", t.title);
    toast.success("Marks saved", `${rows.length} students · ${t.title}`);
    load();
  }

  if (!d) return <Gate><Shell title="Tests"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const t = d.tests.find((x: any) => x.id === selTest);
  const studs = t ? d.students.filter((s: any) => s.class_id === t.class_id) : [];
  const statusBadge = (s: string) => s === "done" ? "badge ok" : s === "scheduled" ? "badge gold" : s === "postponed" ? "badge warn" : "badge bad";
  const openAdd = () => { setFerr(""); setOpen(true); };

  return <Gate><Shell title="Tests & marks" sub="Schedule, postpone, reschedule — tap a test to enter its marks.">
    <PageHeader icon={ClipboardList} title="Tests & marks" sub="Weekly, monthly, quiz, assignment, term and final — schedule in seconds, enter marks in one place."
      stats={[
        { icon: ClipboardList, label: "Tests", value: d.tests.length, sub: "total" },
        { icon: CalendarClock, label: "Scheduled", value: d.tests.filter((x: any) => x.status === "scheduled").length, sub: "upcoming" },
        { icon: FileCheck2, label: "Done", value: d.tests.filter((x: any) => x.status === "done").length, sub: "marks entered" },
        { icon: CircleCheck, label: "Marks rows", value: d.marks.length, sub: "students assessed" },
      ]}
      actions={canWrite ? <AddBtn onClick={openAdd}>New test</AddBtn> : null} />

    <div className="sec-head"><span className="sec-ico"><ClipboardList size={19} /></span><h2 style={{ margin: 0 }}>All tests</h2><span className="sp" /><span className="badge num">{d.tests.length}</span></div>
    {!d.tests.length ? <EmptyState icon={ClipboardList} title="No tests yet" text="Schedule the first test — pick a class, date and marks. Students' marks attach to it." actionLabel={canWrite ? "New test" : undefined} onAction={openAdd} />
      : <div className="card" style={{ padding: 6 }}>
        {d.tests.map((x: any) => <div key={x.id} className="row-item" style={selTest === x.id ? { background: "var(--teal-50)", borderRadius: 8 } : undefined}>
          <span style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flexWrap: "wrap" }}>
            <button className={selTest === x.id ? "btn small" : "btn small ghost"} onClick={() => setSelTest(x.id)}><b>{x.title}</b></button>
            <span className="badge gold">{x.test_type}</span>
            <span className="small muted">{d.classes.find((c: any) => c.id === x.class_id) ? <Link className="linkname" href={`/classes/${x.class_id}`}>{className(d.classes, x.class_id)}</Link> : className(d.classes, x.class_id)} · <span className="num">{String(x.test_date || "").slice(0, 10)}</span> · <span className="num">{x.max_marks} marks</span></span>
            <span className={statusBadge(x.status)}>{x.status}</span>
          </span>
          <span className="row noprint" style={{ flexWrap: "wrap" }}><button className="btn small ghost" onClick={() => setDrawerTest(x)}><Eye size={14} /> Details</button></span>{canWrite ? <span className="row noprint" style={{ flexWrap: "wrap" }}>
            <button className="btn small ghost" onClick={() => { setReFor(x); setReDate(String(x.test_date || "").slice(0, 10)); }}><CalendarDays size={14} /> Reschedule</button>
            <button className="btn small ghost" onClick={() => setStatus(x, "postponed")}><PauseCircle size={14} /> Postpone</button>
            <button className="btn small danger" onClick={() => setCancelFor(x)}><Ban size={14} /> Cancel</button>
          </span> : null}
        </div>)}
      </div>}

    {t ? <>
      <div className="sec-head"><span className="sec-ico gold"><FileCheck2 size={19} /></span><h2 style={{ margin: 0 }}>Marks — {t.title}</h2><span className="sp" /><span className="badge num">max {t.max_marks}</span><span className="badge warn num">pass {t.pass_marks}</span></div>
      {!studs.length ? <EmptyState icon={ClipboardList} title="No students in this class" text="Marks appear once students join the class." />
      : <>
        <div className="card noprint" style={{ padding: 6 }}>
          {studs.map((s: any) => { const val = marks[s.id] ?? ""; const passed = val !== "" && Number(val) >= Number(t.pass_marks); return (
            <div key={s.id} className="row-item">
              <span className="row" style={{ gap: 10, minWidth: 0 }}>
                <Avatar name={s.full_name} size={38} />
                <span style={{ minWidth: 0 }}><Link className="linkname" href={`/students/${s.id}`}><b>{s.full_name}</b></Link> {val !== "" ? (passed ? <span className="badge ok">Pass</span> : <span className="badge bad">Fail</span>) : null}
                  {s.parent_whatsapp ? <a className="btn small gold" style={{ marginLeft: 8 }} target="_blank" rel="noreferrer" href={waLink(s.parent_whatsapp, fillTemplate("Assalam-o-Alaikum, {parent}. {student} got {marks}/{max} in {test}. — {org}", { parent: s.parent_name || "", student: s.full_name, marks: val || "—", max: String(t.max_marks), test: t.title, org: org?.name || "" }))}><MessageCircle size={13} /> WhatsApp marks</a> : null}</span>
              </span>
              <input className="inp" style={{ maxWidth: 120 }} type="number" min={0} max={t.max_marks} value={val} onChange={(e) => setMarks({ ...marks, [s.id]: e.target.value })} placeholder={"/" + t.max_marks} aria-label={`Marks for ${s.full_name}`} />
            </div>); })}
        </div>
        {canWrite ? <div className="row" style={{ marginTop: 14 }}><button className="btn gold" onClick={saveMarks} disabled={busy}><Save size={16} />{busy ? "Saving…" : "Save marks"}</button><span className="small muted">Saving also marks the test done.</span></div> : null}
      </>} </> : null}

    {canWrite ? <FAB onClick={openAdd} label="New test" icon={SquarePlus} /> : null}

    <Modal open={open} onClose={() => setOpen(false)} title="New test" sub="Scheduled instantly — enter marks whenever you're ready." icon={SquarePlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={create} disabled={busy}><SquarePlus size={17} />{busy ? "Scheduling…" : "Schedule test"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={create}>
        <Field label="Title" icon={ClipboardList} required><input className="inp" required autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Weekly Test 2 — Maths" /></Field>
        <Field label="Type" icon={GraduationCap}>
          <ChipSelect value={f.test_type} onChange={(v) => setF({ ...f, test_type: v })} options={TYPES.map((x) => ({ value: x, label: x }))} />
        </Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Class" icon={ClipboardList}><select className="inp" value={f.class_id} onChange={(e) => setF({ ...f, class_id: e.target.value })}>{d.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}</select></Field>
          <Field label="Subject"><select className="inp" value={f.subject_id} onChange={(e) => setF({ ...f, subject_id: e.target.value })}><option value="">Any</option>{d.subjects.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        </div>
        <div className="grid g3" style={{ gap: 12 }}>
          <Field label="Date"><input className="inp" type="date" value={f.test_date} onChange={(e) => setF({ ...f, test_date: e.target.value })} /></Field>
          <Field label="Max marks" icon={Hash}><input className="inp" type="number" value={f.max_marks} onChange={(e) => setF({ ...f, max_marks: e.target.value })} /></Field>
          <Field label="Pass marks" icon={CircleCheck}><input className="inp" type="number" value={f.pass_marks} onChange={(e) => setF({ ...f, pass_marks: e.target.value })} /></Field>
        </div>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Modal open={!!reFor} onClose={() => setReFor(null)} title="Reschedule test" sub={reFor ? reFor.title : undefined} icon={CalendarDays} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setReFor(null)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={reschedule} disabled={busy}><CalendarDays size={17} />{busy ? "Saving…" : "Save new date"}</button></>}>
      <form onSubmit={reschedule}>
        <Field label="New date" required><input className="inp" type="date" required value={reDate} onChange={(e) => setReDate(e.target.value)} /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Confirm open={!!cancelFor} onClose={() => setCancelFor(null)} busy={cancelBusy} title="Cancel this test?" confirmLabel="Yes, cancel test"
      body={cancelFor ? `“${cancelFor.title}” will be marked cancelled. Marks already entered stay saved, and you can still see the test in history.` : undefined}
      onConfirm={async () => { if (!cancelFor) return; setCancelBusy(true); await setStatus(cancelFor, "cancelled"); setCancelBusy(false); setCancelFor(null); }} />
  
    <Drawer open={!!drawerTest} onClose={() => setDrawerTest(null)} title={drawerTest?.title || ""} sub={drawerTest ? `${drawerTest.test_type} · ${className(d.classes, drawerTest.class_id)}` : undefined} icon={ClipboardList}
      footer={<>{drawerTest ? <button className="btn gold" onClick={() => { setSelTest(drawerTest.id); setDrawerTest(null); }}><FileCheck2 size={15} /> Enter marks</button> : null}{drawerTest && canWrite ? <button className="btn ghost" onClick={() => { setReFor(drawerTest); setReDate(String(drawerTest.test_date || "").slice(0, 10)); setDrawerTest(null); }}><CalendarDays size={15} /> Reschedule</button> : null}<span style={{ flex: 1 }} /><Link className="btn ghost" href="/results">Result cards</Link></>}>
      {drawerTest ? (() => { const ms = d.marks.filter((m: any) => m.test_id === drawerTest.id); const av = ms.length && drawerTest.max_marks ? Math.round(ms.reduce((a: number, m: any) => a + Number(m.marks_obtained) / Number(drawerTest.max_marks) * 100, 0) / ms.length) : null; const passN = ms.filter((m: any) => Number(m.marks_obtained) >= Number(drawerTest.pass_marks)).length; return <div>
        <div className="grid g3">
          <div><div className="small muted">Date</div><b className="num">{String(drawerTest.test_date || "").slice(0, 10)}</b></div>
          <div><div className="small muted">Status</div><span className={statusBadge(drawerTest.status)}>{drawerTest.status}</span></div>
          <div><div className="small muted">Subject</div><b>{d.subjects.find((x: any) => x.id === drawerTest.subject_id)?.name || "—"}</b></div>
          <div><div className="small muted">Max / Pass</div><b className="num">{drawerTest.max_marks} / {drawerTest.pass_marks}</b></div>
          <div><div className="small muted">Marks entered</div><b className="num">{ms.length}</b></div>
          <div><div className="small muted">Passed</div><b className="num">{passN}{ms.length ? ` of ${ms.length}` : ""}</b></div>
          <div><div className="small muted">Class average</div><b className="num">{av !== null ? av + "%" : "—"}</b></div>
          <div><div className="small muted">Class</div><Link className="linkname" href={`/classes/${drawerTest.class_id}`}>{className(d.classes, drawerTest.class_id)}</Link></div>
        </div>
      </div>; })() : null}
    </Drawer>
</Shell></Gate>;
}
