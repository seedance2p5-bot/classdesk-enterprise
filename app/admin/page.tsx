"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { ROLES, PERMISSIONS, DEPARTMENTS } from "@/lib/roles";
import { addDemoData, removeDemoData, demoStudentCount } from "@/lib/demo";
import { fmtRs } from "@/lib/data";
import { Bars, Donut } from "@/components/Charts";
import { Modal, Drawer, Confirm, Field, ChipSelect, PageHeader, AddBtn, FAB, EntityCard, EmptyState, SkeletonCards, SkeletonHero, Avatar, IconAction, useToast } from "@/components/ui";
import { Building2, Users, ShieldCheck, SquarePlus, Wallet, Sparkles, Landmark, ListChecks, Clock3, CircleAlert, Eye, GraduationCap, School, Ban, CircleCheck, Activity, HeartPulse, DoorOpen, KeyRound, ScrollText } from "lucide-react";

export default function Admin() {
  const { profile, setEffectiveOrgId } = useApp();
  const toast = useToast();
  const r = useRouter();
  const [orgs, setOrgs] = useState<any[]>([]); const [profiles, setProfiles] = useState<any[]>([]); const [perms, setPerms] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]); const [stuOrg, setStuOrg] = useState<any[]>([]); const [clsOrg, setClsOrg] = useState<any[]>([]);
  const [auditRows, setAuditRows] = useState<any[]>([]); const [feeRows, setFeeRows] = useState<any[]>([]); const [depts, setDepts] = useState<any[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [nf, setNf] = useState<any>({ name: "", org_type: "tuition_centre", city: "", trial_days: 14 });
  const [pay, setPay] = useState<any>({ organization_id: "", amount: 0, days_delta: 30, note: "" });
  const [orgOpen, setOrgOpen] = useState(false); const [payOpen, setPayOpen] = useState(false);
  const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");
  const [roleFor, setRoleFor] = useState<any>(null); const [roleVal, setRoleVal] = useState("");
  const [permFor, setPermFor] = useState<any>(null); const [permSet, setPermSet] = useState<Set<string>>(new Set());
  const [drawerOrg, setDrawerOrg] = useState<any>(null); const [demoRemoveOrg, setDemoRemoveOrg] = useState<any>(null);
  const isSuper = profile?.role === "super_admin"; const isDgm = profile?.role === "sub_super_admin";

  const load = async () => {
    const [o, p, pe, py, st, cl, au, fe, dp] = await Promise.all([
      supabase.from("organizations").select("*").order("name"),
      supabase.from("profiles").select("*").order("level", { ascending: false }),
      supabase.from("permissions").select("*"),
      supabase.from("subscription_payments").select("*").order("created_at", { ascending: false }).limit(500),
      supabase.from("students").select("organization_id"),
      supabase.from("classes").select("organization_id"),
      supabase.from("audit_log").select("organization_id,action,actor_name,created_at").order("created_at", { ascending: false }).limit(400),
      supabase.from("fee_transactions").select("organization_id,amount").limit(8000),
      supabase.from("departments").select("id,name"),
    ]);
    setOrgs(o.data || []); setProfiles(p.data || []); setPerms(pe.data || []); setPayments(py.data || []);
    setStuOrg(st.data || []); setClsOrg(cl.data || []); setAuditRows(au.data || []); setFeeRows(fe.data || []); setDepts(dp.data || []);
    setLoaded(true);
  };
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  const calc = useMemo(() => {
    const byOrg = (rows: any[]) => { const m = new Map<string, number>(); rows.forEach((x) => { const k = x.organization_id || "solo"; m.set(k, (m.get(k) || 0) + 1); }); return m; };
    const stuBy = byOrg(stuOrg); const clsBy = byOrg(clsOrg);
    const teachBy = byOrg(profiles.filter((p) => p.role === "teacher"));
    const peopleBy = byOrg(profiles);
    const revByOrg = new Map<string, number>(); payments.forEach((x) => revByOrg.set(x.organization_id, (revByOrg.get(x.organization_id) || 0) + Number(x.amount || 0)));
    const feesByOrg = new Map<string, number>(); feeRows.forEach((x) => feesByOrg.set(x.organization_id, (feesByOrg.get(x.organization_id) || 0) + Number(x.amount || 0)));
    const lastAct = new Map<string, string>(); auditRows.forEach((a) => { if (a.organization_id && !lastAct.has(a.organization_id)) lastAct.set(a.organization_id, a.created_at); });
    const totalRev = payments.reduce((a, x) => a + Number(x.amount || 0), 0);
    const cutoff30 = Date.now() - 30 * 864e5;
    const rev30 = payments.filter((x) => new Date(x.created_at).getTime() >= cutoff30).reduce((a, x) => a + Number(x.amount || 0), 0);
    const trialsExpiring = orgs.filter((o) => /trial/i.test(o.status || "") && o.trial_end && (new Date(o.trial_end).getTime() - Date.now()) / 864e5 <= 7 && (new Date(o.trial_end).getTime() - Date.now()) >= -864e5).length;
    const statusOf = (o: any) => /suspend/i.test(o.status || "") ? "suspended" : /paid/i.test(o.status || "") ? "paid" : /trial/i.test(o.status || "") ? "trial" : "overdue";
    const counts = { paid: 0, trial: 0, overdue: 0, suspended: 0 }; orgs.forEach((o) => counts[statusOf(o) as keyof typeof counts]++);
    const monthKeys: string[] = []; const now = new Date();
    for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); monthKeys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); }
    const revBars = monthKeys.map((mk) => { const amt = payments.filter((x) => String(x.created_at || "").slice(0, 7) === mk).reduce((a, x) => a + Number(x.amount || 0), 0); return { label: mk, a: amt, aLabel: fmtRs(amt) }; });
    const perOrgBars = [...revByOrg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([oid, amt]) => ({ label: orgs.find((o) => o.id === oid)?.name || "Org", a: amt, aLabel: fmtRs(amt) }));
    const donutParts = [
      { label: "Paid", value: counts.paid, color: "#0e6e63" },
      { label: "Trial", value: counts.trial, color: "#c9a227" },
      { label: "Overdue", value: counts.overdue, color: "#b42318" },
      { label: "Suspended", value: counts.suspended, color: "#5f7169" },
    ].filter((x) => x.value > 0);
    return { stuBy, clsBy, teachBy, peopleBy, revByOrg, feesByOrg, lastAct, totalRev, rev30, trialsExpiring, counts, statusOf, revBars, perOrgBars, donutParts, totalStudents: stuOrg.length, totalTeachers: profiles.filter((p) => p.role === "teacher").length };
  }, [orgs, profiles, payments, stuOrg, clsOrg, auditRows, feeRows]);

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
    setPayOpen(false); setDrawerOrg((d0: any) => d0 && d0.id === org.id ? { ...d0, paid_until: nd, status: "paid" } : d0); load();
  }
  async function setSuspend(org: any, suspend: boolean) {
    setBusy(true);
    const ns = suspend ? "suspended" : (org.paid_until && new Date(org.paid_until) > new Date() ? "paid" : "trial");
    const { error } = await supabase.from("organizations").update({ status: ns }).eq("id", org.id);
    setBusy(false);
    if (error) { toast.error("Could not change status", error.message); return; }
    await audit(profile, org.id, suspend ? "org_suspended" : "org_activated", "organization", org.name);
    toast.success(suspend ? "Organisation suspended" : "Organisation activated", `${org.name} → ${ns}`);
    setDrawerOrg((d0: any) => d0 && d0.id === org.id ? { ...d0, status: ns } : d0); load();
  }
  async function toggleAudit(p: any) { if (isDgm) return; await supabase.from("profiles").update({ can_see_audit_below: !p.can_see_audit_below }).eq("id", p.id); toast.success(p.can_see_audit_below ? "Audit-below removed" : "Audit-below assigned", p.full_name); load(); }
  async function setRole(e: any) {
    e.preventDefault(); if (isDgm || !roleFor) return; setFerr(""); setBusy(true);
    const rv = roleVal; if (!ROLES[rv]) { setBusy(false); setFerr("Unknown role."); return; }
    const { error } = await supabase.from("profiles").update({ role: rv, level: ROLES[rv].level }).eq("id", roleFor.id);
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not change role", error.message); return; }
    await audit(profile, roleFor.organization_id, "role_changed", "profile", `${roleFor.full_name} -> ${rv}`);
    toast.success("Role changed", `${roleFor.full_name} is now ${ROLES[rv].label}`);
    setRoleFor(null); load();
  }
  function openPerms(p: any) { setFerr(""); setPermFor(p); setPermSet(new Set(perms.filter((x) => x.profile_id === p.id).map((x) => x.permission))); }
  async function savePerms(e: any) {
    e.preventDefault(); if (!permFor || isDgm) return; setFerr(""); setBusy(true);
    const cur = new Set(perms.filter((x) => x.profile_id === permFor.id).map((x) => x.permission));
    const added = [...permSet].filter((x) => !cur.has(x)); const removed = [...cur].filter((x) => !permSet.has(x));
    let errMsg = "";
    for (const perm of added) { const { error } = await supabase.from("permissions").insert({ organization_id: permFor.organization_id, profile_id: permFor.id, permission: perm, granted: true }); if (error) errMsg = error.message; }
    for (const perm of removed) { const { error } = await supabase.from("permissions").delete().eq("profile_id", permFor.id).eq("permission", perm); if (error) errMsg = error.message; }
    setBusy(false);
    if (errMsg) { setFerr(errMsg); toast.error("Could not save permissions", errMsg); return; }
    await audit(profile, permFor.organization_id, "permissions_changed", "profile", `${permFor.full_name}: +${added.join(",") || "—"} −${removed.join(",") || "—"}`);
    toast.success("Permissions saved", `${permFor.full_name} · ${permSet.size} module(s) on`);
    setPermFor(null); load();
  }
  async function injectDemo(org: any) {
    setBusy(true);
    const res = await addDemoData(org.id, null);
    setBusy(false);
    if (res.ok) toast.success("Demo injected", `${org.name} — realistic varied set (is_demo).`); else toast.info("Demo already present", res.msg);
    load();
  }
  async function removeDemoOrg() {
    if (!demoRemoveOrg) return; setBusy(true);
    try { const res = await removeDemoData(demoRemoveOrg.id, null); toast.success("Demo removed", `${demoRemoveOrg.name} — ${res.msg}`); }
    catch (e: any) { toast.error("Could not remove demo", e.message); }
    setBusy(false); setDemoRemoveOrg(null); load();
  }
  function viewSwitch(org: any) {
    setEffectiveOrgId(org.id);
    toast.success("Viewing as " + org.name, "Private Super Admin preview — invisible to everyone else. Use the gold banner to go back.");
    setDrawerOrg(null);
    setTimeout(() => r.push("/"), 350);
  }

  if (!profile) return <Gate><Shell title="Super Admin"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  if (!isSuper && !isDgm) return <Gate><Shell title="Super Admin"><EmptyState icon={ShieldCheck} title="Super Admin / DGM only" text="This area is restricted." /></Shell></Gate>;
  const dgmFeesNote = "DGM collection = sum of fee_transactions in the month (he has read-only DB policy on fees + organisations + subscription payments).";
  const { stuBy, clsBy, teachBy, peopleBy, revByOrg, feesByOrg, lastAct, totalRev, rev30, trialsExpiring, counts, statusOf, revBars, perOrgBars, donutParts, totalStudents, totalTeachers } = calc;
  const statusTone = (o: any) => ({ paid: "ok", trial: "warn", overdue: "bad", suspended: "bad" }[statusOf(o)] || "");
  const daysLeft = (o: any) => { const end = o.paid_until || o.trial_end; return end ? Math.ceil((new Date(end).getTime() - Date.now()) / 864e5) : null; };
  const rolesPresent = [...new Set(profiles.map((p) => p.role))];
  const openOrg = () => { setFerr(""); setOrgOpen(true); };
  const openPay = (orgId = "") => { setFerr(""); setPay({ organization_id: orgId, amount: 0, days_delta: 30, note: "" }); setPayOpen(true); };

  return <Gate><Shell title={isDgm ? "DGM — clients & collection (view only)" : "Super Admin — Abdullah"} sub={isDgm ? "You cannot change anything. This builds trust." : "Platform control: clients, money, people, permissions. View-switching is private — never audited for others."}>
    <PageHeader icon={isDgm ? Eye : ShieldCheck} title={isDgm ? "DGM console" : "Super Admin"} sub={isDgm ? "View-only: client status and collection. No write controls exist here." : "Every client, every rupee, every permission — tap any organisation for its full picture."}
      stats={[
        { icon: Building2, label: "Organisations", value: orgs.length, sub: `${counts.paid} paid · ${counts.trial} trial` },
        { icon: Users, label: "Students", value: totalStudents, sub: `${totalTeachers} teachers` },
        { icon: Wallet, label: "Revenue 30d", value: fmtRs(rev30), sub: `all-time ${fmtRs(totalRev)}` },
        { icon: Clock3, label: "Trials ending ≤7d", value: trialsExpiring, sub: counts.overdue ? `${counts.overdue} overdue` : "none overdue", },
      ]}
      actions={isSuper ? <><AddBtn onClick={openOrg}>New organisation</AddBtn><button className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.45)", background: "rgba(255,255,255,.08)" }} onClick={() => openPay("")}><Wallet size={16} /> Record payment</button></> : null} />
    {isDgm ? <div className="msgbar info"><ShieldCheck size={18} /><span><b>View only.</b> {dgmFeesNote} His share is set on his profile (dgm_share_pct).</span></div> : null}
    {!loaded ? <><SkeletonHero /><SkeletonCards count={4} /></> : <>

    <div className="grid g2" style={{ alignItems: "start" }}>
      <div className="card lift"><div className="card-title"><Wallet size={19} /> Revenue by month</div><Bars rows={revBars} /><p className="small muted" style={{ marginTop: 8 }}>Subscription payments per month, last 6 months.</p></div>
      <div className="card lift"><div className="card-title"><Building2 size={19} /> Clients by status</div>
        <Donut parts={donutParts.length ? donutParts : [{ label: "No orgs", value: 1, color: "#9db8ad" }]} />
        <p className="small muted" style={{ marginTop: 8 }}>Paid {counts.paid} · Trial {counts.trial} · Overdue {counts.overdue} · Suspended {counts.suspended}.</p></div>
    </div>
    {perOrgBars.length ? <div className="card lift" style={{ marginTop: 16 }}><div className="card-title"><Wallet size={19} /> Revenue per organisation (top 5, all time)</div><Bars rows={perOrgBars} /></div> : null}

    <div className="sec-head"><span className="sec-ico"><Building2 size={19} /></span><h2 style={{ margin: 0 }}>Organisations ({orgs.length})</h2><span className="sp" /><span className="small muted">Tap a card for the full picture</span></div>
    {!orgs.length ? <EmptyState icon={Building2} title="No organisations yet" text="Create the first organisation with a trial." actionLabel={isSuper ? "New organisation" : undefined} onAction={openOrg} />
      : <div className="grid g3">{orgs.map((o, i) => { const dl = daysLeft(o); const st = statusOf(o); return (
        <button key={o.id} className="entity-card ui-in" style={{ animationDelay: `${Math.min(i * 45, 400)}ms`, textAlign: "left", width: "100%", cursor: "pointer", font: "inherit" }} onClick={() => setDrawerOrg(o)}>
          <Avatar name={o.name} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="ec-title">{o.name} {o.is_sample ? <span className="badge gold">SAMPLE</span> : null}</span>
            <span className="ec-meta">{o.org_type || "—"}{o.city ? ` · ${o.city}` : ""} · {fmtRs(revByOrg.get(o.id) || 0)} revenue</span>
            <span className="ec-badges"><span className={`badge ${statusTone(o)}`}>{st}</span>{dl !== null ? <span className={`badge num ${dl < 0 ? "bad" : dl <= 7 ? "warn" : ""}`}>{dl < 0 ? `${-dl}d overdue` : `${dl}d left`}</span> : null}</span>
            <span className="ec-stats">
              <span className="ec-stat"><span className="ec-stat-v num">{stuBy.get(o.id) || 0}</span><span className="ec-stat-l">students</span></span>
              <span className="ec-stat"><span className="ec-stat-v num">{teachBy.get(o.id) || 0}</span><span className="ec-stat-l">teachers</span></span>
              <span className="ec-stat"><span className="ec-stat-v num">{clsBy.get(o.id) || 0}</span><span className="ec-stat-l">classes</span></span>
            </span>
          </span>
        </button>); })}</div>}

    {isSuper ? <div className="card lift" style={{ marginTop: 18 }}><div className="card-title"><Sparkles size={19} /> Demo data — Super Admin inject (anytime)</div>
      <p className="small muted" style={{ marginTop: 0 }}>Switch into an organisation above (private), then inject there — or open any organisation card and inject into it directly. Removal deletes only is_demo rows; real accounts/data stay untouched.</p><DemoBtns /></div> : null}

    <div className="sec-head"><span className="sec-ico"><Users size={19} /></span><h2 style={{ margin: 0 }}>People &amp; permissions</h2><span className="sp" /><span className="badge num">{profiles.length} people</span></div>
    <div className="card" style={{ overflowX: "auto", padding: 6 }}><table className="responsive"><thead><tr><th>Name</th><th>Role</th><th>Org</th><th>Audit-below</th><th>Module permissions</th>{isSuper ? <th>Actions</th> : null}</tr></thead><tbody>
      {profiles.map((p) => { const pc = perms.filter((x) => x.profile_id === p.id).length; return (
        <tr key={p.id}><td data-label="Name"><b>{p.full_name}</b> {p.is_test ? <span className="badge gold">TEST</span> : null}<div className="small muted">{p.email}</div></td><td data-label="Role">{ROLES[p.role]?.label || p.role} <span className="badge num">L{p.level}</span></td><td data-label="Org" className="small">{orgs.find((o) => o.id === p.organization_id)?.name || "— (platform)"}</td>
        <td data-label="Audit below">{p.can_see_audit_below ? <span className="badge ok">Yes</span> : <span className="badge">No</span>}{isSuper ? <button className="btn small ghost" style={{ marginLeft: 6 }} onClick={() => toggleAudit(p)}>{p.can_see_audit_below ? "Remove" : "Assign"}</button> : null}</td>
        <td data-label="Permissions"><span className="badge num">{pc} on</span></td>
        {isSuper ? <td data-label="Actions"><span className="row" style={{ flexWrap: "wrap" }}><button className="btn small ghost" onClick={() => r.push(`/permissions?tab=user&subject=${p.id}`)}><KeyRound size={14} /> Permissions</button><button className="btn small ghost" onClick={() => { setFerr(""); setRoleVal(p.role); setRoleFor(p); }}>Change role</button></span></td> : null}</tr>); })}
    </tbody></table>{!profiles.length ? <div className="empty" style={{ border: 0, padding: "18px 10px" }}><b>No people yet</b></div> : null}</div>

    <div className="sec-head"><span className="sec-ico gold"><ListChecks size={19} /></span><h2 style={{ margin: 0 }}>Role × module matrix</h2></div>
    <div className="card" style={{ overflowX: "auto", padding: 6 }}><table className="responsive"><thead><tr><th>Module permission</th>{rolesPresent.map((rl) => <th key={rl}>{(ROLES[rl]?.label || rl).replace(/ \(.*\)/, "")}</th>)}</tr></thead><tbody>
      {PERMISSIONS.map((perm) => <tr key={perm}><td data-label="Module"><b>{perm}</b></td>{rolesPresent.map((rl) => { const n = profiles.filter((p) => p.role === rl && perms.some((x) => x.profile_id === p.id && x.permission === perm)).length; return <td key={rl} data-label={ROLES[rl]?.label || rl}>{n ? <span className="badge ok num">{n} user(s)</span> : <span className="badge num">—</span>}</td>; })}</tr>)}
    </tbody></table><p className="small muted" style={{ padding: "8px 12px", margin: 0 }}>Counts of users holding each module permission. Edit per-person grants via <b>Permissions</b> on any row above — every save is audited.</p></div>

    <div className="sec-head"><span className="sec-ico gold"><Landmark size={19} /></span><h2 style={{ margin: 0 }}>Departments</h2></div>
    <div className="card"><div className="row" style={{ flexWrap: "wrap" }}>{DEPARTMENTS.map((dep) => { const dn = depts.find((x: any) => x.name === dep); const n = dn ? profiles.filter((p) => (p as any).department_id === dn.id).length : 0; return <span key={dep} className="badge">{dep}{dn ? ` · ${n}` : ""}</span>; })}</div><p className="small muted" style={{ marginTop: 8 }}>Seeded per organisation in SAMPLE data. Department permissions use the matrix above.</p></div>

    <div className="sec-head"><span className="sec-ico"><ScrollText size={19} /></span><h2 style={{ margin: 0 }}>Latest platform activity</h2></div>
    <div className="card" style={{ padding: 6 }}>{auditRows.slice(0, 8).map((a: any, i: number) => (
      <div key={i} className="row-item"><span className="small"><b>{a.actor_name}</b> <span className="badge">{a.action}</span> <span className="muted">· {orgs.find((o) => o.id === a.organization_id)?.name || "platform"}</span></span><span className="muted small num">{String(a.created_at || "").slice(0, 16).replace("T", " ")}</span></div>))}
      {!auditRows.length ? <p className="muted small" style={{ padding: 12 }}>No activity recorded yet.</p> : null}</div>

    <div className="sec-head"><span className="sec-ico"><HeartPulse size={19} /></span><h2 style={{ margin: 0 }}>System health</h2></div>
    <div className="grid g3">
      <div className="card lift"><div className="small muted">Release</div><b>v3.6.1 — Abdullah Rule + Super Admin</b><div className="small muted">Production: classdesk-enterprise.vercel.app</div></div>
      <div className="card lift"><div className="small muted">Database rows (loaded)</div><b className="num">{studentsTotalLabel(stuOrg.length, profiles.length, orgs.length)}</b><div className="small muted">students · people · organisations</div></div>
      <div className="card lift"><div className="small muted">Client status</div><b>{counts.paid} paid · {counts.trial} trial · {counts.overdue} overdue · {counts.suspended} suspended</b><div className="small muted">Across {orgs.length} organisation(s)</div></div>
    </div>

    <div className="sec-head"><span className="sec-ico"><ListChecks size={19} /></span><h2 style={{ margin: 0 }}>Guide schools (Super Admin checklist)</h2></div>
    <div className="card"><ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.9 }}><li>Create organisation with 14-day trial.</li><li>Ask school to sign up principal (or create TEST-style account and hand over).</li><li>Switch privately into the school → check classes, sample students, timetable.</li><li>Show: attendance one-tap, fee receipt, WhatsApp absent message, parent QR card.</li><li>When paid: Apply days (+30/365) here. DGM sees status + collection, nothing else.</li></ol></div>
    </>}

    {isSuper ? <FAB onClick={openOrg} label="New org" icon={SquarePlus} /> : null}

    {/* Org detail drawer */}
    <Drawer open={!!drawerOrg} onClose={() => setDrawerOrg(null)} title={drawerOrg?.name || ""} sub={drawerOrg ? `${drawerOrg.org_type || ""}${drawerOrg.city ? " · " + drawerOrg.city : ""} · ${statusOf(drawerOrg)}` : undefined} icon={Building2}
      footer={isSuper ? <div style={{ display: "flex", gap: 8, flexWrap: "wrap", width: "100%" }}>
        <button className="btn gold" onClick={() => viewSwitch(drawerOrg)}><DoorOpen size={15} /> View as this org</button>
        <button className="btn ghost" onClick={() => openPay(drawerOrg.id)}><Wallet size={15} /> Record payment</button>
        {/suspend/i.test(drawerOrg?.status || "") ? <button className="btn" onClick={() => setSuspend(drawerOrg, false)}><CircleCheck size={15} /> Activate</button> : <button className="btn danger" onClick={() => setSuspend(drawerOrg, true)}><Ban size={15} /> Suspend</button>}
      </div> : <span className="small muted">DGM view — read only.</span>}>
      {drawerOrg ? <div>
        <div className="grid g3">
          <div><div className="small muted">Students</div><b className="num">{stuBy.get(drawerOrg.id) || 0}</b></div>
          <div><div className="small muted">Teachers</div><b className="num">{teachBy.get(drawerOrg.id) || 0}</b></div>
          <div><div className="small muted">Classes</div><b className="num">{clsBy.get(drawerOrg.id) || 0}</b></div>
          <div><div className="small muted">People</div><b className="num">{peopleBy.get(drawerOrg.id) || 0}</b></div>
          <div><div className="small muted">Fees collected</div><b className="num">{fmtRs(feesByOrg.get(drawerOrg.id) || 0)}</b></div>
          <div><div className="small muted">Plan revenue</div><b className="num">{fmtRs(revByOrg.get(drawerOrg.id) || 0)}</b></div>
        </div>
        <div className="card" style={{ marginTop: 14, background: "#fbfaf6" }}>
          <div className="row-item"><span className="small muted">Status</span><span className={`badge ${statusTone(drawerOrg)}`}>{statusOf(drawerOrg)}</span></div>
          <div className="row-item"><span className="small muted">Trial ends</span><b className="num">{drawerOrg.trial_end || "—"}</b></div>
          <div className="row-item"><span className="small muted">Paid until</span><b className="num">{drawerOrg.paid_until || "—"}</b></div>
          <div className="row-item"><span className="small muted">Days left</span><b className="num">{daysLeft(drawerOrg) !== null ? daysLeft(drawerOrg) + "d" : "—"}</b></div>
          <div className="row-item"><span className="small muted">Last activity</span><b className="num">{lastAct.get(drawerOrg.id) ? String(lastAct.get(drawerOrg.id)).slice(0, 16).replace("T", " ") : "—"}</b></div>
        </div>
        <div className="card-title" style={{ marginTop: 14 }}><Wallet size={17} /> Recent plan payments</div>
        {payments.filter((x) => x.organization_id === drawerOrg.id).slice(0, 5).map((x: any) => (
          <div key={x.id} className="row-item"><span className="small"><b className="num">{fmtRs(x.amount)}</b> <span className="muted">· {x.days_delta > 0 ? "+" : ""}{x.days_delta}d · {x.note || ""}</span></span><span className="muted small num">{String(x.created_at || "").slice(0, 10)}</span></div>))}
        {!payments.some((x) => x.organization_id === drawerOrg.id) ? <p className="muted small">No plan payments yet.</p> : null}
        {isSuper ? <div className="card" style={{ marginTop: 14 }}><div className="card-title"><Sparkles size={17} /> Demo data for this org</div>
          <p className="small muted" style={{ marginTop: 0 }}>Realistic varied demo set, tagged is_demo — removal never touches real rows.</p>
          <div className="row" style={{ flexWrap: "wrap" }}>
            <button className="btn small gold" disabled={busy} onClick={() => injectDemo(drawerOrg)}><Sparkles size={14} /> Inject demo</button>
            <button className="btn small danger" disabled={busy} onClick={() => setDemoRemoveOrg(drawerOrg)}>Remove demo</button>
          </div></div> : null}
      </div> : null}
    </Drawer>

    <Confirm open={!!demoRemoveOrg} onClose={() => setDemoRemoveOrg(null)} title="Remove demo data?" confirmLabel="Yes, remove demo only"
      body={demoRemoveOrg ? `Only demo-tagged rows in ${demoRemoveOrg.name} are deleted. Real students, fees and records stay untouched.` : ""}
      busy={busy} onConfirm={removeDemoOrg} />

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

    <Modal open={!!permFor} onClose={() => setPermFor(null)} title="Module permissions" sub={permFor ? `${permFor.full_name} · ${ROLES[permFor.role]?.label || permFor.role}` : undefined} icon={KeyRound} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setPermFor(null)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={savePerms} disabled={busy}>{busy ? "Saving…" : "Save permissions"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={savePerms}>
        <p className="small muted" style={{ marginTop: 0 }}>Extra module grants for this user. Core role access is unchanged; audit-below is separate (row action).</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {PERMISSIONS.map((perm) => { const on = permSet.has(perm); return (
            <label key={perm} className="row-item" style={{ cursor: "pointer", margin: 0 }}>
              <span className="row" style={{ gap: 10 }}><input type="checkbox" checked={on} onChange={() => setPermSet((prev) => { const n = new Set(prev); if (n.has(perm)) n.delete(perm); else n.add(perm); return n; })} style={{ width: 20, height: 20, accentColor: "var(--teal-700)" }} /><b>{perm}</b></span>
              <span className={`badge ${on ? "ok" : ""}`}>{on ? "ON" : "off"}</span>
            </label>); })}
        </div>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  </Shell></Gate>;
}

function studentsTotalLabel(students: number, people: number, orgs: number) { return `${students.toLocaleString()} · ${people} · ${orgs}`; }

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
      <button className="btn gold" disabled={busy} onClick={async () => { setBusy(true); const r = await addDemoData(scopeOrg(), ownerId()); setBusy(false); if (r.ok) toast.success("Demo data injected", r.msg); else toast.info("Demo already present", r.msg); load(); }}><Sparkles size={15} /> Inject Demo Data</button>
      <button className="btn danger" disabled={busy || !n} onClick={() => setConfirmOpen(true)}>Remove Demo Data</button>
    </div>
    <Confirm open={confirmOpen} onClose={() => setConfirmOpen(false)} busy={busy} title="Remove demo data?" confirmLabel="Yes, remove demo only"
      body="Only demo-tagged rows in the current view are deleted. Your real students, fees and records stay untouched."
      onConfirm={async () => { setBusy(true); try { const r = await removeDemoData(scopeOrg(), ownerId()); toast.success("Demo data removed", r.msg); } catch (e: any) { toast.error("Could not remove demo data", e.message); } setBusy(false); setConfirmOpen(false); load(); }} />
  </div>;
}
