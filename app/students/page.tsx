"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll, className, fmtRs } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { downloadCSV } from "@/lib/csv";
import { canAddGender, classSuffix, classMode, modeLabel, genderBadge } from "@/lib/flex";
import { Modal, Field, ChipSelect, PageHeader, AddBtn, FAB, EntityCard, EmptyState, SkeletonCards, SkeletonHero, Toolbar, IconAction, useToast } from "@/components/ui";
import { Users, UserPlus, Search, School, Phone, MessageCircle, Wallet, Download, Upload, LayoutGrid, List as ListIcon, Columns3, ClipboardList, CalendarCheck2, CircleAlert } from "lucide-react";

const waDigits = (w: string) => { const d = (w || "").replace(/\D/g, ""); return d.startsWith("0") ? "92" + d.slice(1) : d; };

export default function Students() {
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [q, setQ] = useState(""); const [cls, setCls] = useState(""); const [gf, setGf] = useState("");
  const [view, setView] = useState<"list" | "cards" | "board">("cards");
  const [open, setOpen] = useState(false); const [impOpen, setImpOpen] = useState(false);
  const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");
  const [f, setF] = useState<any>({ full_name: "", parent_name: "", parent_whatsapp: "", monthly_fee: 3000, class_id: "", gender: "" });
  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then(setD);
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  const monthKey = new Date().toISOString().slice(0, 7);
  const todayKey = new Date().toISOString().slice(0, 10);
  const paidSet = useMemo(() => new Set((d?.fees || []).filter((x: any) => x.month_label === monthKey && Number(x.amount || 0) > 0).map((x: any) => x.student_id)), [d, monthKey]);
  const attByStudent = useMemo(() => { const m = new Map<string, number[]>(); (d?.attendance || []).forEach((a: any) => { const cur = m.get(a.student_id) || [0, 0]; cur[1]++; if (a.status === "present" || a.status === "late") cur[0]++; m.set(a.student_id, cur); }); return m; }, [d]);
  const attPct = (id: string) => { const a = attByStudent.get(id); return a && a[1] ? Math.round((a[0] / a[1]) * 100) : null; };

  async function add(e: any) {
    e.preventDefault(); setFerr("");
    const selCls = d?.classes.find((x: any) => x.id === f.class_id);
    if (selCls) { const chk = canAddGender(f.gender, selCls); if (!chk.ok) { setFerr(chk.msg); toast.error("Gender doesn't fit this class", chk.msg); return; } }
    if (!f.full_name.trim()) { setFerr("Full name is required."); return; }
    setBusy(true);
    const payload: any = { full_name: f.full_name.trim(), parent_name: f.parent_name, parent_whatsapp: f.parent_whatsapp, monthly_fee: Number(f.monthly_fee) || 0, gender: f.gender || "", campus: selCls?.campus || "", class_id: f.class_id || null, organization_id: scopeOrg(), owner_id: ownerId(), is_sample: true };
    const { data, error } = await supabase.from("students").insert(payload).select().single();
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not add student", error.message); return; }
    if (data.class_id) { const c = d.classes.find((x: any) => x.id === data.class_id); await supabase.from("class_history").insert({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: data.id, class_name: c ? c.name : "", from_date: new Date().toISOString().slice(0, 10) }); }
    await audit(profile, scopeOrg(), "student_added", "student", data.full_name);
    toast.success("Student added", data.full_name);
    setF({ full_name: "", parent_name: "", parent_whatsapp: "", monthly_fee: 3000, class_id: "", gender: "" });
    setOpen(false); load();
  }

  async function importCSV(e: any) {
    const file = e.target.files?.[0]; if (!file || !d) return;
    const text = await file.text(); const lines = text.trim().split("\n");
    const head = lines[0].split(",").map((x: string) => x.trim());
    let ok = 0; const skipped: string[] = [];
    for (const line of lines.slice(1)) {
      const vals = line.split(","); const obj: any = {}; head.forEach((h: string, i: number) => (obj[h] = (vals[i] || "").trim()));
      if (!obj.full_name) { skipped.push(line); continue; }
      const c = d.classes.find((x: any) => x.name.toLowerCase() === String(obj.class || "").toLowerCase());
      const gnr = ["male", "m"].includes(String(obj.gender || "").toLowerCase()) ? "male" : ["female", "f"].includes(String(obj.gender || "").toLowerCase()) ? "female" : "";
      if (c && !canAddGender(gnr, c).ok) { skipped.push(obj.full_name + ": gender does not fit " + modeLabel(classMode(c))); continue; }
      const { error } = await supabase.from("students").insert({ full_name: obj.full_name, parent_name: obj.parent_name || "", parent_whatsapp: obj.parent_whatsapp || "", monthly_fee: Number(obj.monthly_fee || 3000), gender: gnr, campus: c?.campus || "", class_id: c?.id || null, organization_id: scopeOrg(), owner_id: ownerId(), is_sample: true });
      if (error) skipped.push(obj.full_name + ": " + error.message); else ok++;
    }
    if (ok) toast.success(`Imported ${ok} student${ok === 1 ? "" : "s"}`, skipped.length ? `Skipped ${skipped.length}: ${skipped.slice(0, 2).join(" | ")}` : undefined);
    else toast.error("Import failed", skipped.slice(0, 2).join(" | ") || "No rows imported.");
    setImpOpen(false); load();
  }

  if (!d) return <Gate><Shell title="Students"><SkeletonHero /><SkeletonCards count={6} /></Shell></Gate>;
  const list = d.students.filter((s: any) => (!q || s.full_name.toLowerCase().includes(q.toLowerCase())) && (!cls || s.class_id === cls) && (!gf || s.gender === gf));
  const selAddCls = d.classes.find((c: any) => c.id === f.class_id);
  const paidCount = d.students.filter((s: any) => paidSet.has(s.id)).length;
  const presentToday = d.attendance.filter((a: any) => String(a.date).slice(0, 10) === todayKey && (a.status === "present" || a.status === "late")).length;
  const openAdd = () => { setFerr(""); setOpen(true); };

  return <Gate><Shell title="Students" sub="Tap any card to open the student profile.">
    <PageHeader icon={Users} title="Students" sub="Every student in your organisation — tap a card for the full heart profile."
      stats={[
        { icon: Users, label: "Students", value: d.students.length, sub: `${d.classes.length} classes` },
        { icon: Wallet, label: "Fee paid this month", value: `${paidCount}/${d.students.length}`, sub: monthKey },
        { icon: CalendarCheck2, label: "Present today", value: presentToday, sub: todayKey },
      ]}
      actions={canWrite ? <AddBtn onClick={openAdd}>Add student</AddBtn> : null} />

    <Toolbar>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="search-wrap"><Search size={16} /><input className="inp" placeholder="Search name…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search students" /></span>
        <select className="inp" style={{ maxWidth: 220 }} value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Filter by class">
          <option value="">All classes</option>{d.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}
        </select>
        <ChipSelect value={gf} onChange={setGf} ariaLabel="Gender filter" options={[{ value: "", label: "All" }, { value: "male", label: "♂ Male" }, { value: "female", label: "♀ Female" }]} />
        <span style={{ flex: 1 }} />
        <button className="btn ghost small" onClick={() => downloadCSV("students.csv", list.map((s: any) => ({ name: s.full_name, class: className(d.classes, s.class_id), parent_whatsapp: s.parent_whatsapp, fee: s.monthly_fee, gender: s.gender || "", active: s.is_active })))}><Download size={15} /> Export</button>
        {canWrite ? <button className="btn ghost small" onClick={() => setImpOpen(true)}><Upload size={15} /> Import</button> : null}
      </div>
      <div className="row" style={{ marginTop: 8, flexWrap: "wrap" }} role="tablist" aria-label="Student view">
        {([["cards", LayoutGrid, "Cards"], ["list", ListIcon, "List"], ["board", Columns3, "Board by class"]] as const).map(([v, I, l]) =>
          <button key={v} role="tab" aria-selected={view === v} className={view === v ? "pill on" : "pill"} onClick={() => setView(v)}><I size={14} /> {l}</button>)}
        <span className="small muted">{list.length} student(s) shown</span>
      </div>
    </Toolbar>

    {!d.students.length ? <EmptyState icon={Users} title="No students yet" text="Add your first student — name, class, parent WhatsApp and monthly fee. It takes under a minute." actionLabel={canWrite ? "Add student" : undefined} onAction={openAdd} />
      : !list.length ? <EmptyState icon={Search} title="No student matches" text="Try a different search, class or gender filter." actionLabel="Clear filters" onAction={() => { setQ(""); setCls(""); setGf(""); }} />
      : view === "cards" ? <>
        <div className="grid g3" style={{ marginTop: 6 }}>
          {list.map((s: any, i: number) => { const pct = attPct(s.id); const paid = paidSet.has(s.id); return (
            <EntityCard key={s.id} href={`/students/${s.id}`} name={s.full_name} index={i} title={<>{s.full_name} {s.is_sample ? <span className="badge gold">SAMPLE</span> : null}</>}
              meta={<>{className(d.classes, s.class_id)} · {genderBadge(s.gender || "")} {s.gender || "gender not set"}{s.campus ? ` · ${s.campus} campus` : ""}</>}
              badges={<>{pct !== null ? <span className={`badge ${pct >= 85 ? "ok" : pct >= 70 ? "warn" : "bad"}`}>Attendance {pct}%</span> : <span className="badge">no attendance yet</span>}
                <span className={`badge ${paid ? "ok" : "warn"}`}>{paid ? "fee paid" : "fee pending"}</span>{!s.is_active ? <span className="badge bad">inactive</span> : null}</>}
              stats={[{ label: "Monthly fee", value: fmtRs(s.monthly_fee) }, ...(pct !== null ? [{ label: "Attendance", value: pct + "%" }] : [])]}
              actions={s.parent_whatsapp ? <IconAction external href={`https://wa.me/${waDigits(s.parent_whatsapp)}`} label={`WhatsApp ${s.parent_name || "parent"}`} icon={MessageCircle} /> : null} />
          ); })}
        </div>
      </>
      : view === "board" ? <div style={{ display: "flex", gap: 14, overflowX: "auto", marginTop: 10, paddingBottom: 8 }}>
        {d.classes.map((c: any) => { const members = list.filter((s: any) => s.class_id === c.id); return (
          <div key={c.id} className="card" style={{ minWidth: 230, maxWidth: 230, flex: "0 0 auto" }}>
            <div className="between"><Link href={`/classes/${c.id}`}><b>{c.name} {c.section}</b></Link><span className="badge">{members.length}</span></div>
            <div className="small muted">{classSuffix(c)}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
              {members.map((s: any) => <Link key={s.id} href={`/students/${s.id}`} className="tt-block" style={{ minHeight: 0, padding: "6px 9px" }}><b className="small">{s.full_name}</b> <span className="small muted">{genderBadge(s.gender || "")}</span></Link>)}
              {!members.length ? <p className="small muted">No students match filters.</p> : null}
            </div>
          </div>); })}
      </div>
      : <div className="card" style={{ overflowX: "auto", marginTop: 6, padding: 6 }}>
        <table className="responsive"><thead><tr><th>Student</th><th>♂/♀</th><th>Class</th><th>Parent WhatsApp</th><th>Monthly fee</th><th></th></tr></thead><tbody>
          {list.map((s: any) => <tr key={s.id}><td data-label="Student"><Link href={`/students/${s.id}`}><b>{s.full_name}</b></Link> {s.is_sample ? <span className="badge gold">SAMPLE</span> : null} {!s.is_active ? <span className="badge bad">inactive</span> : null}</td><td data-label="Gender" title={s.gender || "not set"}>{genderBadge(s.gender || "")}</td><td data-label="Class">{className(d.classes, s.class_id)}</td><td data-label="Parent WhatsApp">{s.parent_whatsapp || "—"}</td><td data-label="Monthly fee">{fmtRs(s.monthly_fee)}{s.discount_pct ? ` (-${s.discount_pct}%)` : ""}</td><td><Link href={`/students/${s.id}`}>Open heart →</Link></td></tr>)}
        </tbody></table>
      </div>}

    {canWrite ? <FAB onClick={openAdd} label="Add student" icon={UserPlus} /> : null}

    <Modal open={open} onClose={() => setOpen(false)} title="Add student" sub="Goes straight into the class register and fee desk." icon={UserPlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={add} disabled={busy}><UserPlus size={17} />{busy ? "Adding…" : "Add student"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={add}>
        <Field label="Full name" icon={Users} required><input className="inp" required autoFocus value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} placeholder="e.g. Ali Raza" /></Field>
        <Field label="Class" icon={School} hint={selAddCls ? `${modeLabel(classMode(selAddCls))}${selAddCls.campus ? ` · ${selAddCls.campus} campus` : ""} — ${classMode(selAddCls) === "mixed" ? "any gender fits" : classMode(selAddCls) === "boys" ? "male fits (female blocked)" : "female fits (male blocked)"}` : "Choose the class this student joins."}>
          <select className="inp" value={f.class_id} onChange={(e) => setF({ ...f, class_id: e.target.value })}><option value="">No class yet</option>{d.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}</select>
        </Field>
        <Field label="Gender" hint="Logical only — boys/girls classes filter their roster; gender is never an RLS lock.">
          <ChipSelect value={f.gender} onChange={(v) => setF({ ...f, gender: v })} options={[{ value: "", label: "Not set" }, { value: "male", label: "♂ Male" }, { value: "female", label: "♀ Female" }]} />
        </Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Parent name" icon={Users}><input className="inp" value={f.parent_name} onChange={(e) => setF({ ...f, parent_name: e.target.value })} placeholder="Parent / guardian" /></Field>
          <Field label="Parent WhatsApp" icon={Phone}><input className="inp" value={f.parent_whatsapp} onChange={(e) => setF({ ...f, parent_whatsapp: e.target.value })} placeholder="0300 1234567" /></Field>
        </div>
        <Field label="Monthly fee (Rs)" icon={Wallet}><input className="inp" type="number" min="0" value={f.monthly_fee} onChange={(e) => setF({ ...f, monthly_fee: e.target.value })} /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Modal open={impOpen} onClose={() => setImpOpen(false)} title="Import students (CSV)" sub="Bulk-add students from a spreadsheet." icon={Upload}
      footer={<><button className="btn ghost" onClick={() => setImpOpen(false)}>Close</button></>}>
      <p className="small muted" style={{ marginTop: 0 }}>Columns: <b>full_name,parent_name,parent_whatsapp,monthly_fee,class,gender</b> (gender optional: male/female — must fit the class: boys class=male, girls class=female, mixed=any). Campus is optional per class; leave unset for a single/merged campus.</p>
      <label className="btn gold" style={{ width: "100%" }}><Upload size={17} /> Choose CSV file<input type="file" accept=".csv" hidden onChange={importCSV} /></label>
      <p className="small muted" style={{ marginBottom: 0 }}>Rows that don't fit (e.g. gender vs class type) are skipped and reported after import.</p>
    </Modal>
  </Shell></Gate>;
}
