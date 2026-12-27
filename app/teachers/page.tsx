"use client";
import { useEffect, useState } from "react";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { ROLES } from "@/lib/roles";
import { Modal, Field, ChipSelect, PageHeader, AddBtn, FAB, EntityCard, EmptyState, SkeletonCards, SkeletonHero, Toolbar, useToast } from "@/components/ui";
import { GraduationCap, UserPlus, Search, Mail, CircleAlert, CalendarRange, Users, School, Phone, KeyRound, Copy, Check } from "lucide-react";
import { MODULES } from "@/lib/perms";

export default function Teachers() {
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");
  const [f, setF] = useState<any>({ full_name: "", email: "", mobile: "", password: "", class_id: "", subject_id: "", incharge: false });
  const [created, setCreated] = useState<any>(null); const [copied, setCopied] = useState(false);
  const [permFor, setPermFor] = useState<any>(null); const [permCells, setPermCells] = useState<Record<string, string>>({}); const [permBusy, setPermBusy] = useState(false);
  const TEACHER_DEFAULTS: Record<string, string> = { students: "view", teachers: "view", classes: "view", attendance: "edit", tests: "edit", results: "view", fees: "off", admissions: "off", hr: "off", payroll: "off", library: "view", transport: "off", whatsapp: "edit", notices: "view", timetable: "view", diary: "edit", reports: "off", settings: "off", audit: "off", billing: "off", permissions: "off" };
  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then(setD);
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  async function add(e: any) {
    e.preventDefault(); setFerr("");
    if (!f.full_name.trim()) { setFerr("Full name is required."); return; }
    const email = f.email.trim().toLowerCase();
    const mobile = f.mobile.trim();
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setFerr("Enter a valid email, or leave it blank."); return; }
    if (mobile && mobile.replace(/\D/g, "").length < 10) { setFerr("Enter a full mobile number (e.g. 0300 1234567), or leave it blank."); return; }
    if (!email && !mobile) { setFerr("Add at least an email or a mobile number — the teacher logs in with it."); return; }
    if (f.incharge && !f.class_id) { setFerr("Pick the class first — in-charge applies to that class."); return; }
    setBusy(true);
    const { data: res, error } = await supabase.functions.invoke("create-teacher", { body: { full_name: f.full_name.trim(), email, mobile, password: f.password.trim() || undefined, organization_id: scopeOrg(), assignments: f.class_id ? [{ class_id: f.class_id, subject_id: f.subject_id || null }] : [], incharge_class_id: f.incharge && f.class_id ? f.class_id : null } });
    setBusy(false);
    if (error || !res?.id) {
      let msg = error?.message || "Could not create the login.";
      try { const j = await (error as any)?.context?.clone?.().json?.(); if (j?.error) msg = j.error; } catch {}
      setFerr(msg); toast.error("Could not add teacher", msg); return;
    }
    setCreated({ name: f.full_name.trim(), email: res.email, temp_password: res.temp_password, mobile, provided_password: f.password.trim() || null });
    setF({ full_name: "", email: "", mobile: "", password: "", class_id: "", subject_id: "", incharge: false });
    setOpen(false); load();
  }
  async function openPerms(t: any) {
    setPermFor(t); setPermBusy(true);
    const cells: Record<string, string> = { ...TEACHER_DEFAULTS };
    try {
      const { data: gs } = await supabase.from("perm_grants").select("*").eq("organization_id", scopeOrg()).eq("subject_type", "user").eq("subject_id", t.id);
      (gs || []).forEach((g: any) => {
        if (g.effect === "deny" && g.action === "view") cells[g.module] = "off";
        else if (g.effect !== "deny") { if (g.action === "view") cells[g.module] = cells[g.module] === "edit" ? "edit" : "view"; if (g.action === "create" || g.action === "edit") cells[g.module] = "edit"; }
      });
    } catch {}
    setPermCells(cells); setPermBusy(false);
  }
  async function savePerms(reset = false) {
    if (!permFor) return; setPermBusy(true);
    const org = scopeOrg();
    await supabase.from("perm_grants").delete().eq("organization_id", org).eq("subject_type", "user").eq("subject_id", permFor.id);
    if (!reset) {
      const rows: any[] = [];
      MODULES.forEach((m) => { const lvl = permCells[m.id] || "off"; if (lvl === "off") return;
        (lvl === "view" ? ["view"] : ["view", "create", "edit"].filter((a) => m.actions.includes(a))).forEach((a) => rows.push({ organization_id: org, subject_type: "user", subject_id: permFor.id, module: m.id, action: a, scope: "own", effect: "grant", expires_at: null, granted_by: profile?.id }));
      });
      if (rows.length) { const { error } = await supabase.from("perm_grants").insert(rows); if (error) { setPermBusy(false); toast.error("Could not save permissions", error.message); return; } }
    }
    setPermBusy(false);
    await audit(profile, org, reset ? "teacher_permissions_reset" : "teacher_permissions_changed", "teacher", permFor.full_name);
    toast.success(reset ? "Permissions reset" : "Permissions saved", permFor.full_name + (reset ? " is back on teacher defaults." : " — updated for this teacher only."));
    setPermFor(null); load();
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
          return <EntityCard key={t.id} href={`/teachers/${t.id}`} name={t.full_name} index={i} actions={canWrite ? <button className="btn small ghost" onClick={(e) => { e.preventDefault(); openPerms(t); }} aria-label={`Permissions for ${t.full_name}`}><KeyRound size={14} /> Permissions</button> : undefined}
            title={<>{t.full_name}</>}
            meta={<>{ROLES[t.role]?.label || t.role}{subs.length ? ` · ${subs.join(", ")}` : ""}{t.email ? ` · ${t.email}` : ""}</>}
            badges={<><span className="badge">{t.campus_pref && t.campus_pref !== "all" ? `${t.campus_pref} campus view` : "all campuses"}</span>{t.is_active === false ? <span className="badge bad">inactive</span> : null}</>}
            stats={[{ label: "Classes", value: myClasses.length }, { label: "Students", value: studs }, { label: "Today", value: lecToday ? `${lecToday} lec` : "—" }]} />;
        })}
      </div>}

    {canWrite ? <FAB onClick={openAdd} label="Add teacher" icon={UserPlus} /> : null}

    <Modal open={open} onClose={() => setOpen(false)} title="Add teacher" sub="Creates a real sign-in account right away — the teacher can log in with email or mobile + password. Sensible teacher permissions apply automatically; fine-tune later from the Permissions button on the card." icon={UserPlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={add} disabled={busy}><UserPlus size={17} />{busy ? "Adding…" : "Add teacher"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={add}>
        <Field label="Full name" icon={GraduationCap} required><input className="inp" required autoFocus value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} placeholder="e.g. Muhammad Ahmad" /></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Mobile number" icon={Phone} hint="The teacher can log in with this number + password."><input className="inp" type="tel" value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} placeholder="0300 1234567" /></Field>
          <Field label="Email (optional)" icon={Mail} hint="Leave blank if mobile is enough — they can log in with either."><input className="inp" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="teacher@school.edu" /></Field>
        </div>
        <Field label="Password (optional)" icon={KeyRound} hint="Leave blank and we'll generate one — shown once after creating, to hand to the teacher."><input className="inp" type="text" autoComplete="off" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="Set a password now, or leave blank" /></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="First class (optional)" icon={School}>
            <select className="inp" value={f.class_id} onChange={(e) => setF({ ...f, class_id: e.target.value })}><option value="">Assign later</option>{d.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section}</option>)}</select>
          </Field>
          <Field label="Subject (optional)">
            <select className="inp" value={f.subject_id} onChange={(e) => setF({ ...f, subject_id: e.target.value })}><option value="">Any / in-charge</option>{d.subjects.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          </Field>
        </div>
        <label className="row" style={{ gap: 10, cursor: "pointer", marginTop: 4 }}>
          <input type="checkbox" checked={!!f.incharge} onChange={(e) => setF({ ...f, incharge: e.target.checked })} style={{ width: 18, height: 18 }} />
          <span className="small"><b>Class in-charge</b> of the selected class — sees the full register (all periods, who marked, when, reasons) and approves attendance requests.</span>
        </label>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Modal open={!!created} onClose={() => setCreated(null)} title="Teacher login created" sub={created ? `${created.name} can log in right now.` : ""} icon={Check}
      footer={<><button className="btn gold" onClick={() => setCreated(null)}>Done</button></>}>
      {created ? <>
        <p className="small">Hand these to the teacher. They can log in at <b>classdesk-enterprise.vercel.app</b> with <b>email or mobile number</b> + password — and change the password anytime from their avatar menu.</p>
        <Field label="Login"><input className="inp" readOnly value={created.email} onFocus={(e) => e.target.select()} /></Field>
        {created.mobile ? <Field label="Or login with mobile"><input className="inp" readOnly value={created.mobile} onFocus={(e) => e.target.select()} /></Field> : null}
        <Field label={created.temp_password ? "Generated password (shown once — copy it now)" : "Password (the one you set)"}>
          <div className="row" style={{ gap: 8 }}>
            <input className="inp" style={{ flex: 1 }} readOnly value={created.temp_password || created.provided_password || "••••••"} onFocus={(e) => e.target.select()} />
            <button type="button" className="btn small" onClick={async () => { try { await navigator.clipboard.writeText(created.temp_password || ""); setCopied(true); setTimeout(() => setCopied(false), 1600); toast.success("Password copied"); } catch { toast.error("Copy failed", "Select the password and copy manually."); } }}><Copy size={15} />{copied ? "Copied" : "Copy"}</button>
          </div>
        </Field>
      </> : null}
    </Modal>

    <Modal open={!!permFor} onClose={() => setPermFor(null)} title={permFor ? `Permissions — ${permFor.full_name}` : "Permissions"} sub="Simple per-teacher switches. Untouched = sensible teacher defaults (no fees, own classes). Changes apply to this teacher only, instantly." icon={KeyRound} locked={permBusy}
      footer={<><button className="btn ghost" onClick={() => savePerms(true)} disabled={permBusy}>Reset to teacher defaults</button><span style={{ flex: 1 }} /><button className="btn ghost" onClick={() => setPermFor(null)} disabled={permBusy}>Cancel</button><button className="btn gold" onClick={() => savePerms(false)} disabled={permBusy}><KeyRound size={16} />{permBusy ? "Saving…" : "Save permissions"}</button></>}>
      {permBusy && !Object.keys(permCells).length ? <p className="small muted">Loading…</p> : MODULES.map((m) => (
        <div key={m.id} className="row" style={{ justifyContent: "space-between", gap: 10, padding: "5px 0", borderBottom: "1px solid var(--line)" }}>
          <span className="small"><b>{m.label}</b></span>
          <span className="row" style={{ gap: 4 }}>
            {(["off", "view", "edit"] as const).map((lvl) => <button key={lvl} type="button" className={(permCells[m.id] || "off") === lvl ? "pill on" : "pill"} onClick={() => setPermCells({ ...permCells, [m.id]: lvl })}>{lvl === "off" ? "Off" : lvl === "view" ? "View" : "Edit"}</button>)}
          </span>
        </div>))}
      <p className="small muted" style={{ marginTop: 8 }}>Full fine-grained control (every action, scope and expiry) stays on the Permissions page.</p>
    </Modal>
  </Shell></Gate>;
}
