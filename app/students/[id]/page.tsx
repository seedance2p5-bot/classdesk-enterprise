"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import QRCode from "qrcode";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll, className, fmtRs } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { waLink, fillTemplate } from "@/lib/whatsapp";
import { percent, holidayDates } from "@/lib/attendance";
import { canAddGender, classMode, modeLabel, genderLabel, genderBadge } from "@/lib/flex";
import { Sparkline } from "@/components/Charts";
import { Modal, Drawer, Confirm, Field, ChipSelect, Tabs, Avatar, IconAction, EmptyState, SkeletonCards, SkeletonHero, useToast } from "@/components/ui";
import { CalendarCheck2, Wallet, ClipboardList, UserRound, Users, History, PencilLine, ArrowRight, MessageCircle, NotebookPen, Receipt, Link2, Printer, Download, GraduationCap, Phone, Crown, Copy, CircleCheck, CircleAlert, CalendarClock, TrendingUp, DoorOpen } from "lucide-react";

const KIND_LABEL: Record<string, string> = { monthly: "Monthly fee", partial: "Partial payment", installment: "Installment", upfront: "X-month upfront" };
const ATT_LABEL: Record<string, string> = { present: "Present", absent: "Absent", late: "Late", leave: "Leave" };

export default function Heart() {
  const { id } = useParams() as any;
  const { profile, org, scopeOrg, ownerId, canWrite, can } = useApp(); const feesView = can("fees", "view");
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [tab, setTab] = useState("overview");
  const [attYear, setAttYear] = useState(new Date().getFullYear()); const [allAtt, setAllAtt] = useState<any[]>([]);
  const [qr, setQr] = useState("");
  const [editOpen, setEditOpen] = useState(false); const [promoOpen, setPromoOpen] = useState(false);
  const [feeOpen, setFeeOpen] = useState(false); const [attOpen, setAttOpen] = useState(false); const [diaryOpen, setDiaryOpen] = useState(false);
  const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");
  const [ef, setEf] = useState<any>({ full_name: "", parent_name: "", parent_whatsapp: "", monthly_fee: 0, discount_pct: 0, gender: "" });
  const [newClass, setNewClass] = useState("");
  const [fee, setFee] = useState<any>({ amount: "", kind: "monthly", month_label: "", note: "" });
  const [mark, setMark] = useState<any>({ date: "", status: "present" });
  const [diaryBody, setDiaryBody] = useState("");
  const [receipt, setReceipt] = useState<any>(null); const [testDetail, setTestDetail] = useState<any>(null);
  const [regenOpen, setRegenOpen] = useState(false);

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then(async (x) => {
    setD(x);
    const link = x.plinks.find((p: any) => p.student_id === id);
    if (link?.enabled) { const url = `${location.origin}/p/${link.token}`; setQr(await QRCode.toDataURL(url, { width: 220 })); } else setQr("");
    const s = x.students.find((y: any) => y.id === id);
    if (s) setEf({ full_name: s.full_name || "", parent_name: s.parent_name || "", parent_whatsapp: s.parent_whatsapp || "", monthly_fee: s.monthly_fee || 0, discount_pct: s.discount_pct || 0, gender: s.gender || "" });
  });
  useEffect(() => { supabase.from("attendance").select("*").eq("student_id", id).order("date").then(({ data }) => setAllAtt(data || [])); }, [id]); // eslint-disable-line
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line
  useEffect(() => { try { const t = new URLSearchParams(location.search).get("tab"); if (t) setTab(t); const dd = new URLSearchParams(location.search).get("date"); if (dd) setMark((m: any) => ({ ...m, date: dd })); } catch {} }, []);

  const calc = useMemo(() => {
    if (!d) return null;
    const s = d.students.find((x: any) => x.id === id); if (!s) return null;
    const pct = percent(allAtt, holidayDates(d.holidays, s.class_id));
    const myMarks = d.marks.filter((m: any) => m.student_id === id);
    const myTests = myMarks.map((m: any) => ({ ...m, test: d.tests.find((t: any) => t.id === m.test_id) })).filter((m: any) => m.test).sort((a: any, b: any) => String(a.test.test_date) < String(b.test.test_date) ? -1 : 1);
    const pctOf = (m: any) => m.test.max_marks ? (Number(m.marks_obtained) / Number(m.test.max_marks)) * 100 : 0;
    const avg = myTests.length ? myTests.reduce((a: number, m: any) => a + pctOf(m), 0) / myTests.length : null;
    // rank within class by average %
    const classIds = d.students.filter((x: any) => x.class_id === s.class_id).map((x: any) => x.id);
    const avgs = classIds.map((cid: string) => { const ms = d.marks.filter((m: any) => m.student_id === cid).map((m: any) => ({ m, test: d.tests.find((t: any) => t.id === m.test_id) })).filter((x: any) => x.test && x.test.max_marks); return { cid, avg: ms.length ? ms.reduce((a: number, x: any) => a + (Number(x.m.marks_obtained) / Number(x.test.max_marks)) * 100, 0) / ms.length : null }; }).filter((x: any) => x.avg !== null).sort((a: any, b: any) => b.avg - a.avg);
    const rank = avg !== null ? avgs.findIndex((x: any) => x.cid === id) + 1 : null;
    const passed = myTests.filter((m: any) => Number(m.marks_obtained) >= Number(m.test.pass_marks)).length;
    const monthKey = new Date().toISOString().slice(0, 7);
    const dueMonthly = Number(s.monthly_fee || 0) * (1 - (s.discount_pct || 0) / 100);
    const paidMonth = d.fees.filter((f: any) => f.student_id === id && f.month_label === monthKey).reduce((a: number, f: any) => a + Number(f.amount), 0);
    const dueNow = Math.max(0, dueMonthly - paidMonth);
    const paidTotal = d.fees.filter((f: any) => f.student_id === id).reduce((a: number, f: any) => a + Number(f.amount), 0);
    const bySubject: Record<string, any[]> = {};
    myTests.forEach((m: any) => { const sub = d.subjects.find((x: any) => x.id === m.test.subject_id)?.name || m.test.test_type; (bySubject[sub] = bySubject[sub] || []).push(m); });
    return { s, pct, myTests, pctOf, avg, rank, ranked: avgs.length, passed, dueMonthly, paidMonth, dueNow, paidTotal, monthKey, bySubject, link: d.plinks.find((p: any) => p.student_id === id), hist: d.history.filter((h: any) => h.student_id === id), diaryMine: d.diary.filter((x: any) => x.student_id === id), myFees: d.fees.filter((f: any) => f.student_id === id).sort((a: any, b: any) => String(b.created_at) < String(a.created_at) ? -1 : 1) };
  }, [d, allAtt, id]);

  if (!d || !calc) return <Gate><Shell title="Student"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const { s, pct, myTests, pctOf, avg, rank, ranked, passed, dueMonthly, paidMonth, dueNow, paidTotal, monthKey, bySubject, link, hist, diaryMine, myFees } = calc;
  if (!s) return <Gate><Shell title="Student"><EmptyState icon={UserRound} title="Student not found" text="This student isn't in your organisation." actionLabel="Back to students" onAction={() => location.assign("/students")} /></Shell></Gate>;
  const cls = d.classes.find((c: any) => c.id === s.class_id);
  const waText = fillTemplate("Assalam-o-Alaikum, {parent}. {student} is in {class}. Attendance {pct}%. Last payment {paid}. — {org}", { parent: s.parent_name || "Parent", student: s.full_name, class: className(d.classes, s.class_id), pct: String(pct), paid: fmtRs(paidTotal), org: org?.name || "" });

  async function saveEdit(e: any) {
    e.preventDefault(); setFerr(""); setBusy(true);
    const payload = { full_name: ef.full_name.trim(), parent_name: ef.parent_name, parent_whatsapp: ef.parent_whatsapp, monthly_fee: Number(ef.monthly_fee) || 0, discount_pct: Number(ef.discount_pct) || 0, gender: ef.gender || "" };
    const { error } = await supabase.from("students").update(payload).eq("id", id);
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not save student", error.message); return; }
    await audit(profile, scopeOrg(), "student_edited", "student", payload.full_name);
    toast.success("Student saved", payload.full_name); setEditOpen(false); load();
  }
  async function setGender(g: string) {
    const { error } = await supabase.from("students").update({ gender: g }).eq("id", id);
    if (error) { toast.error("Could not update gender", error.message); return; }
    await audit(profile, scopeOrg(), "student_gender_changed", "student", `${s.full_name} -> ${g || "not set"}`);
    toast.success("Gender updated", genderLabel(g)); load();
  }
  async function promote(e: any) {
    e.preventDefault(); setFerr("");
    if (!newClass) { setFerr("Choose the new class."); return; }
    const dest = d.classes.find((c: any) => c.id === newClass);
    if (dest) { const chk = canAddGender(s.gender || "", dest); if (!chk.ok) { setFerr(chk.msg); toast.error("Gender doesn't fit that class", chk.msg); return; } }
    setBusy(true);
    const from = className(d.classes, s.class_id);
    await supabase.from("class_history").update({ to_date: new Date().toISOString().slice(0, 10) }).eq("student_id", id).is("to_date", null);
    const { error } = await supabase.from("students").update({ class_id: newClass }).eq("id", id);
    if (!error) await supabase.from("class_history").insert({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: id, class_name: className(d.classes, newClass), from_date: new Date().toISOString().slice(0, 10), note: `Promoted/transferred from ${from}` });
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not move student", error.message); return; }
    await audit(profile, scopeOrg(), "student_promoted", "student", `${from} -> ${className(d.classes, newClass)}`);
    toast.success("Student moved", `${from} → ${className(d.classes, newClass)} · history saved`);
    setPromoOpen(false); setNewClass(""); load();
  }
  async function takeFee(e: any) {
    e.preventDefault(); setFerr("");
    if (!Number(fee.amount) || Number(fee.amount) <= 0) { setFerr("Enter an amount greater than zero."); return; }
    setBusy(true);
    const no = "R-" + Date.now().toString().slice(-6);
    const { data, error } = await supabase.from("fee_transactions").insert({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: id, amount: Number(fee.amount), kind: fee.kind, month_label: fee.month_label || monthKey, receipt_no: no, received_by: profile?.id, note: fee.note }).select().single();
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not save fee", error.message); return; }
    await audit(profile, scopeOrg(), "fee_collected", "fee", `${no} Rs ${fee.amount}`);
    toast.success("Fee collected", `${fmtRs(data.amount)} · ${no}`);
    setReceipt({ ...data, student: s }); setFeeOpen(false); setFee({ amount: "", kind: "monthly", month_label: monthKey, note: "" }); load();
  }
  async function markAttendance(e: any) {
    e.preventDefault(); setFerr("");
    if (!mark.date) { setFerr("Choose a date."); return; }
    setBusy(true);
    const { error } = await supabase.from("attendance").upsert([{ organization_id: scopeOrg(), owner_id: ownerId(), student_id: id, class_id: s.class_id, date: mark.date, status: mark.status, marked_by: profile?.id }], { onConflict: "student_id,date" });
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not mark attendance", error.message); return; }
    await audit(profile, scopeOrg(), "attendance_marked", "student", `${mark.date} ${mark.status}`);
    toast.success("Attendance saved", `${mark.date} · ${ATT_LABEL[mark.status] || mark.status}`);
    setAttOpen(false);
    supabase.from("attendance").select("*").eq("student_id", id).order("date").then(({ data }) => setAllAtt(data || [])); load();
  }
  async function addDiary(e: any) {
    e.preventDefault(); setFerr("");
    if (!diaryBody.trim()) { setFerr("Write the diary note first."); return; }
    setBusy(true);
    const { error } = await supabase.from("diary_entries").insert({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: id, title: "Diary note", body: diaryBody, entry_date: new Date().toISOString().slice(0, 10) });
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not save diary", error.message); return; }
    await audit(profile, scopeOrg(), "diary_added", "student", s.full_name);
    toast.success("Diary note saved", s.full_name);
    setDiaryBody(""); setDiaryOpen(false); load();
  }
  async function toggleLink() {
    if (link) await supabase.from("parent_links").update({ enabled: !link.enabled }).eq("id", link.id);
    else await supabase.from("parent_links").insert({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: id, token: "p-" + Math.random().toString(36).slice(2, 12), enabled: true });
    await audit(profile, scopeOrg(), "parent_link_changed", "student", s.full_name);
    toast.success(link ? (link.enabled ? "Parent link disabled" : "Parent link enabled") : "Parent link created", s.full_name); load();
  }
  async function regen() {
    if (link) await supabase.from("parent_links").update({ token: "p-" + Math.random().toString(36).slice(2, 12), enabled: true }).eq("id", link.id);
    await audit(profile, scopeOrg(), "parent_link_regenerated", "student", s.full_name);
    toast.success("New parent link generated", "The old link no longer works."); setRegenOpen(false); load();
  }
  const copyLink = async () => { if (!link) return; try { await navigator.clipboard.writeText(`${location.origin}/p/${link.token}`); toast.success("Parent link copied"); } catch { toast.info("Copy this link", `${location.origin}/p/${link.token}`); } };

  const tabs = [
    { key: "overview", label: "Overview", icon: UserRound },
    { key: "attendance", label: "Attendance", icon: CalendarCheck2, count: allAtt.length },
    { key: "tests", label: "Tests & Marks", icon: ClipboardList, count: myTests.length },
    ...(feesView ? [{ key: "fees", label: "Fees", icon: Wallet, count: myFees.length }] : []),
    { key: "diary", label: "Diary & Notes", icon: NotebookPen, count: diaryMine.length },
    { key: "link", label: "Parent Link", icon: Link2 },
    { key: "history", label: "History", icon: History, count: hist.length },
  ];

  return <Gate><Shell title={s.full_name} sub={`${className(d.classes, s.class_id)} · Roll ${s.roll_no || "—"}${s.is_sample ? " · SAMPLE" : ""}`}>
    {/* Hero profile */}
    <div className="page-hero ui-in" style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
        <Avatar name={s.full_name} size={76} />
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1 className="ph-title" style={{ margin: 0 }}>{s.full_name} {s.is_sample ? <span className="badge gold" style={{ verticalAlign: "middle" }}>SAMPLE</span> : null} {!s.is_active ? <span className="badge bad" style={{ verticalAlign: "middle" }}>inactive</span> : null}</h1>
          <p className="ph-sub" style={{ margin: "4px 0 8px" }}>Guardian: <b style={{ color: "#ffe9a8" }}>{s.parent_name || "—"}</b>{s.parent_whatsapp ? ` · ${s.parent_whatsapp}` : ""}</p>
          <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
            <Link className="badge" href={`/classes/${s.class_id}`}>{className(d.classes, s.class_id)}{cls?.section ? `-${cls.section}` : ""}</Link>
            <span className="badge">{s.campus ? `${s.campus} campus` : "single / merged"}</span>
            <span className="badge num">Roll {s.roll_no || "—"}</span>
            <span className="badge">{genderBadge(s.gender || "")} {genderLabel(s.gender || "")}</span>
            {link ? <span className={`badge ${link.enabled ? "ok" : "bad"}`}>parent link {link.enabled ? "ON" : "OFF"}</span> : null}
          </div>
        </div>
      </div>
      <div className="ph-stats" style={{ marginTop: 14 }}>
        <div className="ph-stat"><span className="ph-stat-label"><CalendarCheck2 size={13} /> Attendance</span><span className="ph-stat-value num">{pct}%</span><span className="ph-stat-sub">holidays excluded</span></div>
        <div className="ph-stat"><span className="ph-stat-label"><ClipboardList size={13} /> Avg marks</span><span className="ph-stat-value num">{avg !== null ? `${Math.round(avg)}%` : "—"}</span><span className="ph-stat-sub">{passed}/{myTests.length} passed</span></div>
{feesView ? <div className="ph-stat"><span className="ph-stat-label"><Wallet size={13} /> Fee status</span><span className="ph-stat-value num" style={{ fontSize: 19, paddingTop: 5 }}>{dueNow <= 0 ? "Paid" : fmtRs(dueNow) + " due"}</span><span className="ph-stat-sub">{monthKey} · due {fmtRs(dueMonthly)}</span></div> : null}
        <div className="ph-stat"><span className="ph-stat-label"><Crown size={13} /> Class rank</span><span className="ph-stat-value num">{rank ? `#${rank}` : "—"}</span><span className="ph-stat-sub">of {ranked} ranked</span></div>
      </div>
      <div className="row" style={{ marginTop: 12, flexWrap: "wrap" }}>
        {s.parent_whatsapp ? <a className="btn gold" href={waLink(s.parent_whatsapp, waText)} target="_blank" rel="noreferrer" onClick={async () => { await supabase.from("whatsapp_log").insert({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: id, template_name: "Profile quick message", phone: s.parent_whatsapp, sent_by: profile?.id }); }}><MessageCircle size={16} /> WhatsApp parent</a> : <span className="badge warn">No parent number</span>}
        {s.parent_whatsapp ? <a className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.45)", background: "rgba(255,255,255,.08)" }} href={`tel:${s.parent_whatsapp}`}><Phone size={16} /> Call guardian</a> : null}
        {canWrite ? <button className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.45)", background: "rgba(255,255,255,.08)" }} onClick={() => { setFerr(""); setEditOpen(true); }}><PencilLine size={16} /> Edit student</button> : null}
        {canWrite ? <button className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.45)", background: "rgba(255,255,255,.08)" }} onClick={() => { setFerr(""); setPromoOpen(true); }}><ArrowRight size={16} /> Promote / transfer</button> : null}
      </div>
    </div>

    <Tabs tabs={tabs} value={tab} onChange={setTab} />

    {tab === "overview" ? <div className="grid g2" style={{ alignItems: "start" }}>
      <div className="card lift"><div className="card-title"><UserRound size={19} /> Parent / guardian</div>
        <div><b>{s.parent_name || "—"}</b></div>
        <div className="small num" style={{ marginTop: 2 }}>{s.parent_whatsapp || "No WhatsApp number"}</div>
        <div className="small muted" style={{ marginTop: 4 }}>{s.address || "No address recorded."}</div>
        {s.parent_whatsapp ? <div className="row" style={{ marginTop: 10 }}><IconAction external href={`https://wa.me/${(s.parent_whatsapp || "").replace(/[^0-9]/g, "").replace(/^0/, "92")}`} label="WhatsApp guardian" icon={MessageCircle} /><IconAction href={`tel:${s.parent_whatsapp}`} label="Call guardian" icon={Phone} /></div> : null}
      </div>
      <div className="card lift"><div className="card-title"><Users size={19} /> Gender</div>
        <div style={{ margin: "2px 0 8px" }}><b>{genderLabel(s.gender || "")}</b>{s.campus ? ` · ${s.campus} campus` : " · campus not set (single/merged)"}</div>
        <p className="small muted" style={{ marginTop: 8 }}>Logical only: boys/girls class rosters filter by this; mixed class shows everyone. No lock. {canWrite ? <>Change it any time via the <b>Edit student</b> button above.</> : null}</p>
      </div>
      <div className="card lift"><div className="card-title"><GraduationCap size={19} /> At a glance</div>
        <div className="row-item"><span className="small muted">Joined</span><b className="num">{String(s.admission_date || s.created_at || "").slice(0, 10) || "—"}</b></div>
        <div className="row-item"><span className="small muted">Last test</span><b className="num">{myTests.length ? `${myTests[myTests.length - 1].test.title} · ${Math.round(pctOf(myTests[myTests.length - 1]))}%` : "—"}</b></div>
        <div className="row-item"><span className="small muted">Fees paid (all time)</span><b className="num">{fmtRs(paidTotal)}</b></div>
        <div className="row-item"><span className="small muted">This month due</span><b className="num" style={{ color: dueNow > 0 ? "#b45309" : "var(--teal-700)" }}>{fmtRs(dueNow)}{dueNow <= 0 ? " · clear" : ""}</b></div>
        <div className="row-item"><span className="small muted">Latest diary note</span><b>{diaryMine[0] ? diaryMine[0].body.slice(0, 48) + "…" : "—"}</b></div>
      </div>
      <div className="card lift"><div className="card-title"><History size={19} /> Class journey</div>
        {hist.length ? hist.slice(0, 4).map((h: any) => <div key={h.id} className="row-item"><span className="small"><b>{h.class_name}</b> <span className="muted num">{String(h.from_date || "").slice(0, 10)}{h.to_date ? ` → ${String(h.to_date).slice(0, 10)}` : ""}</span></span>{h.to_date ? <span className="badge">past</span> : <span className="badge ok">current</span>}</div>) : <p className="muted small">No transfers yet — joined <b>{className(d.classes, s.class_id)}</b>.</p>}
        <button className="btn small ghost" onClick={() => setTab("history")}>Full history <ArrowRight size={14} /></button>
      </div>
    </div> : null}

    {tab === "attendance" ? <div>
      <div className="card lift"><div className="between"><span className="card-title" style={{ margin: 0 }}><CalendarCheck2 size={19} /> Full-year calendar</span>
        {canWrite ? <button className="btn small gold" onClick={() => { setFerr(""); setMark({ date: new Date().toISOString().slice(0, 10), status: "present" }); setAttOpen(true); }}><CalendarClock size={15} /> Mark / edit a day</button> : null}</div>
        <p className="small muted" style={{ margin: "6px 0 0" }}>P present · A absent · L late · leave · H holiday (excluded from %).</p>
        <div className="row" style={{ marginTop: 10, flexWrap: "wrap" }}>
          {[...new Set([new Date().getFullYear(), ...allAtt.map((a: any) => Number(String(a.date).slice(0, 4)))].filter(Boolean))].sort((a, b) => b - a).map((y: number) => <button key={y} className={attYear === y ? "btn small" : "btn small ghost"} onClick={() => setAttYear(y)}>{y}</button>)}
          <span className="small muted">Full history — every marked day, month by month.</span>
        </div>
        <div className="row" style={{ marginTop: 8, flexWrap: "wrap" }}>{Array.from({ length: 12 }, (_, m) => { const rows = allAtt.filter((a: any) => String(a.date).startsWith(`${attYear}-${String(m + 1).padStart(2, "0")}`)); if (!rows.length) return null; const good = rows.filter((a: any) => a.status === "present" || a.status === "late").length; return <span key={m} className="badge num">{new Date(attYear, m).toLocaleString("en", { month: "short" })} {Math.round(good / rows.length * 100)}%</span>; })}</div>
        <div className="grid g4" style={{ marginTop: 12 }}>{Array.from({ length: 12 }, (_, m) => { const y = attYear; const days = new Date(y, m + 1, 0).getDate(); return <div key={m}><b>{new Date(y, m).toLocaleString("en", { month: "short" })}</b><div className="small" style={{ display: "flex", flexWrap: "wrap", gap: 2, marginTop: 4 }}>{Array.from({ length: days }, (_, di) => { const ds = `${y}-${String(m + 1).padStart(2, "0")}-${String(di + 1).padStart(2, "0")}`; const a = allAtt.find((x: any) => x.date === ds); const hol = holidayDates(d.holidays, s.class_id).has(ds); const label = hol ? "H" : a ? (a.status === "present" ? "P" : a.status === "absent" ? "A" : a.status === "late" ? "L" : "·") : ""; return <span key={di} title={ds} style={{ width: 22, height: 22, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 5, background: hol ? "var(--gold-soft)" : a?.status === "absent" ? "#fdecea" : a ? "#e6f4ec" : "#f3f3f3", fontSize: 11, fontWeight: 700 }}>{label || di + 1}</span>; })}</div></div>; })}</div>
        <p className="small" style={{ marginTop: 10 }}>Attendance <b className="num">{pct}%</b> (holidays excluded) · {allAtt.length} days marked</p>
      </div>
      <div className="card" style={{ marginTop: 16 }}><div className="card-title"><CalendarClock size={19} /> Day list — {attYear} ({allAtt.filter((a: any) => String(a.date).startsWith(String(attYear))).length} days)</div>
        <div style={{ maxHeight: 380, overflowY: "auto" }}>
        {[...allAtt].filter((a: any) => String(a.date).startsWith(String(attYear))).reverse().map((a: any) => <div key={a.id} className="row-item"><span className="small"><b className="num">{a.date}</b> <span className="muted">· {className(d.classes, a.class_id)}</span></span><span className={`badge ${a.status === "absent" ? "bad" : a.status === "late" || a.status === "leave" ? "warn" : "ok"}`}>{ATT_LABEL[a.status] || a.status}</span></div>)}
        {!allAtt.filter((a: any) => String(a.date).startsWith(String(attYear))).length ? <p className="muted small">No attendance marked in {attYear}.</p> : null}
        </div>
      </div>
    </div> : null}

    {tab === "tests" ? <div>
      {Object.keys(bySubject).length ? <div style={{ marginBottom: 16 }}><div className="sec-head" style={{ marginTop: 0 }}><span className="sec-ico"><TrendingUp size={18} /></span><h2 style={{ margin: 0 }}>Trend by subject</h2></div>
        <div className="grid g3">{Object.entries(bySubject).map(([sub, ms]: any, i: number) => { const vals = ms.map((m: any) => pctOf(m)); const av = vals.reduce((a: number, b: number) => a + b, 0) / vals.length; return <div key={sub} className="card lift ui-in" style={{ animationDelay: `${i * 40}ms` }}><div className="between"><b>{sub}</b><span className="badge num">{Math.round(av)}% avg</span></div><Sparkline data={vals} /><div className="small muted">{ms.length} test(s) · tap a result below for detail</div></div>; })}</div></div> : null}
      {myTests.length ? <div className="card" style={{ padding: 6 }}>{[...myTests].reverse().map((m: any, i: number) => (
        <button key={m.id} className="row-item ui-in" style={{ width: "100%", textAlign: "left", background: "none", border: 0, cursor: "pointer", font: "inherit", animationDelay: `${Math.min(i * 35, 350)}ms` }} onClick={() => setTestDetail(m)}>
          <span style={{ flex: 1, minWidth: 0 }}><b>{m.test.title}</b> <span className="badge gold">{m.test.test_type}</span><div className="small muted num" style={{ marginTop: 2 }}>{String(m.test.test_date || "").slice(0, 10)} · {d.subjects.find((x: any) => x.id === m.test.subject_id)?.name || ""}</div></span>
          <span className="row" style={{ gap: 8, flex: "none" }}><b className="num">{m.marks_obtained}/{m.test.max_marks}</b>{Number(m.marks_obtained) >= Number(m.test.pass_marks) ? <span className="badge ok">Passed</span> : <span className="badge bad">Failed</span>}</span>
        </button>))}</div>
        : <EmptyState icon={ClipboardList} title="No marks yet" text="Test results for this student will appear here with subject trends." />}
      <div style={{ marginTop: 12 }}><Link className="btn small ghost" href="/results"><ClipboardList size={15} /> Open result cards</Link> <Link className="btn small ghost" href="/tests"><DoorOpen size={15} /> Open tests</Link></div>
    </div> : null}

    {tab === "fees" && feesView ? <div>
      <div className="card lift" style={{ marginBottom: 16 }}><div className="between"><span className="card-title" style={{ margin: 0 }}><Wallet size={19} /> This month ({monthKey})</span>
        {canWrite ? <button className="btn small gold" onClick={() => { setFerr(""); setFee({ amount: dueNow > 0 ? String(dueNow) : "", kind: "monthly", month_label: monthKey, note: "" }); setFeeOpen(true); }}><Receipt size={15} /> Take fee</button> : null}</div>
        <div className="grid g3" style={{ marginTop: 12 }}>
          <div className="ph-stat" style={{ background: "#f4f8f5", borderRadius: 12, padding: 12 }}><span className="ph-stat-sub" style={{ color: "var(--muted)" }}>Due</span><span className="num" style={{ fontWeight: 800, fontSize: 18 }}>{fmtRs(dueMonthly)}</span></div>
          <div className="ph-stat" style={{ background: "#f4f8f5", borderRadius: 12, padding: 12 }}><span className="ph-stat-sub" style={{ color: "var(--muted)" }}>Paid this month</span><span className="num" style={{ fontWeight: 800, fontSize: 18 }}>{fmtRs(paidMonth)}</span></div>
          <div className="ph-stat" style={{ background: dueNow > 0 ? "#fdf3e3" : "#eaf6ee", borderRadius: 12, padding: 12 }}><span className="ph-stat-sub" style={{ color: "var(--muted)" }}>Balance</span><span className="num" style={{ fontWeight: 800, fontSize: 18, color: dueNow > 0 ? "#b45309" : "var(--teal-700)" }}>{dueNow > 0 ? fmtRs(dueNow) + " due" : "Clear"}</span></div>
        </div>
      </div>
      <div className="card" style={{ padding: 6 }}><div className="card-title" style={{ padding: "10px 12px 2px" }}><Receipt size={19} /> Ledger — tap a receipt</div>
        {myFees.length ? myFees.map((f: any, i: number) => (
          <button key={f.id} className="row-item ui-in" style={{ width: "100%", textAlign: "left", background: "none", border: 0, cursor: "pointer", font: "inherit", animationDelay: `${Math.min(i * 35, 350)}ms` }} onClick={() => setReceipt({ ...f, student: s })}>
            <span className="small" style={{ flex: 1, minWidth: 0 }}><b>{KIND_LABEL[f.kind] || f.kind}</b> · <span className="num">{f.month_label}</span><div className="small muted num">{String(f.created_at || "").slice(0, 10)}{f.note ? ` · ${f.note}` : ""}</div></span>
            <span className="row" style={{ gap: 8, flex: "none" }}><span className="badge num">{f.receipt_no}</span><b className="num">{fmtRs(f.amount)}</b></span>
          </button>)) : <EmptyState icon={Wallet} title="No payments yet" text="Fee receipts for this student will appear here." actionLabel={canWrite ? "Take fee" : undefined} onAction={() => setFeeOpen(true)} />}
      </div>
    </div> : null}

    {tab === "diary" ? <div>
      <div className="card lift"><div className="between"><span className="card-title" style={{ margin: 0 }}><NotebookPen size={19} /> Diary &amp; notes</span>
        {canWrite ? <button className="btn small gold" onClick={() => { setFerr(""); setDiaryOpen(true); }}><NotebookPen size={15} /> Add diary note</button> : null}</div>
        <div style={{ marginTop: 10 }} className="noprint">{d.diary.filter((x: any) => x.student_id === id).map((x: any) => <div key={x.id} className="row-item" style={{ alignItems: "flex-start" }}><span><b>{x.title}</b> <span className="muted small num">{String(x.entry_date).slice(0, 10)}</span><div className="small">{x.body}</div></span></div>)}
        {!diaryMine.length ? <EmptyState icon={NotebookPen} title="No diary notes yet" text="Notes written to this student (homework, behaviour, reminders) appear here." actionLabel={canWrite ? "Add diary note" : undefined} onAction={() => setDiaryOpen(true)} /> : null}</div>
      </div>
      {d.diary.filter((x: any) => x.class_id && x.class_id === s.class_id).length ? <div className="card" style={{ marginTop: 16 }}><div className="card-title"><Users size={19} /> Class diary ({className(d.classes, s.class_id)})</div>
        {d.diary.filter((x: any) => x.class_id && x.class_id === s.class_id).slice(0, 6).map((x: any) => <div key={x.id} className="row-item" style={{ alignItems: "flex-start" }}><span><b>{x.title}</b> <span className="muted small num">{String(x.entry_date).slice(0, 10)}</span><div className="small">{x.body}</div></span></div>)}</div> : null}
    </div> : null}

    {tab === "link" ? <div className="grid g2" style={{ alignItems: "start" }}>
      <div className="card lift"><div className="card-title"><Link2 size={19} /> Parent special link (no login)</div>
        {link ? <>
          <p className="small num" style={{ wordBreak: "break-all" }}>{location.origin}/p/{link.token} {link.enabled ? <span className="badge ok">ON</span> : <span className="badge bad">OFF</span>}</p>
          <div className="row" style={{ flexWrap: "wrap" }}>
            <button className="btn small ghost" onClick={copyLink}><Copy size={15} /> Copy link</button>
            {canWrite ? <button className="btn small" onClick={toggleLink}>{link.enabled ? "Disable link" : "Enable link"}</button> : null}
            {canWrite ? <button className="btn small ghost" onClick={() => setRegenOpen(true)}>Regenerate (old link dies)</button> : null}
          </div>
          <p className="small muted" style={{ marginTop: 8 }}>Parents open this link — no password — and see marks, attendance, fees and diary for {s.full_name} only.</p>
        </> : <>
          <p className="muted small">No link yet — create one so the parent can follow progress without an account.</p>
          {canWrite ? <button className="btn small gold" style={{ marginTop: 10 }} onClick={toggleLink}><Link2 size={15} /> Create link</button> : null}
        </>}
      </div>
      <div className="card lift"><div className="card-title"><Printer size={19} /> QR card</div>
        {qr ? <><div><img src={qr} alt="Parent link QR code" width={180} /></div>
          <div className="row" style={{ marginTop: 10 }}><button className="btn small ghost" onClick={() => window.print()}><Printer size={15} /> Print QR card</button><a className="btn small ghost" href={qr} download="parent-qr.png"><Download size={15} /> Download</a></div></>
          : <p className="muted small">Create/enable the link first.</p>}
      </div>
    </div> : null}

    {tab === "history" ? <div className="card lift"><div className="between"><span className="card-title" style={{ margin: 0 }}><History size={19} /> Class history — full journey</span>
      {canWrite ? <button className="btn small gold" onClick={() => { setFerr(""); setPromoOpen(true); }}><ArrowRight size={15} /> Promote / transfer</button> : null}</div>
      <div style={{ marginTop: 12 }}>{hist.length ? hist.map((h: any) => <div key={h.id} className="row-item"><span><b>{h.class_name}</b> <span className="muted small num">{String(h.from_date || "").slice(0, 10)}{h.to_date ? ` to ${String(h.to_date).slice(0, 10)}` : ""}</span><div className="small muted">{h.note || ""}</div></span>{h.to_date ? <span className="badge">past</span> : <span className="badge ok">current</span>}</div>) : <p className="muted small">No history yet — this is the first class.</p>}</div>
    </div> : null}

    {/* Edit student */}
    <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit student" sub={`${s.full_name} · ${className(d.classes, s.class_id)}`} icon={PencilLine} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setEditOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={saveEdit} disabled={busy}><PencilLine size={17} />{busy ? "Saving…" : "Save student"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={saveEdit}>
        <Field label="Full name" icon={UserRound} required><input className="inp" required autoFocus value={ef.full_name} onChange={(e) => setEf({ ...ef, full_name: e.target.value })} /></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Parent name" icon={Users}><input className="inp" value={ef.parent_name} onChange={(e) => setEf({ ...ef, parent_name: e.target.value })} /></Field>
          <Field label="Parent WhatsApp" icon={Phone}><input className="inp" value={ef.parent_whatsapp} onChange={(e) => setEf({ ...ef, parent_whatsapp: e.target.value })} placeholder="0300 1234567" /></Field>
        </div>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Monthly fee (Rs)" icon={Wallet}><input className="inp" type="number" min="0" value={ef.monthly_fee} onChange={(e) => setEf({ ...ef, monthly_fee: e.target.value })} /></Field>
          <Field label="Discount %" icon={Wallet}><input className="inp" type="number" min="0" max="100" value={ef.discount_pct} onChange={(e) => setEf({ ...ef, discount_pct: e.target.value })} /></Field>
        </div>
        <Field label="Gender" hint="Logical only — boys/girls classes filter rosters; never an RLS lock.">
          <ChipSelect value={ef.gender} onChange={(v) => setEf({ ...ef, gender: v })} options={[{ value: "", label: "Not set" }, { value: "male", label: "♂ Male" }, { value: "female", label: "♀ Female" }]} />
        </Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    {/* Promote / transfer */}
    <Modal open={promoOpen} onClose={() => setPromoOpen(false)} title="Promote / transfer" sub={`From ${className(d.classes, s.class_id)} — history is saved automatically.`} icon={ArrowRight} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setPromoOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={promote} disabled={busy}><ArrowRight size={17} />{busy ? "Moving…" : "Move student"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={promote}>
        <Field label="New class" icon={GraduationCap} required hint="Boys/girls classes block a mismatched gender; mixed classes accept everyone.">
          <select className="inp" required value={newClass} onChange={(e) => setNewClass(e.target.value)}><option value="">New class…</option>{d.classes.filter((c: any) => c.id !== s.class_id).map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section} — {modeLabel(classMode(c))}{c.campus ? ` · ${c.campus}` : ""}</option>)}</select>
        </Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    {/* Take fee */}
    <Modal open={feeOpen} onClose={() => setFeeOpen(false)} title="Take fee" sub={`${s.full_name} · due this month ${fmtRs(dueNow)}`} icon={Wallet} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setFeeOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={takeFee} disabled={busy}><Receipt size={17} />{busy ? "Saving…" : "Collect fee"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={takeFee}>
        <Field label="Amount (Rs)" icon={Wallet} required hint={`Monthly due after discount: ${fmtRs(dueMonthly)} · paid this month ${fmtRs(paidMonth)}`}>
          <input className="inp" type="number" min="0" required autoFocus value={fee.amount} onChange={(e) => setFee({ ...fee, amount: e.target.value })} placeholder="e.g. 7500" />
        </Field>
        <Field label="Type"><ChipSelect value={fee.kind} onChange={(v) => setFee({ ...fee, kind: v })} options={Object.entries(KIND_LABEL).map(([k, v]) => ({ value: k, label: v }))} /></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Month"><input className="inp" type="month" value={fee.month_label} onChange={(e) => setFee({ ...fee, month_label: e.target.value })} /></Field>
          <Field label="Note (optional)"><input className="inp" value={fee.note} onChange={(e) => setFee({ ...fee, note: e.target.value })} placeholder="e.g. Cash" /></Field>
        </div>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    {/* Mark / edit attendance */}
    <Modal open={attOpen} onClose={() => setAttOpen(false)} title="Mark / edit attendance" sub={s.full_name} icon={CalendarClock} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setAttOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={markAttendance} disabled={busy}><CalendarCheck2 size={17} />{busy ? "Saving…" : "Save day"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={markAttendance}>
        <Field label="Date" icon={CalendarClock} required><input className="inp" type="date" required value={mark.date} onChange={(e) => setMark({ ...mark, date: e.target.value })} /></Field>
        <Field label="Status" hint="An existing mark for this date is overwritten."><ChipSelect value={mark.status} onChange={(v) => setMark({ ...mark, status: v })} options={[{ value: "present", label: "Present" }, { value: "absent", label: "Absent" }, { value: "late", label: "Late" }, { value: "leave", label: "Leave" }]} /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    {/* Add diary */}
    <Modal open={diaryOpen} onClose={() => setDiaryOpen(false)} title="Add diary note" sub={`${s.full_name} · parents see this on their link`} icon={NotebookPen} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setDiaryOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addDiary} disabled={busy}><NotebookPen size={17} />{busy ? "Saving…" : "Save note"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={addDiary}>
        <Field label="Note" icon={NotebookPen} required><textarea className="inp" rows={4} required autoFocus value={diaryBody} onChange={(e) => setDiaryBody(e.target.value)} placeholder="Homework, behaviour, reminder…" /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    {/* Receipt drawer */}
    <Drawer open={!!receipt} onClose={() => setReceipt(null)} title={`Receipt ${receipt?.receipt_no || ""}`} sub={receipt ? `${receipt.student?.full_name || ""} · ${KIND_LABEL[receipt.kind] || receipt.kind}` : undefined} icon={Receipt}
      footer={<><button className="btn ghost" onClick={() => window.print()}><Printer size={15} /> Print receipt</button><span style={{ flex: 1 }} /><button className="btn" onClick={() => setReceipt(null)}>Done</button></>}>
      {receipt ? <div>
        <div className="between"><b>{org?.name || "ClassDesk"}</b><span className="badge gold num">Receipt {receipt.receipt_no}</span></div>
        <p className="small" style={{ marginTop: 10 }}>Received <b className="num">{fmtRs(receipt.amount)}</b> from <b>{receipt.student?.full_name}</b> ({KIND_LABEL[receipt.kind] || receipt.kind}, {receipt.month_label}).<br /><span className="muted num">{String(receipt.created_at || "").slice(0, 10)}{receipt.note ? ` · ${receipt.note}` : ""}</span></p>
        <div className="card" style={{ marginTop: 12, background: "#fbfaf6" }}><div className="small muted">Balance after this payment</div><b className="num">{fmtRs(Math.max(0, dueMonthly - (receipt.month_label === monthKey ? paidMonth : 0)))} due for {monthKey}</b>
          <div className="small muted" style={{ marginTop: 6 }}>{org?.receipt_footer || ""}</div></div>
        {receipt.student?.parent_whatsapp ? <p className="small" style={{ marginTop: 12 }}>Guardian: {receipt.student.parent_name || "Parent"} · {receipt.student.parent_whatsapp}</p> : null}
      </div> : null}
    </Drawer>

    {/* Test detail drawer */}
    <Drawer open={!!testDetail} onClose={() => setTestDetail(null)} title={testDetail?.test?.title || ""} sub={testDetail ? `${d.subjects.find((x: any) => x.id === testDetail.test.subject_id)?.name || testDetail.test.test_type} · ${className(d.classes, testDetail.test.class_id)}` : undefined} icon={ClipboardList}
      footer={<><Link className="btn ghost" href="/results"><ClipboardList size={15} /> Result cards</Link><span style={{ flex: 1 }} /><button className="btn" onClick={() => setTestDetail(null)}>Done</button></>}>
      {testDetail ? (() => { const t = testDetail.test; const clsMarks = d.marks.filter((m: any) => m.test_id === t.id).map((m: any) => Number(m.marks_obtained)); const cavg = clsMarks.length ? clsMarks.reduce((a: number, b: number) => a + b, 0) / clsMarks.length : null; const p = pctOf(testDetail); return <div>
        <div className="grid g3">
          <div><div className="small muted">Date</div><b className="num">{String(t.test_date || "").slice(0, 10)}</b></div>
          <div><div className="small muted">Marks</div><b className="num">{testDetail.marks_obtained}/{t.max_marks}</b></div>
          <div><div className="small muted">Result</div>{Number(testDetail.marks_obtained) >= Number(t.pass_marks) ? <span className="badge ok">Passed</span> : <span className="badge bad">Failed</span>}</div>
          <div><div className="small muted">Percentage</div><b className="num">{Math.round(p)}%</b></div>
          <div><div className="small muted">Pass marks</div><b className="num">{t.pass_marks}</b></div>
          <div><div className="small muted">Class average</div><b className="num">{cavg !== null ? `${Math.round(cavg)} marks` : "—"}</b></div>
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>Type {t.test_type} · Status {t.status}. Rank in this test and subject trend are on the Tests &amp; Marks tab.</p>
      </div>; })() : null}
    </Drawer>

    <Confirm open={regenOpen} onClose={() => setRegenOpen(false)} title="Regenerate parent link?" confirmLabel="Yes, generate new link" body={`${s.full_name}'s old parent link stops working immediately. Any printed QR cards with the old link will break — print a new card after.`}
      busy={busy} onConfirm={regen} />
  </Shell></Gate>;
}
