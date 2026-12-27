"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp } from "@/lib/store";
import { fetchAll, fmtRs, className } from "@/lib/data";
import { downloadCSV } from "@/lib/csv";
import { percent, holidayDates } from "@/lib/attendance";
import { supabase } from "@/lib/supabase";
import { PageHeader, EmptyState, SkeletonCards, SkeletonHero, useToast, Avatar } from "@/components/ui";
import { FileSpreadsheet, Banknote, Database, BarChart3, Users, ClipboardList, Crown } from "lucide-react";

export default function Reports() {
  const { profile, org, scopeOrg, ownerId } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null); const [show, setShow] = useState(true); const [allAtt, setAllAtt] = useState<any[]>([]);
  useEffect(() => { if (profile) { fetchAll(scopeOrg(), ownerId(), profile).then(setD); supabase.from("attendance").select("*").then(({ data }) => setAllAtt(data || [])); } }, [profile]); // eslint-disable-line
  if (!d) return <Gate><Shell title="Reports"><SkeletonHero /><SkeletonCards count={3} /></Shell></Gate>;
  const manager = ["super_admin", "principal", "hr", "accountant"].includes(profile?.role || "");
  const best = [...d.students].map((s: any) => { const ms = d.marks.filter((m: any) => m.student_id === s.id); const avg = ms.length ? Math.round(ms.reduce((a: number, m: any) => { const t = d.tests.find((x: any) => x.id === m.test_id); return a + (t ? Number(m.marks_obtained) / Number(t.max_marks) * 100 : 0); }, 0) / ms.length) : 0; return { s, avg, att: percent(allAtt.filter((a: any) => a.student_id === s.id), holidayDates(d.holidays, s.class_id)) }; }).sort((a: any, b: any) => b.avg - a.avg);
  const feeTotal = d.fees.reduce((a: number, f: any) => a + Number(f.amount || 0), 0);
  const avgAtt = best.length ? Math.round(best.reduce((a: number, r: any) => a + r.att, 0) / best.length) : 0;
  async function backup() {
    toast.info("Preparing backup…", "Collecting every table in this organisation.");
    const oid = scopeOrg(); const tables = ["students", "classes", "attendance", "tests", "marks", "fee_transactions", "holidays", "timetable_slots", "announcements", "profiles"];
    const out: any = { exported_at: new Date().toISOString(), organization: org?.name || "" };
    for (const t of tables) { const q = oid ? supabase.from(t).select("*").eq("organization_id", oid) : supabase.from(t).select("*"); const { data } = await q; out[t] = data || []; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" })); a.download = "classdesk-backup.json"; a.click();
    toast.success("Backup downloaded", `${Object.keys(out).length - 2} tables · classdesk-backup.json`);
  }
  const pctCls = (v: number) => v >= 80 ? "badge ok" : v >= 55 ? "badge gold" : "badge bad";
  return <Gate><Shell title="Reports & analytics" sub={manager ? "Graphs for managers. Teachers see simple lists." : "Simple lists for teachers."}>
    <PageHeader icon={BarChart3} title="Reports & analytics" sub={manager ? "Performance leaderboards, attendance and fee totals — export anytime." : "Simple, honest lists for teachers."}
      stats={[
        { icon: Users, label: "Students", value: best.length, sub: "in this report" },
        { icon: ClipboardList, label: "Avg attendance", value: `${avgAtt}%`, sub: "all students" },
        { icon: Banknote, label: "Fees collected", value: fmtRs(feeTotal), sub: "all time in data" },
      ]}
      actions={<><button className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.45)", background: "rgba(255,255,255,.08)" }} onClick={() => downloadCSV("results.csv", best.map((r: any) => ({ name: r.s.full_name, class: className(d.classes, r.s.class_id), avg_pct: r.avg, attendance_pct: r.att })))}><FileSpreadsheet size={16} /> Results CSV</button>
        <button className="btn gold" onClick={backup}><Database size={16} /> Backup JSON</button></>} />
    {manager ? <>
      <div className="sec-head"><span className="sec-ico"><Crown size={19} /></span><h2 style={{ margin: 0 }}>Top performers</h2><span className="sp" /><button className="btn small ghost" onClick={() => setShow(!show)}>{show ? "Hide graphs" : "Show graphs"}</button></div>
      {show ? <div className="card" style={{ marginTop: 0 }}>{best.slice(0, 8).map((r: any, i: number) => (
        <div key={r.s.id} className="row row-in" style={{ margin: "10px 0", alignItems: "center", animationDelay: `${i * 50}ms` }}>
          <Avatar name={r.s.full_name} size={30} /><Link className="linkname small" style={{ width: 150, flex: "none", minWidth: 0 }} href={`/students/${r.s.id}`}>{r.s.full_name}</Link>
          <span className="bar" style={{ flex: 1 }}><i style={{ width: r.avg + "%" }} /></span><span className={pctCls(r.avg) + " num"} style={{ flex: "none" }}>{r.avg}%</span></div>))}{!best.length ? <p className="muted">No students yet.</p> : null}</div> : null}
    </> : null}
    <div className="sec-head"><span className="sec-ico gold"><FileSpreadsheet size={19} /></span><h2 style={{ margin: 0 }}>Everyone analytics</h2><span className="sp" /><button className="btn small ghost" onClick={() => downloadCSV("fees.csv", d.fees.map((f: any) => ({ receipt: f.receipt_no, student: d.students.find((s: any) => s.id === f.student_id)?.full_name || "", amount: f.amount, kind: f.kind, month: f.month_label })))}>Export fees CSV</button></div>
    {!best.length ? <EmptyState icon={BarChart3} title="No students yet" text="Analytics appear once students and marks exist." />
      : <div className="card" style={{ overflowX: "auto", padding: 6 }}><table className="responsive"><thead><tr><th>Student</th><th>Class</th><th>Average %</th><th>Attendance %</th><th>Fees paid</th></tr></thead><tbody>{best.map((r: any) => (
        <tr key={r.s.id}><td data-label="Student"><span className="row" style={{ gap: 8, flexWrap: "nowrap" }}><Avatar name={r.s.full_name} size={28} /><Link className="linkname" href={`/students/${r.s.id}`}>{r.s.full_name}</Link></span></td>
          <td data-label="Class">{d.classes.find((c: any) => c.id === r.s.class_id) ? <Link className="linkname" href={`/classes/${r.s.class_id}`}>{className(d.classes, r.s.class_id)}</Link> : className(d.classes, r.s.class_id)}</td>
          <td data-label="Average %"><span className={pctCls(r.avg) + " num"}>{r.avg}%</span></td><td data-label="Attendance %" className="num">{r.att}%</td>
          <td data-label="Fees paid" className="num">{fmtRs(d.fees.filter((f: any) => f.student_id === r.s.id).reduce((a: number, f: any) => a + Number(f.amount), 0))}</td></tr>))}</tbody></table></div>}
    <p className="small muted" style={{ marginTop: 12 }}>Restore backup: this app never deletes history by backup — to restore, re-import CSVs or ask Super Admin to restore from a version tag (code) + database snapshot. Backup JSON is your offline copy.</p>
  </Shell></Gate>;
}
