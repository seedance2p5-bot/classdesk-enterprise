"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { classSuffix } from "@/lib/flex";
import { addDemoData, removeDemoData, demoStudentCount } from "@/lib/demo";
import { Modal, Confirm, Field, PageHeader, AddBtn, FAB, EmptyState, SkeletonCards, SkeletonHero, useToast } from "@/components/ui";
import { Building2, School, BookOpen, LayoutGrid, CircleCheck, UserRound, SquarePlus, Printer, CalendarCheck2, CalendarRange, Award, Receipt, Database, FileSpreadsheet, NotebookPen, Sparkles, ShieldCheck, CircleAlert, Users, PencilLine } from "lucide-react";

export default function Settings() {
  const { profile, org, scopeOrg, ownerId, refreshOrg, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [orgF, setOrgF] = useState<any>({ name: "", city: "", receipt_footer: "" });
  const [orgOpen, setOrgOpen] = useState(false); const [subjOpen, setSubjOpen] = useState(false); const [roomOpen, setRoomOpen] = useState(false); const [diaryOpen, setDiaryOpen] = useState(false);
  const [busy, setBusy] = useState(false); const [serr, setSerr] = useState(""); const [rerr, setRerr] = useState(""); const [derr, setDerr] = useState("");
  const [subj, setSubj] = useState(""); const [room, setRoom] = useState<any>({ name: "", capacity: 30 });
  const [diary, setDiary] = useState<any>({ class_id: "", title: "", body: "" });

  const reload = () => fetchAll(scopeOrg(), ownerId(), profile).then(setD);
  useEffect(() => { if (profile) { reload(); if (org) setOrgF({ name: org.name || "", city: org.city || "", receipt_footer: org.receipt_footer || "" }); } }, [profile, org?.id]); // eslint-disable-line

  async function saveOrg(e: any) {
    e.preventDefault(); setBusy(true);
    const { error } = await supabase.from("organizations").update(orgF).eq("id", org.id);
    setBusy(false);
    if (error) { toast.error("Could not save organisation", error.message); return; }
    await audit(profile, org.id, "org_settings_changed", "organization", orgF.name);
    toast.success("Organisation settings saved", "Receipt footer updated everywhere."); setOrgOpen(false);
    refreshOrg();
  }
  async function addSubj(e: any) {
    e.preventDefault(); setSerr("");
    if (!subj.trim()) { setSerr("Subject name is required."); return; }
    setBusy(true);
    const { error } = await supabase.from("subjects").insert({ organization_id: scopeOrg(), owner_id: ownerId(), name: subj.trim() });
    setBusy(false);
    if (error) { setSerr(error.message); toast.error("Could not add subject", error.message); return; }
    toast.success("Subject added", subj.trim());
    setSubj(""); setSubjOpen(false); reload();
  }
  async function addRoom(e: any) {
    e.preventDefault(); setRerr("");
    if (!room.name.trim()) { setRerr("Room name is required."); return; }
    setBusy(true);
    const { error } = await supabase.from("rooms").insert({ organization_id: scopeOrg(), owner_id: ownerId(), name: room.name.trim(), capacity: Number(room.capacity) });
    setBusy(false);
    if (error) { setRerr(error.message); toast.error("Could not add room", error.message); return; }
    toast.success("Room added", room.name.trim());
    setRoom({ name: "", capacity: 30 }); setRoomOpen(false); reload();
  }
  async function saveDiary(e: any) {
    e.preventDefault(); setDerr("");
    if (!diary.title.trim()) { setDerr("Diary title is required."); return; }
    setBusy(true);
    const { error } = await supabase.from("diary_entries").insert({ organization_id: scopeOrg(), owner_id: ownerId(), class_id: diary.class_id || null, title: diary.title.trim(), body: diary.body, entry_date: new Date().toISOString().slice(0, 10) });
    setBusy(false);
    if (error) { setDerr(error.message); toast.error("Could not save diary", error.message); return; }
    await audit(profile, scopeOrg(), "diary_broadcast", "class", diary.title);
    toast.success("Diary saved", diary.class_id ? `${d.classes.find((c: any) => c.id === diary.class_id)?.name || "Class"} diary updated` : "General diary saved");
    setDiary({ class_id: "", title: "", body: "" }); setDiaryOpen(false); reload();
  }

  if (!d) return <Gate><Shell title="Settings"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  return <Gate><Shell title="Settings & print centre" sub="Organisation, classes, subjects, rooms, imports, backup, print.">
    <PageHeader icon={Building2} title="Settings" sub="Organisation profile, classes, subjects, rooms, diary and print centre."
      stats={[
        { icon: School, label: "Classes", value: d.classes.length, sub: "sections" },
        { icon: BookOpen, label: "Subjects", value: d.subjects.length, sub: "in syllabus" },
        { icon: LayoutGrid, label: "Rooms", value: d.rooms.length, sub: "capacity tracked" },
        { icon: UserRound, label: "Students", value: d.students.length, sub: "records" },
      ]} />

    {org ? <div className="card lift"><div className="between"><span className="card-title" style={{ margin: 0 }}><Building2 size={19} /> Organisation profile</span>
      {canWrite ? <button className="btn small gold add-btn noprint" onClick={() => setOrgOpen(true)}><PencilLine size={15} /> Edit profile</button> : null}</div>
      <div className="grid g2" style={{ marginTop: 12 }}>
        <div><div className="small muted">Name</div><b>{org.name}</b></div>
        <div><div className="small muted">City</div><b>{org.city || "—"}</b></div>
      </div>
      <div style={{ marginTop: 8 }}><div className="small muted">Receipt footer</div><span className="small">{org.receipt_footer || "—"}</span></div>
    </div>
    : <div className="msgbar info"><UserRound size={18} /><span>Solo teacher: you have no organisation. Your own students/tests/fees are private to you.</span></div>}

    <div className="grid g2" style={{ marginTop: 16, alignItems: "start" }}>
      <div className="card lift">
        <div className="card-title"><School size={19} /> Classes</div>
        <p className="small muted" style={{ marginTop: 0 }}>Classes live on their own page now — create, browse and open any class there.</p>
        {d.classes.length ? <div className="row" style={{ flexWrap: "wrap" }}>{d.classes.slice(0, 12).map((c: any) => <Link key={c.id} className="badge" href={`/classes/${c.id}`}>{c.name}-{c.section}{classSuffix(c)}</Link>)}{d.classes.length > 12 ? <span className="small muted">+{d.classes.length - 12} more</span> : null}</div>
          : <p className="small muted">No classes yet.</p>}
        <div style={{ marginTop: 12 }}><Link className="btn gold" href="/classes"><SquarePlus size={16} /> Manage classes</Link></div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="card lift"><div className="between"><span className="card-title" style={{ margin: 0 }}><BookOpen size={19} /> Subjects</span>
          {canWrite ? <button className="btn small gold" onClick={() => { setSerr(""); setSubjOpen(true); }}><SquarePlus size={15} /> Add subject</button> : null}</div>
          {d.subjects.length ? <div className="row" style={{ marginTop: 10, flexWrap: "wrap" }}>{d.subjects.map((s: any) => <span key={s.id} className="badge">{s.name}</span>)}</div> : <p className="small muted" style={{ marginTop: 8 }}>No subjects yet.</p>}</div>
        <div className="card lift"><div className="between"><span className="card-title" style={{ margin: 0 }}><LayoutGrid size={19} /> Rooms</span>
          {canWrite ? <button className="btn small gold" onClick={() => { setRerr(""); setRoomOpen(true); }}><SquarePlus size={15} /> Add room</button> : null}</div>
          {d.rooms.length ? <div className="row" style={{ marginTop: 10, flexWrap: "wrap" }}>{d.rooms.map((r: any) => <span key={r.id} className="badge">{r.name} · {r.capacity}</span>)}</div> : <p className="small muted" style={{ marginTop: 8 }}>No rooms yet.</p>}</div>
      </div>
    </div>

    <DemoDataCard />

    <div className="sec-head"><span className="sec-ico"><Printer size={19} /></span><h2 style={{ margin: 0 }}>Print centre</h2></div>
    <div className="card row" style={{ flexWrap: "wrap" }}>
      <Link className="btn ghost" href="/attendance"><CalendarCheck2 size={15} /> Monthly register (print)</Link>
      <Link className="btn ghost" href="/timetable"><CalendarRange size={15} /> Timetable</Link>
      <Link className="btn ghost" href="/results"><Award size={15} /> Result cards</Link>
      <Link className="btn ghost" href="/fees"><Receipt size={15} /> Fee receipts</Link>
    </div>

    <div className="sec-head"><span className="sec-ico gold"><NotebookPen size={19} /></span><h2 style={{ margin: 0 }}>Diary broadcast (per class)</h2><span className="sp" />
      {canWrite ? <button className="btn small gold" onClick={() => { setDerr(""); setDiaryOpen(true); }}><NotebookPen size={15} /> New diary entry</button> : null}</div>
    <div className="card">
      {d.diary?.length ? d.diary.slice(0, 8).map((x: any) => <div key={x.id} className="row-item"><span><b>{x.title}</b> <span className="muted small">{x.class_id ? d.classes.find((c: any) => c.id === x.class_id)?.name || "" : "General"} · {String(x.entry_date || "").slice(0, 10)}</span><div className="small muted">{x.body}</div></span></div>)
        : <p className="muted small" style={{ margin: 0 }}>No diary entries yet. {canWrite ? <button className="linkbtn" onClick={() => { setDerr(""); setDiaryOpen(true); }}>Write the first →</button> : null}</p>}
    </div>

    <div className="sec-head"><span className="sec-ico"><Database size={19} /></span><h2 style={{ margin: 0 }}>Data</h2></div>
    <div className="card row" style={{ flexWrap: "wrap" }}>
      <Link className="btn ghost" href="/students"><FileSpreadsheet size={15} /> Import / export students CSV</Link>
      <Link className="btn ghost" href="/reports"><Database size={15} /> Export & backup JSON</Link>
    </div>
    <p className="muted small" style={{ marginTop: 12 }}>PWA: on phone browser use “Add to Home screen”. App works as installed app shell.</p>

    <Modal open={subjOpen} onClose={() => setSubjOpen(false)} title="Add subject" icon={BookOpen} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setSubjOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addSubj} disabled={busy}><SquarePlus size={17} />{busy ? "Adding…" : "Add subject"}</button></>}>
      {serr ? <div className="msgbar err"><CircleAlert size={17} /><span>{serr}</span></div> : null}
      <form onSubmit={addSubj}><Field label="Subject name" icon={BookOpen} required><input className="inp" required autoFocus value={subj} onChange={(e) => setSubj(e.target.value)} placeholder="e.g. Chemistry" /></Field><button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} /></form>
    </Modal>

    <Modal open={roomOpen} onClose={() => setRoomOpen(false)} title="Add room" icon={LayoutGrid} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setRoomOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addRoom} disabled={busy}><SquarePlus size={17} />{busy ? "Adding…" : "Add room"}</button></>}>
      {rerr ? <div className="msgbar err"><CircleAlert size={17} /><span>{rerr}</span></div> : null}
      <form onSubmit={addRoom}>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Room name" icon={LayoutGrid} required><input className="inp" required autoFocus value={room.name} onChange={(e) => setRoom({ ...room, name: e.target.value })} placeholder="Room 3" /></Field>
          <Field label="Capacity"><input className="inp" type="number" value={room.capacity} onChange={(e) => setRoom({ ...room, capacity: e.target.value })} /></Field>
        </div>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Modal open={diaryOpen} onClose={() => setDiaryOpen(false)} title="Diary broadcast" sub="Parents see this class's diary on their link." icon={NotebookPen} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setDiaryOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={saveDiary} disabled={busy}><NotebookPen size={17} />{busy ? "Saving…" : "Save diary"}</button></>}>
      {derr ? <div className="msgbar err"><CircleAlert size={17} /><span>{derr}</span></div> : null}
      <form onSubmit={saveDiary}>
        <Field label="Class" icon={School} hint="Leave as All / general to broadcast everywhere."><select className="inp" value={diary.class_id} onChange={(e) => setDiary({ ...diary, class_id: e.target.value })}><option value="">All / general</option>{d.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}</select></Field>
        <Field label="Title" required><input className="inp" required autoFocus value={diary.title} onChange={(e) => setDiary({ ...diary, title: e.target.value })} placeholder="e.g. Homework — Maths ch. 4" /></Field>
        <Field label="Body"><textarea className="inp" rows={3} value={diary.body} onChange={(e) => setDiary({ ...diary, body: e.target.value })} placeholder="What students should do / bring…" /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  
    <Modal open={orgOpen} onClose={() => setOrgOpen(false)} title="Edit organisation profile" icon={Building2} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setOrgOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={saveOrg} disabled={busy}><CircleCheck size={17} />{busy ? "Saving…" : "Save profile"}</button></>}>
      <form onSubmit={saveOrg}>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Name" icon={Building2} required><input className="inp" required autoFocus value={orgF.name} onChange={(e) => setOrgF({ ...orgF, name: e.target.value })} /></Field>
          <Field label="City"><input className="inp" value={orgF.city} onChange={(e) => setOrgF({ ...orgF, city: e.target.value })} /></Field>
        </div>
        <Field label="Receipt footer" hint="Printed at the bottom of every fee receipt."><input className="inp" value={orgF.receipt_footer} onChange={(e) => setOrgF({ ...orgF, receipt_footer: e.target.value })} /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
