"use client";
import { useEffect, useState } from "react";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { ROLES } from "@/lib/roles";
import { Modal, Field, ChipSelect, PageHeader, AddBtn, FAB, EntityCard, EmptyState, SkeletonCards, SkeletonHero, Toolbar, useToast } from "@/components/ui";
import { GraduationCap, UserPlus, Search, Mail, CircleAlert, CalendarRange, Users, School } from "lucide-react";

export default function Teachers() {
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");
  const [f, setF] = useState<any>({ full_name: "", email: "", campus_pref: "all", class_id: "", subject_id: "" });
  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then(setD);
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  async function add(e: any) {
    e.preventDefault(); setFerr("");
    if (!f.full_name.trim()) { setFerr("Full name is required."); return; }
    const email = f.email.trim().toLowerCase();
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setFerr("Enter a valid email, or leave it blank."); return; }
    setBusy(true);
    const { data, error } = await supabase.from("profiles").insert({ full_name: f.full_name.trim(), email: email || `${f.full_name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ".")}@${scopeOrg() ? "school" : "solo"}.classdesk`, role: "teacher", level: 50, organization_id: scopeOrg(), campus_pref: f.campus_pref, is_test: false, is_active: true }).select().single();
    if (error) { setBusy(false); setFerr(error.message); toast.error("Could not add teacher", error.message); return; }
    if (f.class_id) {
      const { error: aErr } = await supabase.from("teacher_assignments").insert({ organization_id: scopeOrg(), owner_id: ownerId(), teacher_id: data.id, class_id: f.class_id, subject_id: f.subject_id || null });
      if (aErr) { setBusy(false); setFerr("Teacher added, but assignment failed: " + aErr.message); load(); return; }
    }
    setBusy(false);
    await audit(profile, scopeOrg(), "teacher_added", "teacher", data.full_name);
    toast.success("Teacher added", data.full_name + (f.class_id ? " — assigned to class" : ""));
    setF({ full_name: "", email: "", campus_pref: "all", class_id: "", subject_id: "" });
    setOpen(false); load();
  }

  if (!d) return <Gate><Shell title="Teachers"><SkeletonHero /><SkeletonCards count={6} /></Shell></Gate>;
  const teachers = d.profiles.filter((p: any) => p.role === "teacher");
  const list = teachers.filter((t: any) => !q || `${t.full_name} ${t.email || ""}`.toLowerCase().includes(q.toLowerCase()));
  const dow = new Date().getDay() || 7;
  const lecturesToday = d.slots.filter((s: any) => s.day_of_week === dow).length;
  const openAdd = () => { setFerr(""); setOpen(true); };

  return <Gate><Shell title="Teachers" sub="Tap a teacher to open their timetable and classes.">
    <PageHeader icon={GraduationCap} title="Teachers" sub="Every teacher account — classes, lectures and students, one tap away."
      stats={[
        { icon: GraduationCap, label: "Teachers", value: teachers.length, sub: "accounts" },
        { icon: School, label: "Classes covered", value: new Set(d.assignments.map((a: any) => a.class_id)).size, sub: "with assignments" },
        { icon: CalendarRange, label: "Lectures today", value: lecturesToday, sub: "all teachers" },
      ]}
      actions={canWrite ? <AddBtn onClick={openAdd}>Add teacher</AddBtn> : null} />

    <Toolbar>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="search-wrap"><Search size={16} /><input className="inp" placeholder="Search teacher name or email…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search teachers" /></span>
        <span className="small muted">{list.length} teacher(s)</span>
      </div>
    </Toolbar>

    {!teachers.length ? <EmptyState icon={GraduationCap} title="No teachers yet" text="Add a teacher profile, then assign classes from the Timetable or right here." actionLabel={canWrite ? "Add teacher" : undefined} onAction={openAdd} />
      : !list.length ? <EmptyState icon={Search} title="No teacher matches" text="Try a different name or email." actionLabel="Clear search" onAction={() => setQ("")} />
      : <div className="grid g3" style={{ marginTop: 6 }}>
        {list.map((t: any, i: number) => {
          const myClasses = [...new Set([...d.assignments.filter((a: any) => a.teacher_id === t.id).map((a: any) => a.class_id), ...d.slots.filter((s: any) => s.teacher_id === t.id).map((s: any) => s.class_id)])];
          const subs = [...new Set(d.assignments.filter((a: any) => a.teacher_id === t.id).map((a: any) => d.subjects.find((x: any) => x.id === a.subject_id)?.name).filter(Boolean))];
          const studs = d.students.filter((s: any) => myClasses.includes(s.class_id)).length;
          const lecToday = d.slots.filter((s: any) => s.teacher_id === t.id && s.day_of_week === dow).length;
          return <EntityCard key={t.id} href={`/teachers/${t.id}`} name={t.full_name} index={i}
            title={<>{t.full_name} {t.is_test ? <span className="badge gold">TEST</span> : null}</>}
            meta={<>{ROLES[t.role]?.label || t.role}{subs.length ? ` · ${subs.join(", ")}` : ""}{t.email ? ` · ${t.email}` : ""}</>}
            badges={<><span className="badge">{t.campus_pref && t.campus_pref !== "all" ? `${t.campus_pref} campus view` : "all campuses"}</span>{t.is_active === false ? <span className="badge bad">inactive</span> : null}</>}
            stats={[{ label: "Classes", value: myClasses.length }, { label: "Students", value: studs }, { label: "Today", value: lecToday ? `${lecToday} lec` : "—" }]} />;
        })}
      </div>}

    {canWrite ? <FAB onClick={openAdd} label="Add teacher" icon={UserPlus} /> : null}

    <Modal open={open} onClose={() => setOpen(false)} title="Add teacher" sub="Creates the teacher profile. Super Admin creates the sign-in account; assignments work right away." icon={UserPlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={add} disabled={busy}><UserPlus size={17} />{busy ? "Adding…" : "Add teacher"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={add}>
        <Field label="Full name" icon={GraduationCap} required><input className="inp" required autoFocus value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} placeholder="e.g. Muhammad Ahmad" /></Field>
        <Field label="Email (for the future sign-in)" icon={Mail} hint="Leave blank and we'll suggest one from the name. Must be unique."><input className="inp" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="teacher@school.edu" /></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="First class (optional)" icon={School}>
            <select className="inp" value={f.class_id} onChange={(e) => setF({ ...f, class_id: e.target.value })}><option value="">Assign later</option>{d.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section}</option>)}</select>
          </Field>
          <Field label="Subject (optional)">
            <select className="inp" value={f.subject_id} onChange={(e) => setF({ ...f, subject_id: e.target.value })}><option value="">Any / in-charge</option>{d.subjects.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          </Field>
        </div>
        <Field label="Campus view preference" hint="What this teacher sees by default. Never locks data.">
          <ChipSelect value={f.campus_pref} onChange={(v) => setF({ ...f, campus_pref: v })} options={[{ value: "all", label: "All campuses" }, { value: "boys", label: "Boys only" }, { value: "girls", label: "Girls only" }]} />
        </Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  </Shell></Gate>;
}
