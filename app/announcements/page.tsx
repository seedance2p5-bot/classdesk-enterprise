"use client";
import { useEffect, useState } from "react";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { Modal, Field, ChipSelect, PageHeader, AddBtn, FAB, EmptyState, SkeletonCards, SkeletonHero, Avatar, useToast, Drawer, IconAction } from "@/components/ui";
import { Megaphone, MessageSquare, Bell, Lightbulb, Send, Reply, SquarePlus, CircleAlert, Eye } from "lucide-react";

export default function Notices() {
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [f, setF] = useState<any>({ title: "", body: "", kind: "general" });
  const [sugOpen, setSugOpen] = useState(false); const [sug, setSug] = useState("");
  const [respFor, setRespFor] = useState<string | null>(null); const [respText, setRespText] = useState("");
  const [open, setOpen] = useState(false); const [drawerAnn, setDrawerAnn] = useState<any>(null); const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then(setD);
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  async function addAnn(e: any) {
    e.preventDefault(); setFerr("");
    if (!f.title.trim()) { setFerr("Title is required."); return; }
    setBusy(true);
    const { error } = await supabase.from("announcements").insert({ organization_id: scopeOrg(), owner_id: ownerId(), title: f.title.trim(), body: f.body, kind: f.kind });
    if (error) { setBusy(false); setFerr(error.message); toast.error("Could not post", error.message); return; }
    await supabase.from("notifications").insert({ organization_id: scopeOrg(), owner_id: ownerId(), role_target: "all", title: f.title, body: f.body });
    setBusy(false);
    await audit(profile, scopeOrg(), "announcement_posted", "announcement", f.title);
    toast.success("Announcement posted", f.title);
    setF({ title: "", body: "", kind: "general" }); setOpen(false); load();
  }
  async function addSug(e: any) {
    e.preventDefault();
    const { error } = await supabase.from("suggestions").insert({ organization_id: scopeOrg(), owner_id: ownerId(), author_name: profile?.full_name, author_role: profile?.role, body: sug });
    if (error) { toast.error("Could not send", error.message); return; }
    await audit(profile, scopeOrg(), "suggestion_added", "suggestion", sug.slice(0, 60));
    toast.success("Suggestion sent", "Thank you — management will see it below.");
    setSug(""); setSugOpen(false); load();
  }
  async function respond(id: string) {
    const r = respText.trim(); if (!r) return;
    const { error } = await supabase.from("suggestions").update({ response: r }).eq("id", id);
    if (error) { toast.error("Could not save response", error.message); return; }
    toast.success("Response saved"); setRespFor(null); setRespText(""); load();
  }

  if (!d) return <Gate><Shell title="Notices"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const kindCls = (k: string) => k === "holiday" ? "badge warn" : k === "exam" ? "badge bad" : k === "event" ? "badge gold" : "badge";
  const openAdd = () => { setFerr(""); setOpen(true); };

  return <Gate><Shell title="Notices" sub="Everyone can suggest. Management posts holidays, events and exams.">
    <PageHeader icon={Megaphone} title="Announcements & suggestions" sub="Post a notice in seconds — it also lands in everyone's notifications."
      stats={[
        { icon: Megaphone, label: "Announcements", value: d.announcements.length, sub: "posted" },
        { icon: Lightbulb, label: "Suggestions", value: (d.suggestions || []).length, sub: "from everyone" },
        { icon: Bell, label: "Notifications", value: (d.notifications || []).length, sub: "sent to roles" },
      ]}
      actions={canWrite ? <AddBtn onClick={openAdd}>Post notice</AddBtn> : null} />

    <div className="sec-head"><span className="sec-ico"><Megaphone size={19} /></span><h2 style={{ margin: 0 }}>Announcements</h2></div>
    {!d.announcements.length ? <EmptyState icon={Megaphone} title="No announcements yet" text="Post the first holiday, event or general notice." actionLabel={canWrite ? "Post notice" : undefined} onAction={openAdd} />
      : <div className="card" style={{ padding: 6 }}>{d.announcements.map((a: any, i: number) => (
        <div key={a.id} className="row-item ui-in" style={{ alignItems: "flex-start", animationDelay: `${Math.min(i * 40, 320)}ms` }}>
          <div style={{ flex: 1, minWidth: 0 }}><b>{a.title}</b> <span className={kindCls(a.kind)}>{a.kind}</span><div className="small" style={{ marginTop: 3 }}>{a.body}</div></div>
          <span className="row" style={{ gap: 8, flex: "none", alignItems: "center" }}><span className="muted small num">{String(a.created_at).slice(0, 10)}</span><IconAction onClick={() => setDrawerAnn(a)} label="View notice" icon={Eye} /></span>
        </div>))}</div>}

    <div className="sec-head"><span className="sec-ico gold"><Lightbulb size={19} /></span><h2 style={{ margin: 0 }}>Suggestions from everyone</h2></div>
    <div className="row"><button className="btn gold" onClick={() => setSugOpen(true)}><Lightbulb size={16} /> Send a suggestion</button><span className="small muted">Opens a popup — the page stays clean.</span></div>
    <Modal open={sugOpen} onClose={() => setSugOpen(false)} title="Send a suggestion" sub="Everyone in the organisation can see it below." icon={Lightbulb} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setSugOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addSug} disabled={busy}><Send size={17} /> Send suggestion</button></>}>
      <form onSubmit={addSug}>
        <Field label="Your suggestion" required><textarea className="inp" rows={3} required autoFocus value={sug} onChange={(e) => setSug(e.target.value)} placeholder="Better canteen timing…" /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
    {(d.suggestions || []).length ? <div className="card" style={{ marginTop: 12, padding: 6 }}>
      {(d.suggestions || []).map((s: any) => <div key={s.id} className="row-item" style={{ alignItems: "flex-start" }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className="row" style={{ gap: 8 }}><Avatar name={s.author_name || "?"} size={34} /><b>{s.author_name}</b> <span className="muted small">({s.author_role})</span></span>
          <div style={{ marginTop: 4 }}>{s.body}</div>
          {s.response ? <div className="msgbar info" style={{ margin: "8px 0 2px", padding: "8px 12px" }}><Reply size={15} /><span><b>Response:</b> {s.response}</span></div>
            : <button className="btn small ghost noprint" style={{ marginTop: 6 }} onClick={() => { setRespFor(s.id); setRespText(""); }}><Reply size={14} /> Respond</button>}
        </span>
      </div>)}
    </div> : <div style={{ marginTop: 12 }}><EmptyState icon={MessageSquare} title="No suggestions yet" text="Anyone can send one with the box above." /></div>}

    <div className="sec-head"><span className="sec-ico"><Bell size={19} /></span><h2 style={{ margin: 0 }}>Notifications</h2></div>
    {(d.notifications || []).length ? <div className="card" style={{ padding: 6 }}>{(d.notifications || []).map((n: any) => <div key={n.id} className="row-item"><span><b>{n.title}</b> <span className="small muted">— {n.body}</span></span><span className="muted small num" style={{ flex: "none" }}>{String(n.created_at).slice(0, 10)}</span></div>)}</div>
      : <EmptyState icon={Bell} title="No notifications yet" text="Posted announcements also appear here." />}

    {canWrite ? <FAB onClick={openAdd} label="Post notice" icon={SquarePlus} /> : null}

    <Modal open={open} onClose={() => setOpen(false)} title="Post announcement" sub="Goes to the notice board + everyone's notifications." icon={Megaphone} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addAnn} disabled={busy}><Send size={17} />{busy ? "Posting…" : "Post announcement"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={addAnn}>
        <Field label="Title" icon={Megaphone} required><input className="inp" required autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Sports Day on Friday" /></Field>
        <Field label="Kind">
          <ChipSelect value={f.kind} onChange={(v) => setF({ ...f, kind: v })} options={[{ value: "general", label: "General" }, { value: "holiday", label: "Holiday" }, { value: "event", label: "Event" }, { value: "exam", label: "Exam" }]} />
        </Field>
        <Field label="Body"><textarea className="inp" rows={3} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder="Details everyone should know…" /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  
    <Drawer open={!!drawerAnn} onClose={() => setDrawerAnn(null)} title={drawerAnn?.title || ""} sub={drawerAnn ? `${drawerAnn.kind} · ${String(drawerAnn.created_at || "").slice(0, 10)}` : undefined} icon={Megaphone}>
      {drawerAnn ? <div>
        <span className={kindCls(drawerAnn.kind)}>{drawerAnn.kind}</span>
        <p style={{ marginTop: 12, whiteSpace: "pre-wrap" }}>{drawerAnn.body}</p>
        <p className="small muted">Posted notices also land in everyone&apos;s notifications.</p>
      </div> : null}
    </Drawer>

    <Modal open={!!respFor} onClose={() => setRespFor(null)} title="Respond to suggestion" icon={Reply} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setRespFor(null)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={() => { if (respFor) respond(respFor); }} disabled={busy}><Reply size={17} /> Save response</button></>}>
      <Field label="Response" hint="Shown under the suggestion for everyone."><textarea className="inp" rows={3} autoFocus value={respText} onChange={(e) => setRespText(e.target.value)} placeholder="Write a response…" /></Field>
    </Modal>
</Shell></Gate>;
}
