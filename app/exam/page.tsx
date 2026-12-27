"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp } from "@/lib/store";
import { fetchAll, className } from "@/lib/data";
import { PageHeader, EmptyState, SkeletonCards, SkeletonHero } from "@/components/ui";
import { CalendarClock, FileCheck2, TriangleAlert, FileText, ArrowRight, Award } from "lucide-react";

export default function Exam() {
  const { profile, scopeOrg, ownerId } = useApp();
  const [d, setD] = useState<any>(null);
  useEffect(() => { if (profile) fetchAll(scopeOrg(), ownerId(), profile).then(setD); }, [profile]); // eslint-disable-line
  if (!d) return <Gate><Shell title="Exam Controller"><SkeletonHero /><SkeletonCards count={3} /></Shell></Gate>;
  const upcoming = d.tests.filter((t: any) => t.status === "scheduled").sort((a: any, b: any) => String(a.test_date) < String(b.test_date) ? -1 : 1);
  const done = d.tests.filter((t: any) => t.status === "done").length;
  const byDate: Record<string, any[]> = {}; upcoming.forEach((t: any) => { const k = String(t.test_date || "").slice(0, 10); (byDate[k] = byDate[k] || []).push(t); });
  const clash = Object.entries(byDate).filter(([, v]) => v.length > 1);
  return <Gate roles={["exam_controller", "principal"]}><Shell title="Exam Controller" sub="Month planner, admit list and result readiness.">
    <PageHeader icon={CalendarClock} title="Exam Controller" sub="Month planner, admit-card lists and result readiness — clashes flag themselves."
      stats={[
        { icon: CalendarClock, label: "Scheduled", value: upcoming.length, sub: "upcoming tests" },
        { icon: FileCheck2, label: "Done", value: done, sub: "marks entered" },
        { icon: TriangleAlert, label: "Same-day clashes", value: clash.length, sub: clash.length ? "needs rescheduling" : "all clear" },
      ]}
      actions={<Link className="btn gold add-btn noprint" href="/tests"><CalendarClock size={16} /> Schedule test</Link>} />
    {clash.map(([date, v]: any) => <div key={date} className="msgbar err ui-in" style={{ background: "#fdf6e9", borderColor: "#ecd9a8", color: "#7c5a10" }}><TriangleAlert size={18} /><span><b>{date}</b>: {v.length} tests on the same day — consider rescheduling from the Tests page.</span></div>)}
    <div className="sec-head"><span className="sec-ico"><CalendarClock size={19} /></span><h2 style={{ margin: 0 }}>Upcoming — admit-card list</h2><span className="sp" /><Link className="btn small ghost" href="/tests">Schedule / reschedule <ArrowRight size={14} /></Link></div>
    {!upcoming.length ? <EmptyState icon={FileText} title="Nothing scheduled" text="No upcoming tests. Create one from the Tests page and it lands here with its admit list." actionLabel="Open Tests" onAction={() => location.assign("/tests")} />
      : <div className="card" style={{ padding: 6 }}>{upcoming.map((t: any, i: number) => (
        <div key={t.id} className="row-item ui-in" style={{ alignItems: "flex-start", animationDelay: `${Math.min(i * 40, 320)}ms` }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{t.title}</b> <span className="badge gold">{t.test_type}</span>
            <div className="small muted" style={{ marginTop: 3 }}><Link className="linkname" href={`/classes/${t.class_id}`}>{className(d.classes, t.class_id)}</Link> · <span className="num">{String(t.test_date || "").slice(0, 10)}</span> · <span className="num">{t.max_marks} marks</span></div>
            <div className="small" style={{ marginTop: 5 }}>Students: {(() => { const ss = d.students.filter((s: any) => s.class_id === t.class_id); return ss.length ? ss.map((s: any, i2: number) => <span key={s.id}><Link className="linkname" href={`/students/${s.id}`}>{s.full_name}</Link>{i2 < ss.length - 1 ? ", " : ""}</span>) : "—"; })()}</div>
          </div>
          <span className="badge num">{String(t.test_date || "").slice(5, 10)}</span>
        </div>))}</div>}
    <p style={{ marginTop: 18 }}><Link className="btn" href="/tests">Schedule / reschedule tests</Link> <Link className="btn gold" href="/results"><Award size={16} /> Result cards</Link></p>
  </Shell></Gate>;
}
