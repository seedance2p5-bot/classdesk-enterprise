"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp } from "@/lib/store";
import { fetchAll, className, fmtRs } from "@/lib/data";
import { percent, holidayDates } from "@/lib/attendance";
import { waLink, fillTemplate } from "@/lib/whatsapp";
import { supabase } from "@/lib/supabase";
import { classSuffix } from "@/lib/flex";
import { PageHeader, Toolbar, EmptyState, SkeletonHero, SkeletonCards } from "@/components/ui";
import { Award, Printer, MessageCircle, GraduationCap, CalendarCheck2, Wallet, Search } from "lucide-react";

export default function Results() {
  const { profile, org, scopeOrg, ownerId } = useApp();
  const [d, setD] = useState<any>(null);
  const [cls, setCls] = useState(""); const [type, setType] = useState(""); const [subject, setSubject] = useState(""); const [studentId, setStudentId] = useState("");
  const [allAtt, setAllAtt] = useState<any[]>([]);
  useEffect(() => { if (profile) { fetchAll(scopeOrg(), ownerId(), profile).then((x) => { setD(x); if (x.classes[0]) setCls(x.classes[0].id); }); supabase.from("attendance").select("*").then(({ data }) => setAllAtt(data || [])); } }, [profile]); // eslint-disable-line
  if (!d) return <Gate><Shell title="Results"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const tests = d.tests.filter((t: any) => (!cls || t.class_id === cls) && (!type || t.test_type === type) && (!subject || t.subject_id === subject));
  const students = d.students.filter((s: any) => !cls || s.class_id === cls);
  const sel = students.find((s: any) => s.id === studentId) || students[0];
  const rows = sel ? tests.map((t: any) => { const m = d.marks.find((x: any) => x.test_id === t.id && x.student_id === sel.id); return { t, m }; }).filter((r: any) => r.m) : [];
  const total = rows.reduce((a: any, r: any) => a + Number(r.m.marks_obtained || 0), 0); const maxTot = rows.reduce((a: any, r: any) => a + Number(r.t.max_marks), 0);
  const pct = maxTot ? Math.round((total / maxTot) * 100) : 0;
  const attPct = sel ? percent(allAtt.filter((a: any) => a.student_id === sel.id), holidayDates(d.holidays, sel.class_id)) : 0;
  const feesPaid = sel ? d.fees.filter((f: any) => f.student_id === sel.id).reduce((a: any, f: any) => a + Number(f.amount), 0) : 0;
  const wa = sel ? waLink(sel.parent_whatsapp, fillTemplate("Assalam-o-Alaikum, {parent}. Result of {student}: {marks} in {tests} tests at {org}. Attendance {pct}%. — {org}", { parent: sel.parent_name || "", student: sel.full_name, marks: rows.length ? `${total}/${maxTot}` : "—", tests: String(rows.length), org: org?.name || "", pct: String(attPct) })) : "";
  const pctCls = (v: number) => v >= 80 ? "badge ok" : v >= 55 ? "badge gold" : "badge bad";
  const doneTests = d.tests.filter((t: any) => t.status === "done").length;
  return <Gate><Shell title="Result cards & attendance cards" sub="Single, combined, by type/subject/term. Print or WhatsApp.">
    <PageHeader icon={Award} title="Result cards" sub="Pick a student — the card builds itself. Print it, save as PDF, or WhatsApp the parent."
      stats={[
        { icon: Award, label: "Tests done", value: doneTests, sub: `of ${d.tests.length} total` },
        { icon: GraduationCap, label: "Students", value: students.length, sub: cls ? className(d.classes, cls) : "all classes" },
        { icon: CalendarCheck2, label: "Attendance data", value: allAtt.length ? "live" : "—", sub: "holidays excluded" },
      ]} />
    <Toolbar>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <select className="inp" style={{ maxWidth: 215 }} value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Class"><option value="">All classes</option>{d.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}</select>
        <select className="inp" style={{ maxWidth: 160 }} value={type} onChange={(e) => setType(e.target.value)} aria-label="Test type"><option value="">All types</option>{["weekly", "monthly", "quiz", "assignment", "term", "final"].map((x) => <option key={x}>{x}</option>)}</select>
        <select className="inp" style={{ maxWidth: 180 }} value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject"><option value="">All subjects</option>{d.subjects.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <span className="search-wrap" style={{ maxWidth: 260 }}><Search size={16} /><select className="inp" style={{ border: 0, padding: 0, minHeight: 0 }} value={sel?.id || ""} onChange={(e) => setStudentId(e.target.value)} aria-label="Student">{students.map((s: any) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></span>
      </div>
      <div className="row noprint" style={{ marginTop: 10 }}>
        <button className="btn gold" onClick={() => window.print()}><Printer size={16} /> Print / save card</button>
        {sel?.parent_whatsapp ? <a className="btn" href={wa} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp result text</a> : null}
      </div>
    </Toolbar>
    {/* ===== Print result card — markup unchanged by design (v3.4 rule: print cards identical) ===== */}
    {sel ? <div className="card" style={{ marginTop: 8, maxWidth: 820, marginLeft: "auto", marginRight: "auto", borderTop: "6px solid var(--gold)", padding: "26px 28px" }}>
      <div className="between"><div><div style={{ fontWeight: 800, fontSize: 22, fontFamily: "Georgia,serif" }}>{org?.name || "ClassDesk"}</div><div className="small muted">Result Card {sel.is_sample ? "· SAMPLE" : ""}</div></div><div className="small">Class: <b>{className(d.classes, sel.class_id)}</b> · Roll {sel.roll_no || "—"}</div></div>
      <div style={{ textAlign: "center", margin: "16px 0 4px" }}><div style={{ fontFamily: "Georgia,serif", fontSize: 27, fontWeight: 800 }}>{sel.full_name}</div><div className="small muted">Combined result · {rows.length} test(s) in filter</div></div>
      <div style={{ overflowX: "auto", marginTop: 12 }}><table className="responsive"><thead><tr><th>Test</th><th>Type</th><th>Subject</th><th>Date</th><th>Marks</th><th>Result</th></tr></thead><tbody>{rows.map(({ t, m }: any) => <tr key={m.id}><td data-label="Test"><b>{t.title}</b></td><td data-label="Type"><span className="badge gold">{t.test_type}</span></td><td data-label="Subject">{d.subjects.find((s: any) => s.id === t.subject_id)?.name || "—"}</td><td data-label="Date" className="num">{String(t.test_date || "").slice(0, 10)}</td><td data-label="Marks" className="num"><b>{m.marks_obtained}/{t.max_marks}</b></td><td data-label="Result">{Number(m.marks_obtained) >= Number(t.pass_marks) ? <span className="badge ok">Pass</span> : <span className="badge bad">Fail</span>}</td></tr>)}
      {!rows.length ? <tr><td colSpan={6} className="muted">No marks in this filter.</td></tr> : null}</tbody></table></div>
      <div className="grid g3" style={{ marginTop: 16 }}>
        <div className="kpi" style={{ background: "var(--teal-50)", borderRadius: 12, padding: "12px 14px" }}><span className="stat-lbl"><GraduationCap size={14} /> Total</span><span className="stat-num num">{total}/{maxTot} <span className={pctCls(pct)}>{pct}%</span></span></div>
        <div className="kpi" style={{ background: "var(--teal-50)", borderRadius: 12, padding: "12px 14px" }}><span className="stat-lbl"><CalendarCheck2 size={14} /> Attendance</span><span className="stat-num num">{attPct}%</span><span className="small muted">holidays excluded</span></div>
        <div className="kpi" style={{ background: "var(--teal-50)", borderRadius: 12, padding: "12px 14px" }}><span className="stat-lbl"><Wallet size={14} /> Fees paid</span><span className="stat-num num">{fmtRs(feesPaid)}</span><span className="small muted">all time</span></div>
      </div>
      <p className="small muted" style={{ marginTop: 14 }}>Monthly attendance card: open <Link className="linkname" href={`/students/${sel.id}`}>student profile</Link> → Attendance for the full-year calendar. Parent link shows the same latest performance.</p></div>
    : <div style={{ marginTop: 16 }}><EmptyState icon={Award} title="No student in this class" text="Choose another class or add students first." /></div>}
    <div className="sec-head"><span className="sec-ico"><GraduationCap size={19} /></span><h2 style={{ margin: 0 }}>Class summary</h2></div>
    <div className="card" style={{ overflowX: "auto", padding: 6 }}><table className="responsive"><thead><tr><th>Student</th><th>Tests</th><th>Average %</th><th>Attendance %</th></tr></thead><tbody>{students.map((s: any) => { const ms = tests.flatMap((t: any) => { const m = d.marks.find((x: any) => x.test_id === t.id && x.student_id === s.id); return m ? [{ m, t }] : []; }); const avg = ms.length ? Math.round(ms.reduce((a: any, r: any) => a + Number(r.m.marks_obtained) / Number(r.t.max_marks) * 100, 0) / ms.length) : 0; return <tr key={s.id}><td data-label="Student"><Link className="linkname" href={`/students/${s.id}`}>{s.full_name}</Link></td><td data-label="Tests" className="num">{ms.length}</td><td data-label="Average %"><span className={pctCls(avg) + " num"}>{avg}%</span></td><td data-label="Attendance %" className="num">{percent(allAtt.filter((a: any) => a.student_id === s.id), holidayDates(d.holidays, s.class_id))}%</td></tr>; })}</tbody></table>{!students.length ? <div className="empty" style={{ border: 0, padding: "18px 10px" }}><b>No students in this class</b></div> : null}</div>
  </Shell></Gate>;
}
