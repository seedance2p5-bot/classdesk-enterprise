"use client";
import { useEffect, useMemo, useState } from "react";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll, fmtRs } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { classMode, modeLabel } from "@/lib/flex";
import { Modal, Field, ChipSelect, PageHeader, AddBtn, FAB, EntityCard, EmptyState, SkeletonCards, SkeletonHero, Toolbar, useToast } from "@/components/ui";
import { School, Users, Search, SquarePlus, UserPlus, CircleAlert, DoorOpen, Layers } from "lucide-react";

export default function Classes() {
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [q, setQ] = useState(""); const [camp, setCamp] = useState("");
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");
  const [f, setF] = useState<any>({ name: "", section: "", room: "", gender_mode: "mixed", campus: "" });
  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then(setD);
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  const monthKey = new Date().toISOString().slice(0, 7);
  const paidSet = useMemo(() => new Set((d?.fees || []).filter((x: any) => x.month_label === monthKey && Number(x.amount || 0) > 0).map((x: any) => x.student_id)), [d, monthKey]);

  async function add(e: any) {
    e.preventDefault(); setFerr("");
    if (!f.name.trim()) { setFerr("Class name is required."); return; }
    setBusy(true);
    const { data, error } = await supabase.from("classes").insert({ organization_id: scopeOrg(), owner_id: ownerId(), name: f.name.trim(), section: f.section, room: f.room, gender_mode: f.gender_mode, campus: f.campus }).select().single();
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not add class", error.message); return; }
    await audit(profile, scopeOrg(), "class_added", "class", data.name + " " + (data.section || ""));
    toast.success("Class added", `${data.name} ${data.section || ""}`.trim());
    setF({ name: "", section: "", room: "", gender_mode: "mixed", campus: "" });
    setOpen(false); load();
  }

  if (!d) return <Gate><Shell title="Classes"><SkeletonHero /><SkeletonCards count={6} /></Shell></Gate>;
  const list = d.classes.filter((c: any) => (!q || `${c.name} ${c.section || ""} ${c.room || ""}`.toLowerCase().includes(q.toLowerCase())) && (!camp || (camp === "merged" ? !c.campus : c.campus === camp)));
  const feePct = (cid: string) => { const studs = d.students.filter((s: any) => s.class_id === cid); return studs.length ? Math.round((studs.filter((s: any) => paidSet.has(s.id)).length / studs.length) * 100) : null; };
  const teacherCount = (cid: string) => new Set(d.assignments.filter((a: any) => a.class_id === cid).map((a: any) => a.teacher_id)).size;
  const openAdd = () => { setFerr(""); setOpen(true); };

  return <Gate><Shell title="Classes" sub="Tap a class card to open its register, timetable and tests.">
    <PageHeader icon={School} title="Classes" sub="Every class and section in your organisation — registers, fees and timetables live inside."
      stats={[
        { icon: School, label: "Classes", value: d.classes.length, sub: `${d.classes.filter((c: any) => classMode(c) === "boys").length} boys · ${d.classes.filter((c: any) => classMode(c) === "girls").length} girls · ${d.classes.filter((c: any) => classMode(c) === "mixed").length} mixed` },
        { icon: Users, label: "Students", value: d.students.length, sub: "across all classes" },
        { icon: Layers, label: "Subjects", value: d.subjects.length, sub: "in timetable" },
      ]}
      actions={canWrite ? <AddBtn onClick={openAdd}>Add class</AddBtn> : null} />

    <Toolbar>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="search-wrap"><Search size={16} /><input className="inp" placeholder="Search class, section, room…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search classes" /></span>
        <ChipSelect value={camp} onChange={setCamp} ariaLabel="Campus filter" options={[{ value: "", label: "All campuses" }, { value: "boys", label: "Boys" }, { value: "girls", label: "Girls" }, { value: "merged", label: "Merged" }]} />
        <span className="small muted">{list.length} class(es)</span>
      </div>
    </Toolbar>

    {!d.classes.length ? <EmptyState icon={School} title="No classes yet" text="Create your first class — name, section and room. Students, timetable and tests attach to it." actionLabel={canWrite ? "Add class" : undefined} onAction={openAdd} />
      : !list.length ? <EmptyState icon={Search} title="No class matches" text="Try a different search or campus filter." actionLabel="Clear filters" onAction={() => { setQ(""); setCamp(""); }} />
      : <div className="grid g3" style={{ marginTop: 6 }}>
        {list.map((c: any, i: number) => { const n = d.students.filter((s: any) => s.class_id === c.id).length; const fp = feePct(c.id); return (
          <EntityCard key={c.id} href={`/classes/${c.id}`} name={`${c.name} ${c.section || ""}`} index={i}
            title={<>{c.name} {c.section ? `· ${c.section}` : ""}</>}
            meta={<>{c.campus ? `${c.campus} campus` : "single / merged campus"}{c.room ? ` · ${c.room}` : ""}{c.batch ? ` · ${c.batch}` : ""}</>}
            badges={<><span className="badge">{modeLabel(classMode(c))}</span>{c.campus ? <span className="badge gold">{c.campus} campus</span> : null}</>}
            stats={[{ label: "Students", value: n }, { label: "Teachers", value: teacherCount(c.id) }, ...(fp !== null ? [{ label: "Fee paid", value: fp + "%", tone: fp >= 80 ? undefined : fp >= 50 ? "warn" : "bad" } as any] : [])]} />
        ); })}
      </div>}

    {canWrite ? <FAB onClick={openAdd} label="Add class" icon={SquarePlus} /> : null}

    <Modal open={open} onClose={() => setOpen(false)} title="Add class" sub="Students, timetable lectures and tests attach to this class." icon={SquarePlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={add} disabled={busy}><SquarePlus size={17} />{busy ? "Adding…" : "Add class"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={add}>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Class name" icon={School} required><input className="inp" required autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Class 9" /></Field>
          <Field label="Section" icon={Layers}><input className="inp" value={f.section} onChange={(e) => setF({ ...f, section: e.target.value })} placeholder="e.g. A" /></Field>
        </div>
        <Field label="Room" icon={DoorOpen}><input className="inp" value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} placeholder="e.g. Room 3 (optional)" /></Field>
        <Field label="Class type" hint="Boys/Girls is only a roster filter — Mixed shows everyone. Change anytime from the class page.">
          <ChipSelect value={f.gender_mode} onChange={(v) => setF({ ...f, gender_mode: v })} options={[{ value: "mixed", label: "Mixed" }, { value: "boys", label: "♂ Boys class" }, { value: "girls", label: "♀ Girls class" }]} />
        </Field>
        <Field label="Campus (optional)" hint="Leave unset for a single/merged campus.">
          <ChipSelect value={f.campus} onChange={(v) => setF({ ...f, campus: v })} options={[{ value: "", label: "Merged" }, { value: "boys", label: "Boys campus" }, { value: "girls", label: "Girls campus" }]} />
        </Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  </Shell></Gate>;
}
