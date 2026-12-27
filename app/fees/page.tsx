"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll, className, fmtRs } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { waLink, fillTemplate } from "@/lib/whatsapp";
import { Modal, Drawer, Field, ChipSelect, PageHeader, AddBtn, FAB, EmptyState, SkeletonCards, SkeletonHero, Avatar, useToast } from "@/components/ui";
import { Wallet, Receipt, Printer, MessageCircle, Bell, CalendarDays, Users, CircleCheck, CircleAlert, HandCoins, Search } from "lucide-react";

const KIND_LABEL: Record<string, string> = { monthly: "Monthly fee", partial: "Partial payment", installment: "Installment", upfront: "X-month upfront" };

export default function Fees() {
  const { profile, org, scopeOrg, ownerId, refreshOrg, canWrite, can } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [f, setF] = useState<any>({ student_id: "", amount: "", kind: "monthly", month_label: "", note: "" });
  const [receipt, setReceipt] = useState<any>(null); const [drawerFee, setDrawerFee] = useState<any>(null);
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");
  const [dueQ, setDueQ] = useState(""); const [dueCls, setDueCls] = useState(""); const [dueVis, setDueVis] = useState(12);
  const [feeQ, setFeeQ] = useState(""); const [feeMo, setFeeMo] = useState(""); const [feeKind, setFeeKind] = useState(""); const [feeVis, setFeeVis] = useState(30); const [grpMo, setGrpMo] = useState(false);
  useEffect(() => { setDueVis(12); }, [dueQ, dueCls]);
  useEffect(() => { setFeeVis(30); }, [feeQ, feeMo, feeKind, grpMo]);

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then((x) => { setD(x); if (x.students[0] && !f.student_id) setF((p: any) => ({ ...p, student_id: x.students[0].id })); });
  useEffect(() => { if (profile) { if (!f.month_label) setF((p: any) => ({ ...p, month_label: new Date().toISOString().slice(0, 7) })); load(); } }, [profile]); // eslint-disable-line

  async function collect(e: any) {
    e.preventDefault(); setFerr("");
    if (!f.student_id) { setFerr("Choose a student first."); return; }
    if (!Number(f.amount) || Number(f.amount) <= 0) { setFerr("Enter an amount greater than zero."); return; }
    setBusy(true);
    const no = "R-" + Date.now().toString().slice(-6);
    const { data, error } = await supabase.from("fee_transactions").insert({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: f.student_id, amount: Number(f.amount), kind: f.kind, month_label: f.month_label, receipt_no: no, received_by: profile?.id, note: f.note }).select().single();
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not save fee", error.message); return; }
    await audit(profile, scopeOrg(), "fee_collected", "fee", `${no} Rs ${f.amount}`);
    const stu = d.students.find((s: any) => s.id === f.student_id);
    setReceipt({ ...data, student: stu });
    toast.success("Fee collected", `${fmtRs(data.amount)} · ${stu?.full_name || ""} · ${no}`);
    setF({ ...f, amount: "", note: "" }); setOpen(false); load();
  }
  async function toggleReminders(v: boolean) {
    if (org) await supabase.from("organizations").update({ fee_reminders_on: v }).eq("id", org.id);
    await refreshOrg();
    toast.success(v ? "Fee reminders ON" : "Fee reminders OFF", v ? "Due students get one-tap WhatsApp reminders." : "Reminder buttons are hidden.");
  }

  if (!d) return <Gate roles={["principal", "accountant", "reception", "solo_teacher", "teacher", "class_incharge"]}><Shell title="Fees"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const today = new Date().toISOString().slice(0, 10);
  const tSum = d.fees.filter((x: any) => String(x.created_at).slice(0, 10) === today).reduce((a: any, x: any) => a + Number(x.amount), 0);
  const mSum = d.fees.filter((x: any) => String(x.created_at).slice(0, 7) === today.slice(0, 7)).reduce((a: any, x: any) => a + Number(x.amount), 0);
  const dueFor = (s: any) => { const paid = d.fees.filter((x: any) => x.student_id === s.id && String(x.month_label).startsWith(today.slice(0, 7))).reduce((a: any, x: any) => a + Number(x.amount), 0); const due = Number(s.monthly_fee || 0) * (1 - Number(s.discount_pct || 0) / 100); return Math.max(0, due - paid); };
  const dueList = d.students.filter((s: any) => (s.is_active ?? true) && dueFor(s) > 0);
  const dueTotal = dueList.reduce((a: number, s: any) => a + dueFor(s), 0);
  const stuById = new Map<string, any>((d.students || []).map((s: any) => [s.id, s]));
  const dueFiltered = dueList.filter((s: any) => (!dueQ.trim() || s.full_name.toLowerCase().includes(dueQ.trim().toLowerCase()) || String(s.roll_no || "").toLowerCase().includes(dueQ.trim().toLowerCase())) && (!dueCls || s.class_id === dueCls));
  const dueShown = dueFiltered.slice(0, dueVis);
  const feeMonths: string[] = ([...new Set((d.fees || []).map((x: any) => String(x.month_label || "")).filter((v: string) => !!v))] as string[]).sort().reverse();
  const feeKinds: string[] = [...new Set((d.fees || []).map((x: any) => String(x.kind || "")).filter((v: string) => !!v))] as string[];
  const feeFiltered = [...(d.fees || [])].filter((x: any) => (!feeMo || x.month_label === feeMo) && (!feeKind || x.kind === feeKind) && (!feeQ.trim() || String(x.receipt_no || "").toLowerCase().includes(feeQ.trim().toLowerCase()) || (stuById.get(x.student_id)?.full_name || "").toLowerCase().includes(feeQ.trim().toLowerCase()))).sort((a: any, b: any) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
  const selStu = d.students.find((s: any) => s.id === f.student_id);
  const openCollect = () => { setFerr(""); setOpen(true); };

  return <Gate roles={["principal", "accountant", "reception", "solo_teacher", "teacher", "class_incharge"]}><Shell title="Fees" sub="Partial, installments, monthly or months upfront. Receipt every time.">
    <PageHeader icon={Wallet} title="Fees" sub="Collect monthly fees, partials and installments — a numbered receipt every time."
      stats={[
        { icon: CalendarDays, label: "Today", value: fmtRs(tSum), sub: "collected today" },
        { icon: Wallet, label: "Collected this month", value: fmtRs(mSum), sub: today.slice(0, 7) },
        { icon: Users, label: "Due now", value: fmtRs(dueTotal), sub: `${dueList.length} student(s) pending` },
      ]}
      actions={canWrite && can("fees", "collect") ? <AddBtn onClick={openCollect}>Take fee</AddBtn> : null} />

    <div className="card lift"><div className="between" style={{ flexWrap: "wrap", gap: 10 }}>
      <span className="card-title" style={{ margin: 0 }}><Bell size={19} /> Fee reminders (org)</span>
      <ChipSelect value={org?.fee_reminders_on ? "on" : "off"} onChange={(v) => toggleReminders(v === "on")} ariaLabel="Fee reminders" options={[{ value: "on", label: "ON" }, { value: "off", label: "OFF" }]} />
    </div>
    <p className="small muted" style={{ marginTop: 6 }}>When ON, every due student below gets a one-tap WhatsApp reminder with the exact amount and month.</p></div>

    {receipt ? <div className="card ui-in" style={{ marginTop: 16, maxWidth: 560, borderTop: "5px solid var(--gold)" }}>
      <div className="between"><b>{org?.name}</b><span className="badge gold num">Receipt {receipt.receipt_no}</span></div>
      <p className="small">Received Rs {receipt.amount} from <b>{receipt.student?.full_name}</b> ({receipt.kind}, {receipt.month_label}).<br />{org?.receipt_footer || ""}</p>
      <button className="btn small noprint" onClick={() => window.print()}><Printer size={15} /> Print receipt</button>
    </div> : null}

    <div className="sec-head"><span className="sec-ico"><Wallet size={19} /></span><h2 style={{ margin: 0 }}>Due this month</h2><span className="sp" /><span className="badge warn num">{dueList.length} pending · {fmtRs(dueTotal)}</span></div>
    <div className="row" style={{ flexWrap: "wrap", marginBottom: 12 }}>
      <span className="search-wrap"><Search size={16} /><input className="inp" placeholder="Search due student or roll…" value={dueQ} onChange={(e) => setDueQ(e.target.value)} aria-label="Search due students" /></span>
      <select className="inp" style={{ maxWidth: 220 }} value={dueCls} onChange={(e) => setDueCls(e.target.value)} aria-label="Due students by class"><option value="">All classes</option>{d.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.section}</option>)}</select>
      <span className="small muted">Showing {dueShown.length} of {dueFiltered.length} due{/*filtered*/}</span>
    </div>
    {!dueList.length ? <EmptyState icon={CircleCheck} title="Nothing due" text="Every student has paid this month. Well done." />
      : !dueFiltered.length ? <EmptyState icon={Search} title="No due student matches" text="Try another name, roll number or class." actionLabel="Clear due filters" onAction={() => { setDueQ(""); setDueCls(""); }} />
      : <div className="grid g3">
        {dueShown.map((s: any, i: number) => (
          <div key={s.id} className="entity-card ui-in" style={{ animationDelay: `${Math.min(i * 45, 400)}ms` }}>
            <Avatar name={s.full_name} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <Link className="ec-title" href={`/students/${s.id}`}>{s.full_name}</Link>
              <span className="ec-meta">{className(d.classes, s.class_id)} · Roll <b className="num">{s.roll_no || "—"}</b> <span className="muted">· ID {String(s.id).slice(0, 8)}</span></span>
              <span className="ec-badges"><span className="badge warn num">{fmtRs(dueFor(s))} due</span>{org?.fee_reminders_on && !s.parent_whatsapp ? <span className="badge warn">No number</span> : null}{!org?.fee_reminders_on ? <span className="small muted">reminders OFF</span> : null}</span>
              {canWrite && org?.fee_reminders_on && s.parent_whatsapp ? <a className="btn small gold" style={{ marginTop: 8, alignSelf: "flex-start" }} target="_blank" rel="noreferrer" href={waLink(s.parent_whatsapp, fillTemplate("Assalam-o-Alaikum, {parent}. Fee Rs {amount} for {student} ({month}) is due. Please deposit. — {org}", { parent: s.parent_name || "", amount: String(dueFor(s)), student: s.full_name, month: today.slice(0, 7), org: org?.name || "" }))}><MessageCircle size={14} /> Remind</a> : null}
            </span>

          </div>
        ))}
      </div>}

    {dueFiltered.length > dueShown.length ? <div className="row" style={{ justifyContent: "center", marginTop: 14 }}><button className="btn gold" onClick={() => setDueVis((v) => v + 12)}>Load more due students ({dueShown.length} of {dueFiltered.length})</button></div> : null}
    <div className="sec-head"><span className="sec-ico gold"><Receipt size={19} /></span><h2 style={{ margin: 0 }}>Fee collections</h2><span className="sp" /><span className="badge num">{feeFiltered.length} receipt(s){feeMo || feeKind || feeQ ? " · filtered" : ""}</span></div>
    <div className="row" style={{ flexWrap: "wrap", marginBottom: 10 }}>
      <span className="search-wrap"><Search size={16} /><input className="inp" placeholder="Search receipt no or student…" value={feeQ} onChange={(e) => setFeeQ(e.target.value)} aria-label="Search receipts" /></span>
      <select className="inp" style={{ maxWidth: 170 }} value={feeMo} onChange={(e) => setFeeMo(e.target.value)} aria-label="Filter by month"><option value="">All months</option>{feeMonths.map((m) => <option key={m} value={m}>{m}</option>)}</select>
      <select className="inp" style={{ maxWidth: 180 }} value={feeKind} onChange={(e) => setFeeKind(e.target.value)} aria-label="Filter by type"><option value="">All types</option>{feeKinds.map((k) => <option key={k} value={k}>{KIND_LABEL[k] || k}</option>)}</select>
      <button type="button" className={grpMo ? "btn small" : "btn small ghost"} onClick={() => setGrpMo(!grpMo)} aria-pressed={grpMo}>Group by month</button>
      {(feeQ || feeMo || feeKind) ? <button className="btn ghost small" onClick={() => { setFeeQ(""); setFeeMo(""); setFeeKind(""); }}>Clear</button> : null}
    </div>
    <div className="card" style={{ overflowX: "auto", padding: 6 }}>
      <table className="responsive"><thead><tr><th>Receipt</th><th>Student</th><th>Type</th><th>Month</th><th>Amount</th><th>Date</th></tr></thead><tbody>
        {(grpMo ? feeFiltered.slice(0, feeVis) : feeFiltered.slice(0, feeVis)).map((x: any, i: number, arr: any[]) => { const stu = stuById.get(x.student_id); const row = <tr key={x.id} onClick={() => setDrawerFee({ ...x, student: stu })} style={{ cursor: "pointer" }} title="View receipt"><td data-label="Receipt" className="num">{x.receipt_no}</td><td data-label="Student">{stu ? <Link className="linkname" href={`/students/${x.student_id}`}>{stu.full_name}</Link> : "—"}<span className="small muted" style={{ display: "block" }}>{stu ? `${className(d.classes, stu.class_id)} · Roll ${stu.roll_no || "—"}` : ""}</span></td><td data-label="Type"><span className="badge">{KIND_LABEL[x.kind] || x.kind}</span></td><td data-label="Month" className="num">{x.month_label}</td><td data-label="Amount" className="num"><b>{fmtRs(x.amount)}</b></td><td data-label="Date" className="num">{String(x.created_at).slice(0, 10)}</td></tr>; if (!grpMo) return row; const prev = arr[i - 1]; const showHead = !prev || prev.month_label !== x.month_label; if (!showHead) return row; const moRows = arr.filter((y: any) => y.month_label === x.month_label); const moTotal = moRows.reduce((a: number, y: any) => a + Number(y.amount || 0), 0); return [<tr key={"gh-" + x.month_label}><td colSpan={6} style={{ background: "#f3efe3", fontWeight: 700 }}>{x.month_label} — {moRows.length} receipt(s) · collected {fmtRs(moTotal)}{moRows.length >= feeVis ? " (shown portion)" : ""}</td></tr>, row]; })}
      </tbody></table>
      {!d.fees.length ? <div className="empty" style={{ border: 0, padding: "18px 10px" }}><b>No collections yet</b></div> : !feeFiltered.length ? <div className="empty" style={{ border: 0, padding: "18px 10px" }}><b>No receipts match your filters</b></div> : null}
    </div>
    {feeFiltered.length > feeVis ? <div className="row" style={{ justifyContent: "center", marginTop: 12 }}><button className="btn gold" onClick={() => setFeeVis((v) => v + 30)}>Load more receipts ({Math.min(feeVis, feeFiltered.length)} of {feeFiltered.length} shown)</button></div> : null}

    {null}

    <Modal open={open} onClose={() => setOpen(false)} title="Take fee" sub="A numbered receipt is created instantly." icon={Receipt} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={collect} disabled={busy}><Receipt size={17} />{busy ? "Saving…" : "Collect & receipt"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={collect}>
        <Field label="Student" icon={Users} required hint={selStu ? `${className(d.classes, selStu.class_id)} · monthly ${fmtRs(selStu.monthly_fee)} · due this month ${fmtRs(dueFor(selStu))}` : undefined}>
          <select className="inp" required value={f.student_id} onChange={(e) => setF({ ...f, student_id: e.target.value })}>{d.classes.map((c: any) => { const mem = d.students.filter((s: any) => s.class_id === c.id); return mem.length ? <optgroup key={c.id} label={`${c.name} ${c.section || ""}`}>{mem.map((s: any) => <option key={s.id} value={s.id}>{s.full_name} — Roll {s.roll_no || "—"}</option>)}</optgroup> : null; })}{d.students.filter((s: any) => !s.class_id).map((s: any) => <option key={s.id} value={s.id}>{s.full_name} — no class</option>)}</select>
        </Field>
        <Field label="Type" icon={Wallet}>
          <ChipSelect value={f.kind} onChange={(v) => setF({ ...f, kind: v })} options={Object.entries(KIND_LABEL).map(([k, v]) => ({ value: k, label: v }))} />
        </Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Amount (Rs)" icon={HandCoins} required><input className="inp" type="number" min="1" required autoFocus value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="e.g. 7500" /></Field>
          <Field label="Month"><input className="inp" type="month" value={f.month_label} onChange={(e) => setF({ ...f, month_label: e.target.value })} /></Field>
        </div>
        <Field label="Note (optional)"><input className="inp" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. paid via bank transfer" /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  
    <Drawer open={!!drawerFee} onClose={() => setDrawerFee(null)} title={`Receipt ${drawerFee?.receipt_no || ""}`} sub={drawerFee ? `${KIND_LABEL[drawerFee.kind] || drawerFee.kind} · ${drawerFee.month_label}` : undefined} icon={Receipt}
      footer={<>{drawerFee?.student?.parent_whatsapp ? <a className="btn gold" target="_blank" rel="noreferrer" href={waLink(drawerFee.student.parent_whatsapp, `Assalam-o-Alaikum ${drawerFee.student.parent_name || "Parent"}, receipt ${drawerFee.receipt_no}: ${fmtRs(Number(drawerFee.amount))} received for ${drawerFee.student.full_name} (${drawerFee.month_label}). — ${org?.name || ""}`)}><MessageCircle size={15} /> WhatsApp receipt</a> : null}<button className="btn ghost" onClick={() => window.print()}><Printer size={15} /> Print</button>{drawerFee?.student ? <Link className="btn ghost" href={`/students/${drawerFee.student.id}?tab=fees`}>Student fees</Link> : null}</>}>
      {drawerFee ? <div>
        <div className="between"><b>{org?.name || "ClassDesk"}</b><span className="badge gold num">{drawerFee.receipt_no}</span></div>
        <p className="small" style={{ marginTop: 10 }}>Received <b className="num">{fmtRs(drawerFee.amount)}</b> from <b>{drawerFee.student?.full_name || "—"}</b> ({KIND_LABEL[drawerFee.kind] || drawerFee.kind}).<br /><span className="muted num">{String(drawerFee.created_at || "").slice(0, 10)}{drawerFee.note ? ` · ${drawerFee.note}` : ""}</span></p>
        {drawerFee.student ? <p className="small muted">Guardian: {drawerFee.student.parent_name || "—"}{drawerFee.student.parent_whatsapp ? ` · ${drawerFee.student.parent_whatsapp}` : ""} · {className(d.classes, drawerFee.student.class_id)}</p> : null}
        <p className="small muted" style={{ marginTop: 8 }}>{org?.receipt_footer || ""}</p>
      </div> : null}
    </Drawer>
</Shell></Gate>;
}
