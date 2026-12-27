"use client";
import { useEffect, useState } from "react";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { ROLES, PERMISSIONS, DEPARTMENTS } from "@/lib/roles";
import { addDemoData, removeDemoData, demoStudentCount } from "@/lib/demo";
import { Modal, Confirm, Field, ChipSelect, PageHeader, AddBtn, FAB, EntityCard, EmptyState, SkeletonCards, SkeletonHero, useToast } from "@/components/ui";
import { Building2, Users, ShieldCheck, SquarePlus, Wallet, Sparkles, Landmark, ListChecks, Clock3, CircleAlert, Eye } from "lucide-react";

export default function Admin() {
  const { profile } = useApp();
  const toast = useToast();
  const [orgs, setOrgs] = useState<any[]>([]); const [profiles, setProfiles] = useState<any[]>([]); const [perms, setPerms] = useState<any[]>([]);
  const [nf, setNf] = useState<any>({ name: "", org_type: "tuition_centre", city: "", trial_days: 14 });
  const [pay, setPay] = useState<any>({ organization_id: "", amount: 0, days_delta: 30, note: "" });
  const [orgOpen, setOrgOpen] = useState(false); const [payOpen, setPayOpen] = useState(false);
  const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");
  const [roleFor, setRoleFor] = useState<any>(null); const [roleVal, setRoleVal] = useState("");
  const isSuper = profile?.role === "super_admin"; const isDgm = profile?.role === "sub_super_admin";

  const load = async () => { const { data: o } = await supabase.from("organizations").select("*").order("name"); setOrgs(o || []); const { data: p } = await supabase.from("profiles").select("*").order("level", { ascending: false }); setProfiles(p || []); };
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line
  useEffect(() => { supabase.from("permissions").select("*").then(({ data }) => setPerms(data || [])); }, [profiles]);

  async function createOrg(e: any) {
    e.preventDefault(); setFerr("");
    if (!nf.name.trim()) { setFerr("Organisation name is required."); return; }
    setBusy(true);
    const trial = new Date(Date.now() + Number(nf.trial_days) * 864e5).toISOString().slice(0, 10);
    const { data, error } = await supabase.from("organizations").insert({ name: nf.name.trim(), org_type: nf.org_type, city: nf.city, trial_end: trial, status: "trial" }).select().single();
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not create organisation", error.message); return; }
    await supabase.from("subscription_payments").insert({ organization_id: data.id, amount: 0, days_delta: Number(nf.trial_days), note: `Trial ${nf.trial_days} days created`, recorded_by: profile?.id });
    await audit(profile, data.id, "org_created_trial", "organization", `${nf.name} ${nf.trial_days}d`);
    toast.success("Organisation created", `${nf.name} · ${nf.trial_days}-day trial`);
    setNf({ name: "", org_type: "tuition_centre", city: "", trial_days: 14 }); setOrgOpen(false); load();
  }
  async function demoTrial() {
    setFerr(""); setBusy(true);
    const name = "DEMO Trial Academy " + new Date().toISOString().slice(0, 10);
    const trial = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
    const { data, error } = await supabase.from("organizations").insert({ name, org_type: "academy", city: "Demo city", trial_end: trial, status: "trial" }).select().single();
    if (error) { setBusy(false); setFerr(error.message); toast.error("Could not create demo trial", error.message); return; }
    await supabase.from("subscription_payments").insert({ organization_id: data.id, amount: 0, days_delta: 14, note: "Demo trial created by Super Admin", recorded_by: profile?.id });
    setBusy(false);
    toast.success("Demo trial created", "Assign a principal from People below.");
    setOrgOpen(false); load();
  }
  async function addDays(e: any) {
    e.preventDefault(); setFerr("");
    const org = orgs.find((o) => o.id === pay.organization_id);
    if (!org) { setFerr("Choose an organisation first."); return; }
    setBusy(true);
    const base = org.paid_until && new Date(org.paid_until) > new Date() ? new Date(org.paid_until) : new Date();
    const nd = new Date(base.getTime() + Number(pay.days_delta) * 864e5).toISOString().slice(0, 10);
    const { error } = await supabase.from("organizations").update({ paid_until: nd, status: Number(pay.days_delta) >= 0 ? "paid" : org.status }).eq("id", org.id);
    if (!error) await supabase.from("subscription_payments").insert({ organization_id: org.id, amount: Number(pay.amount), days_delta: Number(pay.days_delta), note: pay.note, recorded_by: profile?.id });
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not apply days", error.message); return; }
    await audit(profile, org.id, "subscription_days_changed", "organization", `${pay.days_delta} days -> ${nd}`);
    toast.success("Days applied", `${org.name}: paid until ${nd} (${pay.days_delta >= 0 ? "+" : ""}${pay.days_delta} days)`);
    setPayOpen(false); load();
  }
  async function toggleAudit(p: any) { if (isDgm) return; await supabase.from("profiles").update({ can_see_audit_below: !p.can_see_audit_below }).eq("id", p.id); toast.success(p.can_see_audit_below ? "Audit-below removed" : "Audit-below assigned", p.full_name); load(); }
  async function setRole(e: any) {
    e.preventDefault(); if (isDgm || !roleFor) return; setFerr(""); setBusy(true);
    const r = roleVal; if (!ROLES[r]) { setBusy(false); setFerr("Unknown role."); return; }
    const { error } = await supabase.from("profiles").update({ role: r, level: ROLES[r].level }).eq("id", roleFor.id);
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not change role", error.message); return; }
    await audit(profile, roleFor.organization_id, "role_changed", "profile", `${roleFor.full_name} -> ${r}`);
    toast.success("Role changed", `${roleFor.full_name} is now ${ROLES[r].label}`);
    setRoleFor(null); load();
  }
  async function togglePerm(p: any, perm: string, cur: boolean) { if (isDgm) return; if (cur) await supabase.from("permissions").delete().eq("profile_id", p.id).eq("permission", perm); else await supabase.from("permissions").insert({ organization_id: p.organization_id, profile_id: p.id, permission: perm, granted: true }); load(); }

  if (!profile) return <Gate><Shell title="Super Admin"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  if (!isSuper && !isDgm) return <Gate><Shell title="Super Admin"><EmptyState icon={ShieldCheck} title="Super Admin / DGM only" text="This area is restricted." /></Shell></Gate>;
  const dgmFeesNote = "DGM collection = sum of fee_transactions in the month (he has read-only DB policy on fees + organisations + subscription payments).";
  const trials = orgs.filter((o) => /trial/i.test(o.status || "")).length; const paids = orgs.filter((o) => /paid/i.test(o.status || "")).length;
  const statusTone = (s: string) => /paid/i.test(s || "") ? "ok" : /trial/i.test(s || "") ? "warn" : "";
  const openOrg = () => { setFerr(""); setOrgOpen(true); };
  const openPay = () => { setFerr(""); setPayOpen(true); };

  return <Gate><Shell title={isDgm ? "DGM — clients & collection (view only)" : "Super Admin — Abdullah"} sub={isDgm ? "You cannot change anything. This builds trust." : "Full control. Your view-switching is private — it is never written for others to see."}>
    <PageHeader icon={isDgm ? Eye : ShieldCheck} title={isDgm ? "DGM console" : "Super Admin"} sub={isDgm ? "View-only: client status and collection. No write controls exist here." : "Organisations, subscriptions, people and permissions — full control, private to you."}
      stats={[
        { icon: Building2, label: "Organisations", value: orgs.length, sub: "clients" },
        { icon: Clock3, label: "On trial", value: trials, sub: "trial status" },
        { icon: Wallet, label: "Paid", value: paids, sub: "paid status" },
        { icon: Users, label: "People", value: profiles.length, sub: "all profiles" },
      ]}
      actions={isSuper ? <><AddBtn onClick={openOrg}>New organisation</AddBtn><button className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.45)", background: "rgba(255,255,255,.08)" }} onClick={openPay}><Wallet size={16} /> Record payment</button></> : null} />
    {isDgm ? <div className="msgbar info"><ShieldCheck size={18} /><span><b>View only.</b> {dgmFeesNote} His share is set on his profile (dgm_share_pct).</span></div> : null}

    <div className="sec-head"><span className="sec-ico"><Building2 size={19} /></span><h2 style={{ margin: 0 }}>Organisations ({orgs.length})</h2></div>
    {!orgs.length ? <EmptyState icon={Building2} title="No organisations yet" text="Create the first organisation with a trial." actionLabel={isSuper ? "New organisation" : undefined} onAction={openOrg} />
      : <div className="grid g3">{orgs.map((o, i) => (
        <EntityCard key={o.id} name={o.name} index={i} title={o.name}
          meta={<>{o.org_type || "—"}{o.city ? ` · ${o.city}` : ""}</>}
          badges={<><span className={`badge ${statusTone(o.status)}`}>{o.status || "—"}</span>{o.is_sample ? <span className="badge gold">SAMPLE</span> : null}</>}
          stats={[{ label: "Trial end", value: o.trial_end || "—" }, { label: "Paid until", value: o.paid_until || "—" }]} />
      ))}</div>}

    {isSuper ? <div className="card lift" style={{ marginTop: 18 }}><div className="card-title"><Sparkles size={19} /> Demo data — Super Admin inject (anytime)</div>
      <p className="small muted" style={{ marginTop: 0 }}>Switch into an organisation above (private), then inject demo there. Removal deletes only is_demo rows; real accounts/data stay untouched. Counts update after action.</p><DemoBtns /></div> : null}

    <div className="sec-head"><span className="sec-ico"><Users size={19} /></span><h2 style={{ margin: 0 }}>People & permissions</h2><span className="sp" /><span className="badge num">{profiles.length} people</span></div>
    <div className="card" style={{ overflowX: "auto", padding: 6 }}><table className="responsive"><thead><tr><th>Name</th><th>Role</th><th>Org</th><th>Audit-below</th><th>Permissions</th>{isSuper ? <th>Actions</th> : null}</tr></thead><tbody>
      {profiles.map((p) => <tr key={p.id}><td data-label="Name"><b>{p.full_name}</b> {p.is_test ? <span className="badge gold">TEST</span> : null}<div className="small muted">{p.email}</div></td><td data-label="Role">{ROLES[p.role]?.label || p.role} <span className="badge num">L{p.level}</span></td><td data-label="Org" className="small">{orgs.find((o) => o.id === p.organization_id)?.name || "—"}</td>
        <td data-label="Audit below">{p.can_see_audit_below ? <span className="badge ok">Yes</span> : <span className="badge">No</span>}{isSuper ? <button className="btn small ghost" style={{ marginLeft: 6 }} onClick={() => toggleAudit(p)}>{p.can_see_audit_below ? "Remove" : "Assign"}</button> : null}</td>
        <td data-label="Permissions" className="small">{PERMISSIONS.map((perm) => { const on = perms.some((x) => x.profile_id === p.id && x.permission === perm); return <span key={perm} style={{ marginRight: 4, marginBottom: 4, display: "inline-block" }}>{isSuper ? <button className={`btn small ${on ? "" : "ghost"}`} onClick={() => togglePerm(p, perm, on)}>{perm}:{on ? "ON" : "off"}</button> : <span className="badge">{perm}</span>}</span>; })}</td>
        {isSuper ? <td data-label="Actions"><button className="btn small ghost" onClick={() => { setFerr(""); setRoleVal(p.role); setRoleFor(p); }}>Change role</button></td> : null}</tr>)}
    </tbody></table>{!profiles.length ? <div className="empty" style={{ border: 0, padding: "18px 10px" }}><b>No people yet</b></div> : null}</div>

    <div className="sec-head"><span className="sec-ico gold"><Landmark size={19} /></span><h2 style={{ margin: 0 }}>Departments (maximum set)</h2></div>
    <div className="card"><div className="row" style={{ flexWrap: "wrap" }}>{DEPARTMENTS.map((dep) => <span key={dep} className="badge">{dep}</span>)}</div><p className="small muted" style={{ marginTop: 8 }}>Seeded per organisation in SAMPLE data. Department permissions use the matrix above.</p></div>
    <div className="sec-head"><span className="sec-ico"><ListChecks size={19} /></span><h2 style={{ margin: 0 }}>Guide schools (Super Admin checklist)</h2></div>
    <div className="card"><ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}><li>Create organisation with 14-day trial.</li><li>Ask school to sign up principal (or create TEST-style account and hand over).</li><li>Switch privately into the school → check classes, sample students, timetable.</li><li>Show: attendance one-tap, fee receipt, WhatsApp absent message, parent QR card.</li><li>When paid: Apply days (+30/365) here. DGM sees status + collection, nothing else.</li></ol></div>

    {isSuper ? <FAB onClick={openOrg} label="New org" icon={SquarePlus} /> : null}

    <Modal open={orgOpen} onClose={() => setOrgOpen(false)} title="Add organisation with trial" sub="Creates the org + trial subscription instantly." icon={SquarePlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setOrgOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={createOrg} disabled={busy}><SquarePlus size={17} />{busy ? "Creating…" : "Create with trial"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={createOrg}>
        <Field label="Name" icon={Building2} required><input className="inp" required autoFocus value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} placeholder="e.g. City Grammar School" /></Field>
        <Field label="Type"><ChipSelect value={nf.org_type} onChange={(v) => setNf({ ...nf, org_type: v })} options={[{ value: "tuition_centre", label: "Tuition Centre" }, { value: "academy", label: "Academy" }, { value: "school", label: "School" }, { value: "college", label: "College" }]} /></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="City"><input className="inp" value={nf.city} onChange={(e) => setNf({ ...nf, city: e.target.value })} placeholder="City (optional)" /></Field>
          <Field label="Trial days"><input className="inp" type="number" value={nf.trial_days} onChange={(e) => setNf({ ...nf, trial_days: e.target.value })} /></Field>
        </div>
        <button type="button" className="btn ghost" onClick={demoTrial} disabled={busy}><Sparkles size={16} /> Create DEMO trial account instead</button>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Record payment = paid days" sub="Positive adds days, negative reduces. Paid-until recalculates from today or current paid-until." icon={Wallet} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setPayOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addDays} disabled={busy}><Wallet size={17} />{busy ? "Applying…" : "Apply days"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={addDays}>
        <Field label="Organisation" icon={Building2} required><select className="inp" required value={pay.organization_id} onChange={(e) => setPay({ ...pay, organization_id: e.target.value })}><option value="">Choose…</option>{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Amount received (Rs, 0 ok)"><input className="inp" type="number" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></Field>
          <Field label="Days add (+30) or reduce (-5)"><input className="inp" type="number" value={pay.days_delta} onChange={(e) => setPay({ ...pay, days_delta: e.target.value })} /></Field>
        </div>
        <Field label="Note"><input className="inp" value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} placeholder="e.g. Bank transfer — Mar plan" /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Modal open={!!roleFor} onClose={() => setRoleFor(null)} title="Change role" sub={roleFor ? `${roleFor.full_name} · ${roleFor.email}` : undefined} icon={Users} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setRoleFor(null)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={setRole} disabled={busy}>{busy ? "Saving…" : "Save role"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={setRole}>
        <Field label="New role" hint="Level updates automatically from the role. Written to audit.">
          <ChipSelect value={roleVal} onChange={setRoleVal} options={Object.entries(ROLES).map(([k, v]: any) => ({ value: k, label: v.label.replace(/ \(.*\)/, "") }))} />
        </Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  </Shell></Gate>;
}

function DemoBtns() {
  const { scopeOrg, ownerId } = useApp();
  const toast = useToast();
  const [n, setN] = useState<number | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false); const [busy, setBusy] = useState(false);
  const load = () => demoStudentCount(scopeOrg(), ownerId()).then(setN);
  useEffect(() => { load(); }, [scopeOrg()]); // eslint-disable-line
  return <div>
    <div className="small">Demo students in current view: <b className="num">{n === null ? "…" : n}</b></div>
    <div className="row" style={{ marginTop: 10, flexWrap: "wrap" }}>
      <button className="btn gold" disabled={busy} onClick={async () => { setBusy(true); const r = await addDemoData(scopeOrg(), ownerId()); setBusy(false); toast.success("Demo data injected", r.msg); load(); }}><Sparkles size={15} /> Inject Demo Data</button>
      <button className="btn danger" disabled={busy || !n} onClick={() => setConfirmOpen(true)}>Remove Demo Data</button>
    </div>
    <Confirm open={confirmOpen} onClose={() => setConfirmOpen(false)} busy={busy} title="Remove demo data?" confirmLabel="Yes, remove demo only"
      body="Only demo-tagged rows in the current view are deleted. Your real students, fees and records stay untouched."
      onConfirm={async () => { setBusy(true); try { const r = await removeDemoData(scopeOrg(), ownerId()); toast.success("Demo data removed", r.msg); } catch (e: any) { toast.error("Could not remove demo data", e.message); } setBusy(false); setConfirmOpen(false); load(); }} />
  </div>;
}
