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
import { Modal, Confirm, Field, ChipSelect, PageHeader, AddBtn, FAB, EntityCard, EmptyState, SkeletonCards, SkeletonHero, Toolbar, IconAction, BulkBar, Avatar, useToast } from "@/components/ui";
import { Users, UserPlus, Search, School, Phone, MessageCircle, Wallet, Download, Upload, LayoutGrid, List as ListIcon, Columns3, ClipboardList, CalendarCheck2, CircleAlert, Check, Bell, ArrowRight, UserX } from "lucide-react";

const waDigits = (w: string) => { const d = (w || "").replace(/\D/g, ""); return d.startsWith("0") ? "92" + d.slice(1) : d; };

export default function Students() {
  const { profile, scopeOrg, ownerId, canWrite, can } = useApp(); const feesView = can("fees", "view");
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [q, setQ] = useState(""); const [cls, setCls] = useState(""); const [gf, setGf] = useState(""); const [campF, setCampF] = useState(""); const [stF, setStF] = useState(""); const [vis, setVis] = useState(24);
  useEffect(() => { setVis(24); }, [q, cls, gf, campF, stF]);
  const [view, setView] = useState<"list" | "cards" | "board">(() => { try { return (localStorage.getItem("cd_students_view") as any) || "cards"; } catch { return "cards"; } });
  const [sort, setSort] = useState("name");
  const [mainTab, setMainTab] = useState<string>(() => { try { return localStorage.getItem("cd_students_main") || "classes"; } catch { return "classes"; } });
  const [cq, setCq] = useState("");
  const setMain = (v: string) => { setMainTab(v); try { localStorage.setItem("cd_students_main", v); } catch {} };
  const [selMode, setSelMode] = useState(false); const [pickedIds, setPickedIds] = useState<Set<string>>(new Set());
  const [bulkClassOpen, setBulkClassOpen] = useState(false); const [bulkAttOpen, setBulkAttOpen] = useState(false); const [deactOpen, setDeactOpen] = useState(false);
  const [bulkClass, setBulkClass] = useState(""); const [bulkAtt, setBulkAtt] = useState<any>({ date: "", status: "present" });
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
  const list0 = d.students.filter((s: any) => (!q || s.full_name.toLowerCase().includes(q.toLowerCase()) || String(s.roll_no || "").toLowerCase().includes(q.toLowerCase()) || s.id.toLowerCase().startsWith(q.toLowerCase())) && (!cls || s.class_id === cls) && (!gf || s.gender === gf) && (!campF || (s.campus || "") === campF) && (!stF || (stF === "active" ? s.is_active !== false : s.is_active === false)));
  const list = [...list0].sort((a: any, b: any) => sort === "fee-desc" ? Number(b.monthly_fee || 0) - Number(a.monthly_fee || 0) : sort === "newest" ? String(b.created_at || "") < String(a.created_at || "") ? -1 : 1 : a.full_name.localeCompare(b.full_name));
  const shown = list.slice(0, vis);
  const picked = list.filter((s: any) => pickedIds.has(s.id));
  const togglePick = (sid: string) => setPickedIds((prev) => { const n = new Set(prev); if (n.has(sid)) n.delete(sid); else n.add(sid); return n; });
  const selAddCls = d.classes.find((c: any) => c.id === f.class_id);
  const paidCount = d.students.filter((s: any) => paidSet.has(s.id)).length;
  const presentToday = d.attendance.filter((a: any) => String(a.date).slice(0, 10) === todayKey && (a.status === "present" || a.status === "late")).length;
  const openAdd = () => { setFerr(""); setOpen(true); };


  async function bulkMove(e: any) {
    e.preventDefault(); setFerr("");
    const dest = d.classes.find((x: any) => x.id === bulkClass);
    if (!dest) { setFerr("Choose the destination class."); return; }
    const blocked = picked.filter((s: any) => !canAddGender(s.gender || "", dest).ok);
    if (blocked.length) { setFerr(`${blocked.length} student(s) don't fit ${dest.name} (${modeLabel(classMode(dest))}). Unselect them first.`); return; }
    setBusy(true); const todayD = new Date().toISOString().slice(0, 10);
    for (const s of picked) {
      await supabase.from("class_history").update({ to_date: todayD }).eq("student_id", s.id).is("to_date", null);
      await supabase.from("students").update({ class_id: dest.id }).eq("id", s.id);
      await supabase.from("class_history").insert({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: s.id, class_name: dest.name, from_date: todayD, note: "Transferred (bulk)" });
    }
    setBusy(false);
    await audit(profile, scopeOrg(), "students_transferred_bulk", "student", `${picked.length} → ${dest.name}`);
    toast.success(`${picked.length} student(s) moved`, `Now in ${dest.name} · history saved`);
    setBulkClassOpen(false); setPickedIds(new Set()); setSelMode(false); load();
  }
  async function bulkMark(e: any) {
    e.preventDefault(); setFerr("");
    if (!bulkAtt.date) { setFerr("Choose a date."); return; }
    setBusy(true);
    const rows = picked.map((s: any) => ({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: s.id, class_id: s.class_id, date: bulkAtt.date, status: bulkAtt.status, marked_by: profile?.id }));
    const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "student_id,date" });
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not mark attendance", error.message); return; }
    toast.success("Attendance saved", `${picked.length} student(s) · ${bulkAtt.date} · ${bulkAtt.status}`);
    setBulkAttOpen(false); setPickedIds(new Set()); setSelMode(false); load();
  }
  async function bulkDeactivate() {
    setBusy(true);
    const { error } = await supabase.from("students").update({ is_active: false }).in("id", [...pickedIds]);
    setBusy(false);
    if (error) { toast.error("Could not deactivate", error.message); return; }
    toast.success(`${picked.length} student(s) deactivated`, "Reactivate any time from the student's profile edit.");
    setDeactOpen(false); setPickedIds(new Set()); setSelMode(false); load();
  }
  function bulkRemind() {
    const dues = picked.filter((s: any) => !paidSet.has(s.id) && s.parent_whatsapp);
    if (!dues.length) { toast.info("No reminders to send", "Selected students are fee-clear or have no WhatsApp number."); return; }
    const s0 = dues[0];
    window.open(`https://wa.me/${waDigits(s0.parent_whatsapp)}?text=${encodeURIComponent(`Assalam-o-Alaikum ${s0.parent_name || "Parent"}, fee for ${s0.full_name} is pending. Please clear it. — ${d.org?.name || "ClassDesk"}`)}`, "_blank");
    toast.info("Opening WhatsApp…", `${dues.length} parent(s) selected — send, then repeat for the rest from each profile.`);
  }

  if (mainTab === "classes") {
    const todayAtt = d.attendance.filter((a: any) => String(a.date).slice(0, 10) === todayKey);
    const clsCards = d.classes.filter((c: any) => !cq.trim() || `${c.name} ${c.section || ""} ${c.campus || ""} ${c.program || ""} ${c.stream || ""}`.toLowerCase().includes(cq.trim().toLowerCase()));
    return <Gate><Shell title="Students" sub="Classes first — pick a class, then its students live inside.">
      <PageHeader icon={School} title="Students by class" sub="Too many students at once confuse — start from the class. Every card shows strength and today's attendance."
        stats={[
          { icon: School, label: "Classes", value: d.classes.length, sub: `${d.students.length} students total` },
          { icon: CalendarCheck2, label: "Present today", value: presentToday, sub: todayKey },
          { icon: Users, label: "Your view", value: profile?.role === "teacher" ? "My classes only" : "Whole organisation", sub: "teacher = assigned/in-charge" },
        ]} />
      <div className="row" style={{ marginBottom: 14, flexWrap: "wrap" }}>
        <button className="btn small" onClick={() => setMain("classes")}><School size={15} /> Classes first</button>
        <button className="btn small ghost" onClick={() => setMain("all")}><Users size={15} /> All students (search)</button>
        <span className="search-wrap"><Search size={16} /><input className="inp" placeholder="Search class, campus, stream…" value={cq} onChange={(e) => setCq(e.target.value)} aria-label="Search classes" /></span>
      </div>
      {!clsCards.length ? <EmptyState icon={School} title={d.classes.length ? "No class matches your search" : "No classes yet"} text={d.classes.length ? "Try another campus or stream spelling." : "Create a class first — students are added inside it."} actionLabel={!d.classes.length ? "Open Classes" : undefined} onAction={() => { location.href = "/classes"; }} />
      : <div className="grid g3">{clsCards.map((c: any, i: number) => {
          const members = d.students.filter((x: any) => x.class_id === c.id && x.is_active !== false);
          const rows = todayAtt.filter((a: any) => a.class_id === c.id);
          const pct = rows.length ? Math.round(rows.filter((a: any) => a.status === "present" || a.status === "late").length / rows.length * 100) : null;
          const pend = feesView ? members.filter((x: any) => !paidSet.has(x.id)).length : null;
          return <Link key={c.id} href={`/classes/${c.id}?tab=students`} className="entity-card ui-in" style={{ textDecoration: "none", color: "var(--ink)", animationDelay: `${Math.min(i * 40, 360)}ms` }}>
            <Avatar name={c.name} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="ec-title">{c.name} {c.section || ""}{classSuffix(c)}</span>
              <span className="ec-meta">{[c.campus ? `${c.campus} campus` : "", c.program || c.stream || ""].filter(Boolean).join(" · ") || "—"}</span>
              <span className="ec-badges">{pct !== null ? <span className={`badge num ${pct >= 90 ? "ok" : pct >= 75 ? "gold" : "bad"}`}>today {pct}%</span> : <span className="badge">today not marked</span>}{pend !== null ? <span className={`badge num ${pend ? "warn" : "ok"}`}>{pend} fee pending</span> : null}</span>
              <span className="ec-stats">
                <span className="ec-stat"><span className="ec-stat-v num">{members.length}</span><span className="ec-stat-l">students</span></span>
                <span className="ec-stat"><span className="ec-stat-v num">{rows.length}</span><span className="ec-stat-l">marked today</span></span>
              </span>
            </span>
            <ArrowRight size={18} style={{ color: "var(--gold-dark)", flex: "none" }} />
          </Link>; })}</div>}
      <p className="small muted" style={{ marginTop: 14 }}>Principal/search shortcut: <button className="linkbtn small" onClick={() => setMain("all")}>All students →</button> opens the full searchable list with filters and bulk actions.</p>
    </Shell></Gate>;
  }

  return <Gate><Shell title="Students" sub="Tap any card to open the student profile.">
    <PageHeader icon={Users} title="Students" sub="Every student in your organisation — tap a card for the full heart profile."
      stats={[
        { icon: Users, label: "Students", value: d.students.length, sub: `${d.classes.length} classes` },
        { icon: Wallet, label: "Fee paid this month", value: `${paidCount}/${d.students.length}`, sub: monthKey },
        { icon: CalendarCheck2, label: "Present today", value: presentToday, sub: todayKey },
      ]}
      actions={canWrite ? <AddBtn onClick={openAdd}>Add student</AddBtn> : null} />
    <div className="row" style={{ marginBottom: 14 }}>
      <button className="btn small ghost" onClick={() => setMain("classes")}><School size={15} /> Classes first</button>
      <button className="btn small"><Users size={15} /> All students (search)</button>
    </div>

    <Toolbar>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="search-wrap"><Search size={16} /><input className="inp" placeholder="Search name, roll no or ID…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search students" /></span>
        <select className="inp" style={{ maxWidth: 220 }} value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Filter by class">
          <option value="">All classes</option>{d.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}
        </select>
        <ChipSelect value={gf} onChange={setGf} ariaLabel="Gender filter" options={[{ value: "", label: "All genders" }, { value: "male", label: "♂ Male" }, { value: "female", label: "♀ Female" }]} />
        <ChipSelect value={campF} onChange={setCampF} ariaLabel="Campus filter" options={[{ value: "", label: "All campuses" }, { value: "boys", label: "Boys" }, { value: "girls", label: "Girls" }]} />
        <ChipSelect value={stF} onChange={setStF} ariaLabel="Status filter" options={[{ value: "", label: "All statuses" }, { value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} />
        <span style={{ flex: 1 }} />
        <button className="btn ghost small" onClick={() => downloadCSV("students.csv", list.map((s: any) => ({ name: s.full_name, class: className(d.classes, s.class_id), parent_whatsapp: s.parent_whatsapp, fee: s.monthly_fee, gender: s.gender || "", active: s.is_active })))}><Download size={15} /> Export</button>
        {canWrite ? <button className="btn ghost small" onClick={() => setImpOpen(true)}><Upload size={15} /> Import</button> : null}
      </div>
      <div className="row" style={{ marginTop: 8, flexWrap: "wrap" }} role="tablist" aria-label="Student view">
        {([["cards", LayoutGrid, "Cards"], ["list", ListIcon, "List"], ["board", Columns3, "Board by class"]] as const).map(([v, I, l]) =>
          <button key={v} role="tab" aria-selected={view === v} className={view === v ? "pill on" : "pill"} onClick={() => { setView(v); try { localStorage.setItem("cd_students_view", v); } catch {} }}><I size={14} /> {l}</button>)}
        <span className="small muted">Showing {shown.length} of {list.length} student(s){list.length !== d.students.length ? ` · ${d.students.length} total` : ""}</span>
        <span style={{ flex: 1 }} />
        <select className="inp" style={{ width: 170 }} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort students">
          <option value="name">Sort: Name A–Z</option><option value="fee-desc">Sort: Fee high → low</option><option value="newest">Sort: Newest first</option>
        </select>
        {(q || cls || gf || campF || stF) ? <button className="btn ghost small" onClick={() => { setQ(""); setCls(""); setGf(""); setCampF(""); setStF(""); }}>Clear filters</button> : null}
        {canWrite ? <button className={selMode ? "btn small gold" : "btn ghost small"} onClick={() => { setSelMode(!selMode); if (selMode) setPickedIds(new Set()); }}><Check size={14} /> {selMode ? "Selecting…" : "Select"}</button> : null}
      </div>
    </Toolbar>

    {!d.students.length ? <EmptyState icon={Users} title="No students yet" text="Add your first student — name, class, parent WhatsApp and monthly fee. It takes under a minute." actionLabel={canWrite ? "Add student" : undefined} onAction={openAdd} />
      : !list.length ? <EmptyState icon={Search} title="No student matches" text="Try a different search, class or gender filter." actionLabel="Clear filters" onAction={() => { setQ(""); setCls(""); setGf(""); setCampF(""); setStF(""); }} />
      : view === "cards" ? <>
        <div className="grid g3" style={{ marginTop: 6 }}>
          {shown.map((s: any, i: number) => { const pct = attPct(s.id); const paid = paidSet.has(s.id); const on = pickedIds.has(s.id); return (
            <div key={s.id} style={{ position: "relative" }}>
            {selMode ? <button aria-label={on ? "Deselect" : "Select"} onClick={() => togglePick(s.id)} style={{ position: "absolute", top: 10, right: 10, width: 30, height: 30, borderRadius: "50%", border: on ? "2px solid var(--gold)" : "2px solid #c9d8d0", background: on ? "var(--gold)" : "#fff", color: "#12211d", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", zIndex: 2 }}>{on ? <Check size={16} strokeWidth={3} /> : null}</button> : null}
            {on ? <div className="sel-ring" style={{ position: "absolute", inset: 0, borderRadius: 16, pointerEvents: "none", zIndex: 1 }} /> : null}
            <EntityCard href={`/students/${s.id}`} name={s.full_name} index={i} title={<>{s.full_name} {s.is_sample ? <span className="badge gold">SAMPLE</span> : null}</>}
              meta={<>{className(d.classes, s.class_id)} · Roll <b className="num">{s.roll_no || "—"}</b> · {genderBadge(s.gender || "")} {s.gender || "gender not set"}{s.campus ? ` · ${s.campus} campus` : ""} <span className="muted">· ID {String(s.id).slice(0, 8)}</span></>}
              badges={<>{pct !== null ? <span className={`badge ${pct >= 85 ? "ok" : pct >= 70 ? "warn" : "bad"}`}>Attendance {pct}%</span> : <span className="badge">no attendance yet</span>}
                <span className={`badge ${paid ? "ok" : "warn"}`}>{paid ? "fee paid" : "fee pending"}</span>{!s.is_active ? <span className="badge bad">inactive</span> : null}</>}
              stats={[{ label: "Monthly fee", value: fmtRs(s.monthly_fee) }, ...(pct !== null ? [{ label: "Attendance", value: pct + "%" }] : [])]}
              actions={s.parent_whatsapp ? <IconAction external href={`https://wa.me/${waDigits(s.parent_whatsapp)}`} label={`WhatsApp ${s.parent_name || "parent"}`} icon={MessageCircle} /> : null} />
            </div>
          ); })}
        </div>
      </>
      : view === "board" ? <div style={{ display: "flex", gap: 14, overflowX: "auto", marginTop: 10, paddingBottom: 8 }}>
        {d.classes.map((c: any) => { const members = list.filter((s: any) => s.class_id === c.id); return (
          <div key={c.id} className="card" style={{ minWidth: 230, maxWidth: 230, flex: "0 0 auto" }}>
            <div className="between"><Link href={`/classes/${c.id}`}><b>{c.name} {c.section}</b></Link><span className="badge">{members.length}</span></div>
            <div className="small muted">{classSuffix(c)}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
              {members.slice(0, 12).map((s: any) => <Link key={s.id} href={`/students/${s.id}`} className="tt-block" style={{ minHeight: 0, padding: "6px 9px" }}><b className="small">{s.full_name}</b> <span className="small muted">#{s.roll_no || "—"} {genderBadge(s.gender || "")}</span></Link>)}
              {members.length > 12 ? <p className="small muted" style={{ margin: 0 }}>+{members.length - 12} more — open the class for all.</p> : null}
              {!members.length ? <p className="small muted">No students match filters.</p> : null}
            </div>
          </div>); })}
      </div>
      : <div className="card" style={{ overflowX: "auto", marginTop: 6, padding: 6 }}>
        <table className="responsive"><thead><tr>{selMode ? <th aria-label="Select"></th> : null}<th>Student</th><th>Roll</th><th>♂/♀</th><th>Class</th><th>Parent WhatsApp</th><th>Monthly fee</th><th></th></tr></thead><tbody>
          {shown.map((s: any) => <tr key={s.id}>{selMode ? <td data-label="Select"><button aria-label={pickedIds.has(s.id) ? "Deselect" : "Select"} onClick={() => togglePick(s.id)} style={{ width: 28, height: 28, borderRadius: 8, border: pickedIds.has(s.id) ? "2px solid var(--gold)" : "2px solid #c9d8d0", background: pickedIds.has(s.id) ? "var(--gold)" : "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>{pickedIds.has(s.id) ? <Check size={15} strokeWidth={3} /> : null}</button></td> : null}<td data-label="Student"><Link href={`/students/${s.id}`}><b>{s.full_name}</b></Link> {s.is_sample ? <span className="badge gold">SAMPLE</span> : null} {!s.is_active ? <span className="badge bad">inactive</span> : null}<span className="small muted" style={{ display: "block" }}>ID {String(s.id).slice(0, 8)}</span></td><td data-label="Roll" className="num">{s.roll_no || "—"}</td><td data-label="Gender" title={s.gender || "not set"}>{genderBadge(s.gender || "")}</td><td data-label="Class">{className(d.classes, s.class_id)}</td><td data-label="Parent WhatsApp">{s.parent_whatsapp || "—"}</td><td data-label="Monthly fee">{fmtRs(s.monthly_fee)}{s.discount_pct ? ` (-${s.discount_pct}%)` : ""}</td><td><Link href={`/students/${s.id}`}>Open heart →</Link></td></tr>)}
        </tbody></table>
      </div>}

    {list.length > shown.length ? <div className="row" style={{ justifyContent: "center", marginTop: 16 }}><button className="btn gold" onClick={() => setVis((v) => v + 24)}>Load more students ({shown.length} of {list.length} shown)</button></div> : null}

    {null}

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
  
    <BulkBar count={picked.length} noun="student(s) selected" onClear={() => { setPickedIds(new Set()); setSelMode(false); }}>
      <button className="btn small gold" onClick={bulkRemind}><Bell size={14} /> Remind fees</button>
      <button className="btn small ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.4)" }} onClick={() => { downloadCSV("students-selected.csv", picked.map((s: any) => ({ name: s.full_name, class: className(d.classes, s.class_id), roll: s.roll_no || "", gender: s.gender || "", parent: s.parent_name || "", whatsapp: s.parent_whatsapp || "", monthly_fee: s.monthly_fee }))); toast.success("CSV exported", `${picked.length} student(s)`); }}><Download size={14} /> CSV</button>
      <button className="btn small ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.4)" }} onClick={() => { setFerr(""); setBulkAttOpen(true); }}><CalendarCheck2 size={14} /> Mark attendance</button>
      <button className="btn small ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.4)" }} onClick={() => { setFerr(""); setBulkClassOpen(true); }}><ArrowRight size={14} /> Move class</button>
      <button className="btn small danger" onClick={() => setDeactOpen(true)}><UserX size={14} /> Deactivate</button>
    </BulkBar>

    <Modal open={bulkClassOpen} onClose={() => setBulkClassOpen(false)} title={`Move ${picked.length} student(s)`} sub="History saved per student." icon={Users} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setBulkClassOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={bulkMove} disabled={busy}>{busy ? "Moving…" : "Move selected"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={bulkMove}>
        <Field label="Destination class" icon={School} required hint="Students whose gender doesn't fit are flagged before anything moves.">
          <select className="inp" required value={bulkClass} onChange={(e) => setBulkClass(e.target.value)}><option value="">Choose class…</option>{d.classes.map((x: any) => <option key={x.id} value={x.id}>{x.name} {x.section} — {modeLabel(classMode(x))}{x.campus ? ` · ${x.campus}` : ""}</option>)}</select>
        </Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Modal open={bulkAttOpen} onClose={() => setBulkAttOpen(false)} title={`Mark attendance — ${picked.length} selected`} icon={CalendarCheck2} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setBulkAttOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={bulkMark} disabled={busy}>{busy ? "Saving…" : "Save marks"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={bulkMark}>
        <Field label="Date" icon={CalendarCheck2} required><input className="inp" type="date" required value={bulkAtt.date} onChange={(e) => setBulkAtt({ ...bulkAtt, date: e.target.value })} /></Field>
        <Field label="Status"><ChipSelect value={bulkAtt.status} onChange={(v) => setBulkAtt({ ...bulkAtt, status: v })} options={[{ value: "present", label: "Present" }, { value: "absent", label: "Absent" }, { value: "late", label: "Late" }, { value: "leave", label: "Leave" }]} /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Confirm open={deactOpen} onClose={() => setDeactOpen(false)} title={`Deactivate ${picked.length} student(s)?`} confirmLabel="Yes, deactivate"
      body="They disappear from active lists, attendance and fee dues. Records are kept — reactivate any time from Edit on the student's profile. Nothing is deleted."
      busy={busy} onConfirm={bulkDeactivate} />
</Shell></Gate>;
}
