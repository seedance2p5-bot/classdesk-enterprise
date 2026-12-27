"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll, className } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { waLink, fillTemplate, SYSTEM_TEMPLATES, waNumber } from "@/lib/whatsapp";
import { Modal, Field, PageHeader, AddBtn, FAB, EmptyState, SkeletonCards, SkeletonHero, Avatar, useToast } from "@/components/ui";
import { MessageCircle, Phone, Send, Users, SquarePlus, CheckCheck, TriangleAlert, CircleAlert } from "lucide-react";

export default function WhatsApp() {
  const { profile, org, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [tpl, setTpl] = useState(SYSTEM_TEMPLATES[0]);
  const [custom, setCustom] = useState<any>({ name: "", body: "" });
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [manual, setManual] = useState({ phone: "", text: "Assalam-o-Alaikum!" });
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then(setD);
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  const allTpl = [...SYSTEM_TEMPLATES, ...(d?.templates || []).map((t: any) => ({ name: t.name, body: t.body, custom: true }))];
  async function saveCustom(e: any) {
    e.preventDefault(); setFerr("");
    if (!custom.name.trim() || !custom.body.trim()) { setFerr("Name and body are required."); return; }
    setBusy(true);
    const { error } = await supabase.from("whatsapp_templates").insert({ organization_id: scopeOrg(), owner_id: ownerId(), name: custom.name.trim(), body: custom.body });
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not save template", error.message); return; }
    await audit(profile, scopeOrg(), "whatsapp_template_created", "template", custom.name);
    toast.success("Your template saved", custom.name);
    setCustom({ name: "", body: "" }); setOpen(false); load();
  }
  async function logSend(s: any) {
    await supabase.from("whatsapp_log").insert({ organization_id: scopeOrg(), owner_id: ownerId(), student_id: s.id, template_name: tpl.name, phone: s.parent_whatsapp, sent_by: profile?.id });
    load();
  }

  if (!d) return <Gate><Shell title="WhatsApp"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const withNum = d.students.filter((s: any) => s.parent_whatsapp).length;
  const openAdd = () => { setFerr(""); setOpen(true); };

  return <Gate><Shell title="WhatsApp parents" sub="Text first. Opens WhatsApp on the exact number — saved in phone contacts or not.">
    <PageHeader icon={MessageCircle} title="WhatsApp parents" sub="Pick a template, tap a parent — WhatsApp opens with their message ready."
      stats={[
        { icon: Users, label: "Reachable", value: withNum, sub: `of ${d.students.length} students` },
        { icon: MessageCircle, label: "Templates", value: allTpl.length, sub: "ready to send" },
        { icon: TriangleAlert, label: "No number", value: d.students.length - withNum, sub: "add from student record" },
      ]}
      actions={canWrite ? <AddBtn onClick={openAdd}>New template</AddBtn> : null} />

    <div className="grid g2">
      <div className="card lift"><div className="card-title"><MessageCircle size={19} /> Choose template</div>
        <div className="row" style={{ marginTop: 4, flexWrap: "wrap" }}>{allTpl.map((t: any, i: number) => <button key={i} className={tpl.name === t.name ? "btn small" : "btn small ghost"} onClick={() => setTpl(t)}>{t.name}{t.custom ? " ★" : ""}</button>)}</div>
        <label>Message (per student placeholders auto-filled)</label>
        <textarea className="inp" rows={4} value={tpl.body} onChange={(e) => setTpl({ ...tpl, body: e.target.value })} />
        <label>Extra: announcement / date (optional)</label>
        <input className="inp" value={extra.announcement || ""} onChange={(e) => setExtra({ announcement: e.target.value, date: extra.date || "" })} placeholder="e.g. Sports day on Friday" />
        <p className="small muted">Placeholders: {"{parent} {student} {date} {marks} {max} {test} {result} {amount} {month} {org} {announcement} {classes}"}</p>
      </div>
      <div className="card lift"><div className="card-title"><Phone size={19} /> Send to exact unsaved number</div>
        <label>Number (0300…, +92…, any)</label>
        <input className="inp" value={manual.phone} onChange={(e) => setManual({ ...manual, phone: e.target.value })} placeholder="0300 1234567" />
        <div className="small muted num">Becomes wa.me/{waNumber(manual.phone) || "…"}</div>
        <label>Message</label>
        <textarea className="inp" rows={3} value={manual.text} onChange={(e) => setManual({ ...manual, text: e.target.value })} />
        <a className="btn gold" style={{ marginTop: 12 }} href={waLink(manual.phone, manual.text)} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Open WhatsApp</a>
      </div>
    </div>

    <div className="sec-head"><span className="sec-ico"><Users size={19} /></span><h2 style={{ margin: 0 }}>Students — tap to send selected template</h2></div>
    {!d.students.length ? <EmptyState icon={Users} title="No students yet" text="Add students first — parents with a WhatsApp number appear here ready to message." />
      : <div className="card" style={{ padding: 6 }}>{d.students.map((s: any) => { const text = fillTemplate(tpl.body, { parent: s.parent_name || "", student: s.full_name, date: new Date().toISOString().slice(0, 10), marks: "—", max: "100", test: tpl.name, result: "see result card", amount: String(s.monthly_fee), month: new Date().toISOString().slice(0, 7), org: org?.name || "", announcement: extra.announcement || "", classes: "Class 8 to 10" }); return (
        <div key={s.id} className="row-item" style={{ flexWrap: "wrap", gap: 8 }}>
          <span className="row" style={{ gap: 9, minWidth: 0 }}><Avatar name={s.full_name} size={36} /><span><Link className="linkname" href={`/students/${s.id}`}>{s.full_name}</Link> <span className="muted small">{className(d.classes, s.class_id)}</span> <span className="muted small num">{s.parent_whatsapp}</span></span></span>
          {s.parent_whatsapp ? <a className="btn small gold" href={waLink(s.parent_whatsapp, text)} target="_blank" rel="noreferrer" onClick={() => logSend(s)}><Send size={14} /> Send WhatsApp</a> : <span className="badge warn">No number</span>}
        </div>); })}</div>}

    <p className="small muted" style={{ marginTop: 12 }}>Sent badge: after you tap Send, the tap is logged below. WhatsApp opens outside this app (wa.me) — opening counts as sent by you; we cannot see inside WhatsApp.</p>

    <div className="sec-head"><span className="sec-ico"><CheckCheck size={19} /></span><h2 style={{ margin: 0 }}>WhatsApp log — Sent badge</h2></div>
    <div className="card" style={{ padding: 6 }}><WalLog students={d.students} /></div>

    {canWrite ? <FAB onClick={openAdd} label="Template" icon={SquarePlus} /> : null}

    <Modal open={open} onClose={() => setOpen(false)} title="Your own template" sub="Saved for your whole organisation — tap it anytime from the picker above." icon={SquarePlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={saveCustom} disabled={busy}><SquarePlus size={17} />{busy ? "Saving…" : "Save template"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={saveCustom}>
        <Field label="Template name" icon={MessageCircle} required><input className="inp" required autoFocus value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} placeholder="e.g. Fee reminder — friendly" /></Field>
        <Field label="Body" hint="Placeholders: {parent} {student} {amount} {month} {date} {marks} {max} {test} {result} {org} {announcement} {classes}"><textarea className="inp" rows={4} required value={custom.body} onChange={(e) => setCustom({ ...custom, body: e.target.value })} placeholder="Assalam-o-Alaikum {parent}, {student} …" /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  </Shell></Gate>;
}

function WalLog({ students }: { students: any[] }) {
  const { scopeOrg, ownerId } = useApp();
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => { const oid = scopeOrg(); let q = supabase.from("whatsapp_log").select("*").order("created_at", { ascending: false }).limit(30); if (oid) q = q.eq("organization_id", oid); else if (ownerId()) q = q.eq("owner_id", ownerId()); q.then(({ data }) => setRows(data || [])); }, []); // eslint-disable-line
  if (!rows.length) return <div className="empty" style={{ border: 0, padding: "14px 10px" }}><span className="e-ico"><CheckCheck size={24} /></span><b>No sends yet</b>Tap Send WhatsApp for a student above.</div>;
  return <>{rows.map((r: any) => <div key={r.id} className="row-item"><span className="small">{students.find((s: any) => s.id === r.student_id) ? <Link className="linkname" href={`/students/${r.student_id}`}>{students.find((s: any) => s.id === r.student_id)?.full_name}</Link> : "Student"} · {r.template_name} · <span className="num">{r.phone}</span></span><span className="badge ok"><CheckCheck size={13} /> Sent · {String(r.created_at).slice(0, 10)}</span></div>)}</>;
}
