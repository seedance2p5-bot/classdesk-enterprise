"use client";
import { useEffect, useMemo, useState } from "react"; import Link from "next/link"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp } from "@/lib/store"; import { fetchAll, className, fmtRs } from "@/lib/data"; import { AreaChart, Bars, Donut, Sparkline, fmtNum } from "@/components/Charts";
import { Users, CalendarCheck2, Wallet, UserCheck, TriangleAlert, FileWarning, GraduationCap, ClipboardList, ChevronRight, Megaphone, Sparkles, TrendingDown, UserX, HandCoins, CalendarRange, UserPlus, Gauge, Building2, ShieldCheck, Eye } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const { profile, org, scopeOrg, ownerId, effectiveOrgId, can } = useApp(); const feesView = can("fees", "view"); const [d, setD] = useState<any>(null); const [showGraphs, setShowGraphs] = useState(true);
  const [plat, setPlat] = useState<any>(null);
  useEffect(() => { if (profile) fetchAll(scopeOrg(), ownerId(), profile).then(setD); }, [profile, scopeOrg()]); // eslint-disable-line
  useEffect(() => { if (profile?.role === "super_admin" && !effectiveOrgId) {
    (async () => {
      const [o, st, pr, py] = await Promise.all([
        supabase.from("organizations").select("*"),
        supabase.from("students").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("role"),
        supabase.from("subscription_payments").select("amount,created_at").order("created_at", { ascending: false }).limit(500),
      ]);
      const orgs = o.data || []; const pays = py.data || [];
      const cutoff = Date.now() - 30 * 864e5;
      setPlat({
        orgs: orgs.length,
        paid: orgs.filter((x: any) => /paid/i.test(x.status || "")).length,
        trial: orgs.filter((x: any) => /trial/i.test(x.status || "")).length,
        overdue: orgs.filter((x: any) => !/paid|trial|suspend/i.test(x.status || "")).length,
        students: st.count || 0,
        teachers: (pr.data || []).filter((x: any) => x.role === "teacher").length,
        rev30: pays.filter((x: any) => new Date(x.created_at).getTime() >= cutoff).reduce((a: number, x: any) => a + Number(x.amount || 0), 0),
        revAll: pays.reduce((a: number, x: any) => a + Number(x.amount || 0), 0),
        expiring: orgs.filter((x: any) => /trial/i.test(x.status || "") && x.trial_end && (new Date(x.trial_end).getTime() - Date.now()) / 864e5 <= 7).length,
      });
    })();
  } }, [profile?.role, effectiveOrgId]); // eslint-disable-line
  const calc = useMemo(() => {
    if (!d) return null;
    const T = new Date(); const iso = (x: Date) => x.toISOString().slice(0, 10);
    const today = iso(T); const yest = iso(new Date(T.getTime() - 864e5));
    const byDate = new Map<string, { p: number; t: number }>();
    for (const a of d.attendance || []) { const e = byDate.get(a.date) || { p: 0, t: 0 }; e.t++; if (a.status === "present" || a.status === "late") e.p++; byDate.set(a.date, e); }
    const days = [...byDate.entries()].sort().slice(-30);
    const trend = days.map(([dt, e]) => ({ label: dt.slice(5), value: e.t ? (e.p / e.t) * 100 : 0 }));
    const pctOf = (dt: string) => { const e = byDate.get(dt); return e?.t ? (e.p / e.t) * 100 : null; };
    const attToday = (d.attendance || []).filter((a: any) => a.date === today);
    const presentToday = attToday.filter((a: any) => a.status === "present" || a.status === "late").length;
    const active = (d.students || []).filter((s: any) => s.is_active);
    const monthKey = today.slice(0, 7); const lastKey = iso(new Date(T.getFullYear(), T.getMonth() - 1, 1)).slice(0, 7);
    const feesMonth = (d.fees || []).filter((f: any) => String(f.created_at || "").slice(0, 7) === monthKey).reduce((s: number, f: any) => s + Number(f.amount), 0);
    const feesLast = (d.fees || []).filter((f: any) => String(f.created_at || "").slice(0, 7) === lastKey).reduce((s: number, f: any) => s + Number(f.amount), 0);
    const feesToday = (d.fees || []).filter((f: any) => String(f.created_at || "").slice(0, 10) === today).reduce((s: number, f: any) => s + Number(f.amount), 0);
    const teachersPresent = new Set(attToday.map((a: any) => a.marked_by).filter(Boolean)).size;
    const expected = active.reduce((s: number, x: any) => s + Number(x.monthly_fee || 0) * (1 - (x.discount_pct || 0) / 100), 0);
    const dueOf = (s: any) => Number(s.monthly_fee || 0) * (1 - (s.discount_pct || 0) / 100);
    const paidMap = new Map<string, number>();
    (d.fees || []).filter((f: any) => f.month_label === monthKey).forEach((f: any) => paidMap.set(f.student_id, (paidMap.get(f.student_id) || 0) + Number(f.amount || 0)));
    const pendingStudents = active.filter((s: any) => (paidMap.get(s.id) || 0) < dueOf(s) - 0.5);
    const pendingFromRows = pendingStudents.reduce((sum: number, s: any) => sum + Math.max(0, dueOf(s) - (paidMap.get(s.id) || 0)), 0);
    const pendingAmount = Math.max(0, Math.round(pendingFromRows > 0 ? pendingFromRows : (expected - feesMonth)));
    const absentToday = attToday.filter((a: any) => a.status === "absent").map((a: any) => d.students.find((s: any) => s.id === a.student_id)).filter(Boolean);
    const testById = new Map<string, any>((d.tests || []).map((t: any) => [t.id, t]));
    const marksByStudent = new Map<string, number[]>();
    for (const m of d.marks || []) { const t = testById.get(m.test_id); if (!t || !t.max_marks) continue; const arr = marksByStudent.get(m.student_id) || []; arr.push((Number(m.marks_obtained) / Number(t.max_marks)) * 100); marksByStudent.set(m.student_id, arr); }
    const falling = (() => { const byStu = new Map<string, {date:string;pct:number}[]>(); for (const m of d.marks || []) { const t = testById.get(m.test_id); if (!t || !t.max_marks) continue; const arr = byStu.get(m.student_id) || []; arr.push({ date: String(t.test_date || ""), pct: (Number(m.marks_obtained) / Number(t.max_marks)) * 100 }); byStu.set(m.student_id, arr); } return [...byStu.entries()].map(([sid, arr]) => { const srt = arr.sort((a, b) => a.date < b.date ? -1 : 1); const last = srt[srt.length - 1], prev = srt[srt.length - 2]; return prev ? { s: d.students.find((x: any) => x.id === sid), drop: Math.round(prev.pct - last.pct), lastPct: Math.round(last.pct), n: srt.length } : null; }).filter((x: any) => x && x.s && x.drop >= 15).sort((a: any, b: any) => b.drop - a.drop).slice(0, 3); })();
    const absentCount = new Map<string, number>(); (d.attendance || []).forEach((a: any) => { if (a.status === "absent") absentCount.set(a.student_id, (absentCount.get(a.student_id) || 0) + 1); });
    const chronic = [...absentCount.entries()].filter(([, n]) => n >= 5).map(([sid, n]) => ({ s: d.students.find((x: any) => x.id === sid), n })).filter((x: any) => x.s).sort((a: any, b: any) => b.n - a.n).slice(0, 3);
    const topDefaulters = pendingStudents.map((s: any) => ({ s, due: Math.max(0, dueOf(s) - (paidMap.get(s.id) || 0)) })).sort((a: any, b: any) => b.due - a.due).slice(0, 3);
    const dowNow = new Date().getDay() || 7; const slotKey = new Map<string, number>(); let clashes = 0; (d.slots || []).filter((s: any) => s.day_of_week === dowNow).forEach((s: any) => { const k = `${s.teacher_id || ""}|${s.period}`; const n = (slotKey.get(k) || 0) + 1; slotKey.set(k, n); if (s.teacher_id && n > 1) clashes++; });
    const admBy = { enquiry: (d.applicants || []).filter((a: any) => a.status === "enquiry").length, trial: (d.applicants || []).filter((a: any) => a.status === "trial").length, admitted: (d.applicants || []).filter((a: any) => a.status === "admitted").length };
    const classToday = (d.classes || []).map((c: any) => { const rows = attToday.filter((a: any) => a.class_id === c.id); return rows.length ? { c, pct: Math.round(rows.filter((a: any) => a.status === "present" || a.status === "late").length / rows.length * 100), marked: rows.length } : null; }).filter(Boolean).sort((a: any, b: any) => a.pct - b.pct).slice(0, 5);
    const nowT = T.getHours() * 60 + T.getMinutes(); const runningNow = (d.slots || []).filter((s: any) => s.day_of_week === dowNow && s.start_time && s.end_time && (() => { const [sh, sm] = String(s.start_time).split(":").map(Number); const [eh, em] = String(s.end_time).split(":").map(Number); return nowT >= sh * 60 + sm && nowT < eh * 60 + em; })()).length;
    const weak = [...marksByStudent.entries()].map(([sid, arr]) => ({ s: d.students.find((x: any) => x.id === sid), avg: arr.reduce((a, b) => a + b, 0) / arr.length })).filter((x: any) => x.s && x.avg < 55).sort((a: any, b: any) => a.avg - b.avg).slice(0, 3);
    const upcoming = (d.tests || []).filter((t: any) => t.status === "scheduled").sort((a: any, b: any) => String(a.test_date).localeCompare(String(b.test_date)));
    const feeMonths = [...new Set((d.fees || []).map((f: any) => f.month_label).filter(Boolean))].sort().slice(-4);
    const feeBars = feeMonths.map((mo: any) => { const got = (d.fees || []).filter((f: any) => f.month_label === mo).reduce((s: number, f: any) => s + Number(f.amount), 0); const pend = mo === monthKey ? pendingAmount : 0; return { label: mo, a: got, b: pend || undefined, aLabel: `Collected ${fmtRs(got)}`, bLabel: `Pending ${fmtRs(pend)}` }; });
    if (monthKey && !feeMonths.includes(monthKey)) feeBars.push({ label: monthKey, a: feesMonth, b: pendingAmount || undefined, aLabel: `Collected ${fmtRs(feesMonth)}`, bLabel: `Pending ${fmtRs(pendingAmount)}` });
    const campusParts = [
      { label: "Boys campus", value: active.filter((s: any) => s.campus === "boys").length, color: "#0e6e63" },
      { label: "Girls campus", value: active.filter((s: any) => s.campus === "girls").length, color: "#c9a227" },
      { label: "Single / merged", value: active.filter((s: any) => !s.campus).length, color: "#9db8ad" },
    ].filter((x) => x.value > 0);
    const boysAtt = attToday.filter((a: any) => ["present", "late"].includes(a.status) && d.students.find((s: any) => s.id === a.student_id)?.campus === "boys").length;
    const girlsAtt = attToday.filter((a: any) => ["present", "late"].includes(a.status) && d.students.find((s: any) => s.id === a.student_id)?.campus === "girls").length;
    const dow = T.getDay() || 7; const slotsToday = (d.slots || []).filter((s: any) => s.day_of_week === dow).sort((a: any, b: any) => a.period - b.period);
    return { today, trend, pctToday: pctOf(today), pctYest: pctOf(yest), presentToday, markedToday: attToday.length, activeCount: active.length, feesMonth, feesLast, feesToday, teachersPresent, pendingStudents, pendingAmount, absentToday, weak, falling, chronic, topDefaulters, clashes, admBy, classToday, runningNow, upcoming, feeBars, campusParts, boysAtt, girlsAtt, slotsToday };
  }, [d]);
  if (!d || !calc) return <Gate><Shell title="Dashboard"><div className="grid g4"><div className="skel" style={{ height: 110 }} /><div className="skel" style={{ height: 110 }} /><div className="skel" style={{ height: 110 }} /><div className="skel" style={{ height: 110 }} /></div><div className="skel" style={{ height: 220, marginTop: 16 }} /></Shell></Gate>;
  const role = profile?.role; const manager = ["super_admin", "principal", "hr", "accountant", "hod"].includes(role || "");
  const hour = new Date().getHours(); const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = (profile?.full_name || "").replace(/^TEST\s+/i, "").split(" ")[0];
  const attDelta = calc.pctToday !== null && calc.pctYest !== null ? Math.round((calc.pctToday - calc.pctYest) * 10) / 10 : null;
  const feeDelta = calc.feesLast > 0 ? Math.round(((calc.feesMonth - calc.feesLast) / calc.feesLast) * 100) : null;
  const dstr = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const trialSoon = org?.trial_until ? (new Date(org.trial_end || org.trial_until).getTime() - Date.now()) / 864e5 : null;
  return <Gate><Shell title={`${greet}, ${firstName || "there"}`} sub={`${dstr} · ${org?.name || "My desk"}${d.students.some((s: any) => s.is_sample) ? " · SAMPLE demo data" : ""}`}>
    <div className="hero noprint">
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 20 }}>
        <Link href="/students" className="kpi" style={{ textDecoration: "none" }} title="Open students"><span className="k-label"><Users size={13} style={{ verticalAlign: -2 }} /> Active students</span><span className="k-value">{calc.activeCount}</span><span className="small" style={{ color: "#a9cbc0" }}>in {d.classes.length} classes →</span></Link>
        <Link href="/attendance" className="kpi" style={{ textDecoration: "none" }} title="Open attendance"><span className="k-label"><CalendarCheck2 size={13} style={{ verticalAlign: -2 }} /> Present today</span><span className="k-value">{calc.pctToday !== null ? `${Math.round(calc.pctToday * 10) / 10}%` : "—"}</span><span className="k-delta">{calc.markedToday ? `${calc.presentToday} of ${calc.markedToday} marked` : "attendance not marked yet"}{attDelta !== null ? <> · <span className={attDelta >= 0 ? "delta-up" : "delta-down"}>{attDelta > 0 ? "+" : ""}{attDelta}% vs yesterday</span></> : null}</span><Sparkline data={calc.trend.map((t: any) => t.value)} /></Link>
        {feesView ? <Link href="/fees" className="kpi" style={{ textDecoration: "none" }} title="Open fee desk"><span className="k-label"><Wallet size={13} style={{ verticalAlign: -2 }} /> Collected this month</span><span className="k-value">{fmtRs(calc.feesMonth)}</span><span className="k-delta">{feeDelta !== null ? <span className={feeDelta >= 0 ? "delta-up" : "delta-down"}>{feeDelta > 0 ? "+" : ""}{feeDelta}% vs last month</span> : <span style={{ color: "#a9cbc0" }}>today {fmtRs(calc.feesToday)}</span>}</span></Link> : null}
        <Link href="/hr" className="kpi" style={{ textDecoration: "none" }} title="Open HR"><span className="k-label"><UserCheck size={13} style={{ verticalAlign: -2 }} /> Teachers present</span><span className="k-value">{calc.teachersPresent}</span><span className="small" style={{ color: "#a9cbc0" }}>marked attendance today</span></Link>
      </div>
    </div>

    {role === "super_admin" && !effectiveOrgId ? <div className="card lift" style={{ marginTop: 16, border: "1.5px solid var(--gold)" }}>
      <div className="between"><span className="card-title" style={{ margin: 0 }}><ShieldCheck size={19} /> Super Admin — platform at a glance</span><Link className="btn small gold" href="/admin"><Eye size={15} /> Open Super Admin</Link></div>
      {plat ? <div className="grid g4" style={{ marginTop: 12 }}>
        <div><div className="small muted">Total organisations</div><b className="num" style={{ fontSize: 24 }}>{plat.orgs}</b><div className="small muted">{plat.paid} paid · {plat.trial} trial · {plat.overdue} overdue</div></div>
        <div><div className="small muted">Revenue (30d)</div><b className="num" style={{ fontSize: 24 }}>{fmtRs(plat.rev30)}</b><div className="small muted">all-time {fmtRs(plat.revAll)}</div></div>
        <div><div className="small muted">Platform students</div><b className="num" style={{ fontSize: 24 }}>{plat.students}</b><div className="small muted">{plat.teachers} teachers</div></div>
        <div><div className="small muted">Trials expiring ≤7d</div><b className="num" style={{ fontSize: 24 }}>{plat.expiring}</b><div className="small muted">act before they lapse</div></div>
      </div> : <p className="muted small" style={{ marginTop: 10 }}>Loading platform totals…</p>}
      <p className="small muted" style={{ marginTop: 10 }}>Pick an organisation in the gold pill above to preview its desk — or manage clients, payments and permissions in Super Admin.</p>
    </div> : null}

    {(role === "teacher" || role === "solo_teacher") ? <>
      <h2>Today&apos;s lectures first</h2>
      {calc.slotsToday.length ? <div className="grid g3">{calc.slotsToday.map((s: any) => <Link key={s.id} href={`/classes/${s.class_id}`} className="tt-block today lift"><div className="small muted">Period {s.period} · {s.start_time}-{s.end_time}</div><b>{className(d.classes, s.class_id)}</b><div className="small">{d.subjects.find((x: any) => x.id === s.subject_id)?.name || ""} {d.rooms.find((x: any) => x.id === s.room_id)?.name ? `· ${d.rooms.find((x: any) => x.id === s.room_id)?.name}` : ""}</div></Link>)}</div> : <div className="card"><p className="muted">No lecture today in the timetable. <Link href="/timetable">Open timetable →</Link></p></div>}
    </> : null}

    {manager ? <>
      <div className="between" style={{ marginTop: 6 }}><h2 style={{ margin: 0 }}>Analytics</h2><button className="btn small ghost" onClick={() => setShowGraphs(!showGraphs)}>{showGraphs ? "Hide graphs" : "Show graphs"}</button></div>
      {showGraphs ? <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", marginTop: 12 }}>
        <div className="card lift"><h3 style={{ marginTop: 0 }}>Attendance trend</h3><AreaChart data={calc.trend} label="Present + late as % of marked, last 30 school days" /></div>
        <div className="card lift"><h3 style={{ marginTop: 0 }}>Fee collection</h3><Bars rows={calc.feeBars} /><p className="small muted" style={{ marginTop: 8 }}>Teal = collected · amber = still pending this month (expected {fmtRs(calc.feesMonth + calc.pendingAmount)}).</p></div>
        <div className="card lift"><h3 style={{ marginTop: 0 }}>Students by campus</h3><Donut parts={calc.campusParts} /><p className="small muted" style={{ marginTop: 8 }}>“Single / merged” means no separate campus — one mixed campus.</p></div>
      </div> : null}
    </> : null}

    <h2><Sparkles size={19} style={{ verticalAlign: -3, color: "var(--gold-dark)" }} /> Needs attention today</h2>
    <div className="grid g3">
      <div className="card lift insight"><span className="i-icon red"><TriangleAlert size={21} /></span><div style={{ flex: 1, minWidth: 0 }}>
        <div className="between"><b>Absent today</b><span className="badge bad">{calc.absentToday.length}</span></div>
        {calc.absentToday.length ? calc.absentToday.slice(0, 3).map((s: any) => <div key={s.id} className="small"><Link href={`/students/${s.id}`}>{s.full_name}</Link> <span className="muted">· {className(d.classes, s.class_id)}</span></div>) : <p className="small muted">Nobody absent — or attendance not marked yet.</p>}
        <div className="row" style={{ marginTop: 8 }}><Link className="btn small ghost" href="/attendance">Mark attendance <ChevronRight size={14} /></Link>{calc.absentToday.length ? <Link className="btn small gold" href="/whatsapp">WhatsApp parents</Link> : null}</div>
      </div></div>
      {feesView ? <div className="card lift insight"><span className="i-icon amber"><Wallet size={21} /></span><div style={{ flex: 1, minWidth: 0 }}>
        <div className="between"><b>Fees pending</b><span className="badge warn">{calc.pendingStudents.length} students</span></div>
        <div style={{ fontSize: 22, fontWeight: 800 }} className="num">{fmtRs(calc.pendingAmount)}</div>
        <p className="small muted">still to collect this month</p>
        <div className="row" style={{ marginTop: 8 }}><Link className="btn small ghost" href="/fees">Open fee desk <ChevronRight size={14} /></Link></div>
      </div></div> : null}
      <div className="card lift insight"><span className="i-icon gold"><FileWarning size={21} /></span><div style={{ flex: 1, minWidth: 0 }}>
        <div className="between"><b>Weak students</b><span className="badge gold">avg &lt; 55%</span></div>
        {calc.weak.length ? calc.weak.map((x: any) => <div key={x.s.id} className="small"><Link href={`/students/${x.s.id}`}>{x.s.full_name}</Link> <span className="muted">· average {Math.round(x.avg)}%</span></div>) : <p className="small muted">No weak averages recorded yet.</p>}
        <div className="row" style={{ marginTop: 8 }}><Link className="btn small ghost" href="/results">Result cards <ChevronRight size={14} /></Link></div>
      </div></div>
      <div className="card lift insight"><span className="i-icon teal"><ClipboardList size={21} /></span><div style={{ flex: 1, minWidth: 0 }}>
        <div className="between"><b>Upcoming tests</b><span className="badge">{calc.upcoming.length}</span></div>
        {calc.upcoming.slice(0, 3).map((t: any) => <div key={t.id} className="small"><Link href={`/tests`}>{t.title}</Link> <span className="muted">· {String(t.test_date || "").slice(0, 10)}</span></div>)}
        {!calc.upcoming.length ? <p className="small muted">Nothing scheduled.</p> : null}
      </div></div>
            <div className="card lift insight"><span className="i-icon red"><TrendingDown size={21} /></span><div style={{ flex: 1, minWidth: 0 }}>
        <div className="between"><b>Falling marks</b><span className="badge bad">dropped ≥15%</span></div>
        {calc.falling.length ? calc.falling.map((x: any) => <div key={x.s.id} className="small"><Link href={`/students/${x.s.id}?tab=tests`}>{x.s.full_name}</Link> <span className="muted">· −{x.drop}% · latest {x.lastPct}%</span></div>) : <p className="small muted">No sharp drops in recent tests.</p>}
      </div></div>
      <div className="card lift insight"><span className="i-icon amber"><UserX size={21} /></span><div style={{ flex: 1, minWidth: 0 }}>
        <div className="between"><b>Chronic absentees</b><span className="badge warn">5+ absent</span></div>
        {calc.chronic.length ? calc.chronic.map((x: any) => <div key={x.s.id} className="small"><Link href={`/students/${x.s.id}?tab=attendance`}>{x.s.full_name}</Link> <span className="muted">· {x.n} days absent · {className(d.classes, x.s.class_id)}</span></div>) : <p className="small muted">Nobody at 5+ absences.</p>}
        <div className="row" style={{ marginTop: 8 }}>{calc.chronic.length ? <Link className="btn small gold" href="/whatsapp">WhatsApp parents</Link> : null}</div>
      </div></div>
      {feesView ? <div className="card lift insight"><span className="i-icon gold"><HandCoins size={21} /></span><div style={{ flex: 1, minWidth: 0 }}>
        <div className="between"><b>Top fee defaulters</b><span className="badge warn">{calc.pendingStudents.length} pending</span></div>
        {calc.topDefaulters.length ? calc.topDefaulters.map((x: any) => <div key={x.s.id} className="small"><Link href={`/students/${x.s.id}?tab=fees`}>{x.s.full_name}</Link> <span className="muted">· due <b className="num">{fmtRs(x.due)}</b></span></div>) : <p className="small muted">Everyone is fee-clear this month.</p>}
        <div className="row" style={{ marginTop: 8 }}><Link className="btn small ghost" href="/fees">Open fee desk <ChevronRight size={14} /></Link></div>
      </div></div> : null}
      <div className="card lift insight"><span className="i-icon "><CalendarRange size={21} /></span><div style={{ flex: 1, minWidth: 0 }}>
        <div className="between"><b>Timetable clashes today</b><span className={`badge ${calc.clashes ? "bad" : "ok"}`}>{calc.clashes ? calc.clashes : "clear"}</span></div>
        <p className="small muted">{calc.clashes ? "A teacher has two lectures in the same period today — fix from the Timetable." : "No teacher is double-booked today."}</p>
        <div className="row" style={{ marginTop: 8 }}><Link className="btn small ghost" href="/timetable">Timetable <ChevronRight size={14} /></Link></div>
      </div></div>
      <div className="card lift insight"><span className="i-icon green"><UserPlus size={21} /></span><div style={{ flex: 1, minWidth: 0 }}>
        <div className="between"><b>Admissions pipeline</b><span className="badge num">{calc.admBy.enquiry + calc.admBy.trial} open</span></div>
        <div className="small"><span className="badge">Enquiry {calc.admBy.enquiry}</span> <span className="badge gold">Trial {calc.admBy.trial}</span> <span className="badge ok">Admitted {calc.admBy.admitted}</span></div>
        <div className="row" style={{ marginTop: 8 }}><Link className="btn small ghost" href="/admissions">Pipeline <ChevronRight size={14} /></Link></div>
      </div></div>
      <div className="card lift insight"><span className="i-icon teal"><Gauge size={21} /></span><div style={{ flex: 1, minWidth: 0 }}>
        <div className="between"><b>Class attendance today</b><span className="badge num">{calc.runningNow} periods live now</span></div>
        {calc.classToday.length ? calc.classToday.map((x: any) => <div key={x.c.id} className="row" style={{ margin: "6px 0", alignItems: "center" }}><Link className="small linkname" style={{ width: 150, flex: "none", minWidth: 0 }} href={`/classes/${x.c.id}?tab=attendance`}>{className(d.classes, x.c.id)}</Link><span className="bar" style={{ flex: 1, height: 8 }}><i style={{ width: x.pct + "%", background: x.pct >= 75 ? undefined : "#b45309" }} /></span><span className="badge num" style={{ flex: "none" }}>{x.pct}%</span></div>) : <p className="small muted">Attendance not marked yet today.</p>}
      </div></div>
      {trialSoon !== null && trialSoon < 7 ? <div className="card lift insight"><span className="i-icon amber"><GraduationCap size={21} /></span><div><b>Trial ending soon</b><p className="small muted">{trialSoon < 0 ? "Trial days finished — ask Abdullah to add days." : `${Math.ceil(trialSoon)} day(s) left. Ask Abdullah to add days or convert to paid.`}</p></div></div> : null}
      {manager ? <div className="card lift insight"><span className="i-icon green"><UserCheck size={21} /></span><div style={{ flex: 1 }}>
        <div className="between"><b>Today board</b><span className="badge ok">live</span></div>
        <div className="small">Boys campus present: <b>{calc.boysAtt}</b> · Girls campus: <b>{calc.girlsAtt}</b></div>
        <div className="small">Periods running today: <b>{calc.slotsToday.length}</b> · Fees today: <b>{fmtRs(calc.feesToday)}</b></div>
        <div className="row" style={{ marginTop: 8 }}><Link className="btn small ghost" href="/timetable">Timetable <ChevronRight size={14} /></Link><Link className="btn small ghost" href="/attendance">Register <ChevronRight size={14} /></Link></div>
      </div></div> : null}
    </div>

    <h2>Quick actions</h2>
    <div className="grid g3">
      {[
        { href: "/attendance", icon: CalendarCheck2, t: "Mark attendance", s: "One-tap roster for today", gold: false },
        { href: "/students", icon: Users, t: "Students", s: "Browse, add or import", gold: true },
        { href: "/fees", icon: Wallet, t: "Take fee", s: "Receipt prints instantly", gold: false },
        { href: "/tests", icon: ClipboardList, t: "Tests & marks", s: "Schedule or enter marks", gold: false },
        { href: "/whatsapp", icon: Megaphone, t: "WhatsApp parents", s: "Absent + fee reminders", gold: false },
        { href: "/results", icon: Sparkles, t: "Result cards", s: "Printable class reports", gold: false },
      ].map((x, i) => (
        <Link key={x.href + x.t} href={x.href} className="card lift ui-in" style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", textDecoration: "none", color: "var(--ink)", animationDelay: `${i * 40}ms` }}>
          <span className={`sec-ico ${x.gold ? "gold" : ""}`}><x.icon size={20} /></span>
          <span style={{ flex: 1, minWidth: 0 }}><b>{x.t}</b><div className="small muted">{x.s}</div></span>
          <ChevronRight size={18} style={{ color: "var(--gold-dark)", flex: "none" }} />
        </Link>
      ))}
    </div>
    <h2>Latest notices</h2>
    <div className="card lift">{d.announcements.length ? d.announcements.slice(0, 5).map((a: any) => <Link key={a.id} href="/announcements" style={{ display: "block", borderBottom: "1px solid var(--line)", padding: "7px 0", color: "var(--ink)" }}><b>{a.title}</b> <span className="badge gold">{a.kind}</span><div className="small muted">{a.body}</div></Link>) : <p className="muted">No notice yet. <Link href="/announcements">Add one →</Link></p>}</div>
    <p className="small muted" style={{ marginTop: 14 }}>Tip: press <b>Ctrl + K</b> anywhere to search any student, teacher or class and jump straight to the record.</p>
  </Shell></Gate>;
}