</Shell></Gate>;
}

function DemoDataCard() {
  const { profile, scopeOrg, ownerId } = useApp();
  const toast = useToast();
  const [n, setN] = useState<number | null>(null);
  const [busy, setBusy] = useState(false); const [confirmOpen, setConfirmOpen] = useState(false);
  const load = () => demoStudentCount(scopeOrg(), ownerId()).then(setN);
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line
  if (profile?.role === "sub_super_admin") return null;
  return <div className="card lift" style={{ marginTop: 20 }}>
    <div className="card-title"><Sparkles size={19} /> Demo data (inject / remove)</div>
    <p className="small muted" style={{ marginTop: 0 }}>Demo rows are tagged <code>is_demo</code>. Adding creates SAMPLE classes/students/attendance/tests/fees. Removing deletes <b>only</b> demo rows — your real students never change. Demo students now: <b className="num">{n === null ? "…" : n}</b></p>
    <div className="row" style={{ flexWrap: "wrap" }}>
      <button className="btn gold" disabled={busy} onClick={async () => { setBusy(true); const r = await addDemoData(scopeOrg(), ownerId()); setBusy(false); toast.success("Demo data added", r.msg); load(); }}><Sparkles size={15} /> Add Demo Data</button>
      <button className="btn danger" disabled={busy || !n} onClick={() => setConfirmOpen(true)}>Remove Demo Data</button>
    </div>
    <Confirm open={confirmOpen} onClose={() => setConfirmOpen(false)} busy={busy} title="Remove ALL demo data?" confirmLabel="Yes, remove demo only"
      body="This deletes only demo-tagged rows in this organisation. Your real data stays untouched — this cannot be undone."
      onConfirm={async () => { setBusy(true); try { const r = await removeDemoData(scopeOrg(), ownerId()); toast.success("Demo data removed", r.msg); } catch (e: any) { toast.error("Could not remove demo data", e.message); } setBusy(false); setConfirmOpen(false); load(); }} />
  </div>;
}
