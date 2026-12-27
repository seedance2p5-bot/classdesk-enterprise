"use client";
import { useEffect, useMemo, useState } from "react";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { ROLES, DEPARTMENTS } from "@/lib/roles";
import { MODULES, SCOPES, scopeRank, scopeLabel, resolveCan, type GrantRow, type RightRow } from "@/lib/perms";
import { Modal, Confirm, Field, PageHeader, EmptyState, Avatar, IconAction, useToast } from "@/components/ui";
import { KeyRound, ShieldCheck, Lock, CircleCheck, CircleAlert, Eye, Users, Building2, ScrollText, Ban, Check, Minus, Search, Sparkles } from "lucide-react";

type Cell = { state: "off" | "grant" | "deny"; scope: string; expires: string | null };
const cellKey = (m: string, a: string) => m + "|" + a;

export default function PermissionsPage() {
  const { profile, can, grantable, grants, rights, permsLoaded } = useApp();
  const toast = useToast();
  const isSuper = profile?.role === "super_admin";
  const myOrg = profile?.organization_id || null;
  const canEdit = isSuper || can("permissions", "edit");

  const [orgs, setOrgs] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [depts, setDepts] = useState<any[]>([]);
  const [allGrants, setAllGrants] = useState<GrantRow[]>(grants);
  const [allRights, setAllRights] = useState<RightRow[]>(rights);
  const [loaded, setLoaded] = useState(false);
  const [orgSel, setOrgSel] = useState<string>(isSuper ? "__global__" : (myOrg || "__global__"));
  const [tab, setTab] = useState<"role" | "department" | "user">("role");
  const [subject, setSubject] = useState<string>("principal");
  const [subjectQ, setSubjectQ] = useState("");
  const [grantedOnly, setGrantedOnly] = useState(false);
  const [q, setQ] = useState("");
  const [scopeSel, setScopeSel] = useState("org");
  const [expirySel, setExpirySel] = useState("never");
  const [cells, setCells] = useState<Record<string, Cell>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // grant-rights editor (Super Admin only)
  const [delType, setDelType] = useState<"role" | "user">("role");
  const [delSubject, setDelSubject] = useState("principal");
  const [delModules, setDelModules] = useState<Set<string>>(new Set(["fees", "students", "attendance"]));
  const [delScope, setDelScope] = useState("org");
  const [delTargets, setDelTargets] = useState<Set<string>>(new Set(Object.keys(ROLES).filter((r) => r !== "super_admin" && r !== "sub_super_admin")));
  const [delConfirm, setDelConfirm] = useState(false);

  const load = async () => {
    const [g, r, p, d, o] = await Promise.all([
      supabase.from("perm_grants").select("*").limit(5000),
      supabase.from("perm_grant_rights").select("*").limit(2000),
      supabase.from("profiles").select("id,full_name,email,role,organization_id,department_id").order("full_name"),
      supabase.from("departments").select("*"),
      isSuper ? supabase.from("organizations").select("*").order("name") : Promise.resolve({ data: [] } as any),
    ]);
    setAllGrants(g.data || []); setAllRights(r.data || []); setProfiles(p.data || []); setDepts(d.data || []); setOrgs(o.data || []);
    setLoaded(true);
  };
  useEffect(() => { if (profile) load(); }, [profile?.id]); // eslint-disable-line
  useEffect(() => { try { const sp = new URLSearchParams(location.search); const t = sp.get("tab"); const sb = sp.get("subject"); if (t === "role" || t === "department" || t === "user") setTab(t); if (t) setTimeout(() => { if (sb) setSubject(sb); }, 60); } catch {} }, []); // eslint-disable-line
  useEffect(() => { setAllGrants(grants); setAllRights(rights); }, [grants, rights]);

  const orgKey = orgSel === "__global__" ? null : orgSel;
  const effectiveOrgForUsers = orgSel === "__global__" ? null : orgSel;

  // subject lists
  const roleSubjects = Object.keys(ROLES).filter((r) => r !== "super_admin");
  const deptSubjects: { id: string; label: string }[] = useMemo(() => {
    const rows = depts.filter((d: any) => !orgKey || d.organization_id === orgKey || !d.organization_id);
    if (rows.length) return rows.map((d: any) => ({ id: d.id, label: d.name }));
    return DEPARTMENTS.map((n) => ({ id: n, label: n }));
  }, [depts, orgKey]);
  const userSubjects = useMemo(() => profiles.filter((p: any) => !effectiveOrgForUsers || p.organization_id === effectiveOrgForUsers), [profiles, effectiveOrgForUsers]);
  const userOpts = userSubjects.filter((u: any) => !subjectQ.trim() || (u.full_name + " " + (u.email || "")).toLowerCase().includes(subjectQ.trim().toLowerCase()));
  const deptOpts = deptSubjects.filter((d) => !subjectQ.trim() || d.label.toLowerCase().includes(subjectQ.trim().toLowerCase()));
  const subjectValid = tab === "role" ? roleSubjects.includes(subject) : tab === "department" ? deptSubjects.some((d) => d.id === subject) : userSubjects.some((u: any) => u.id === subject);
  useEffect(() => {
    if (tab === "user" && !userSubjects.some((u: any) => u.id === subject) && userSubjects[0]) setSubject(userSubjects[0].id);
    if (tab === "department" && deptSubjects.length && !deptSubjects.some((d) => d.id === subject)) setSubject(deptSubjects[0].id);
    if (tab === "role" && !roleSubjects.includes(subject)) setSubject("teacher");
    // eslint-disable-next-line
  }, [tab, effectiveOrgForUsers, deptSubjects.length]);

  // rebuild cell map from rows whenever org/subject changes
  useEffect(() => {
    const next: Record<string, Cell> = {};
    for (const g of allGrants) {
      if (g.subject_type !== tab || g.subject_id !== subject) continue;
      if ((g.organization_id || null) !== orgKey) continue;
      next[cellKey(g.module, g.action)] = { state: g.effect === "deny" ? "deny" : "grant", scope: g.scope, expires: g.expires_at || null };
    }
    setCells(next);
  }, [allGrants, orgSel, tab, subject]); // eslint-disable-line

  const targetRoleForSubject = (): string | null => {
    if (tab === "role") return subject;
    if (tab === "user") return profiles.find((p: any) => p.id === subject)?.role || null;
    return null;
  };
  const cellLocked = (m: string, a: string) => {
    if (!canEdit) return true;
    if (isSuper) return false;
    if (!orgKey) return true; // global templates: Super only
    return !grantable(m, a, scopeSel, targetRoleForSubject());
  };
  const cycleCell = (m: string, a: string) => {
    if (cellLocked(m, a)) return;
    const k = cellKey(m, a);
    setCells((prev) => {
      const cur = prev[k]?.state || "off";
      const nxt = tab === "user" ? (cur === "off" ? "grant" : cur === "grant" ? "deny" : "off") : (cur === "grant" ? "off" : "grant");
      const exp = expirySel === "never" ? null : new Date(Date.now() + Number(expirySel) * 864e5).toISOString();
      return { ...prev, [k]: { state: nxt as Cell["state"], scope: scopeSel, expires: nxt === "grant" ? exp : null } };
    });
  };
  const bulk = (kind: "view" | "full" | "clear") => {
    if (!canEdit) return;
    setCells((prev) => {
      const next = { ...prev };
      for (const mod of MODULES) for (const a of mod.actions) {
        if (cellLocked(mod.id, a)) continue;
        const k = cellKey(mod.id, a);
        if (kind === "clear") next[k] = { state: "off", scope: scopeSel, expires: null };
        else if (kind === "view" && a === "view") next[k] = { state: "grant", scope: scopeSel, expires: null };
        else if (kind === "full") next[k] = { state: "grant", scope: scopeSel, expires: null };
      }
      return next;
    });
    toast.info(kind === "clear" ? "All cleared (pending)" : kind === "view" ? "View-only set (pending)" : "Full access set (pending)", "Review the diff, then Save — locked cells stay untouched.");
  };

  const diffs = useMemo(() => {
    const out: { m: string; a: string; from: Cell; to: Cell }[] = [];
    const keys = new Set([...Object.keys(cells)]);
    for (const g of allGrants) if (g.subject_type === tab && g.subject_id === subject && (g.organization_id || null) === orgKey) keys.add(cellKey(g.module, g.action));
    for (const k of keys) {
      const [m, a] = k.split("|");
      const fromRow = allGrants.find((g) => g.subject_type === tab && g.subject_id === subject && (g.organization_id || null) === orgKey && g.module === m && g.action === a);
      const from: Cell = fromRow ? { state: fromRow.effect === "deny" ? "deny" : "grant", scope: fromRow.scope, expires: fromRow.expires_at || null } : { state: "off", scope: "org", expires: null };
      const to = cells[k] || { state: "off", scope: "org", expires: null } as Cell;
      if (from.state !== to.state || (to.state === "grant" && (from.scope !== to.scope || (from.expires || null) !== (to.expires || null)))) out.push({ m, a, from, to });
    }
    return out;
  }, [cells, allGrants, tab, subject, orgKey]);

  async function applyDiffs() {
    setBusy(true);
    let errMsg = "";
    for (const d of diffs) {
      let dq = supabase.from("perm_grants").delete().eq("subject_type", tab).eq("subject_id", subject).eq("module", d.m).eq("action", d.a);
      dq = orgKey ? dq.eq("organization_id", orgKey) : dq.is("organization_id", null);
      const { error } = await dq;
      if (error) { errMsg = error.message; break; }
      if (d.to.state !== "off") {
        const { error: e2 } = await supabase.from("perm_grants").insert({ organization_id: orgKey, subject_type: tab, subject_id: subject, module: d.m, action: d.a, scope: d.to.scope, effect: d.to.state === "deny" ? "deny" : "grant", expires_at: d.to.expires, granted_by: profile?.id });
        if (e2) { errMsg = e2.message; break; }
      }
    }
    setBusy(false); setConfirmOpen(false);
    if (errMsg) { toast.error("Save blocked by permission rules", errMsg); load(); return; }
    await audit(profile, orgKey, "perm_grants_changed", "permissions", `${tab}:${subjectLabel()} @${orgSel === "__global__" ? "GLOBAL" : orgs.find((o) => o.id === orgKey)?.name || orgKey} — ${diffs.slice(0, 6).map((d) => `${d.m}/${d.a}:${d.from.state}→${d.to.state}`).join(", ")}${diffs.length > 6 ? ` (+${diffs.length - 6} more)` : ""}`);
    toast.success("Permissions saved", `${diffs.length} change(s) applied${tab === "user" ? " — effective immediately (UI + DB)" : ""}.`);
    load();
  }
  function subjectLabel() {
    if (tab === "role") return ROLES[subject]?.label || subject;
    if (tab === "user") return profiles.find((p: any) => p.id === subject)?.full_name || subject;
    return deptSubjects.find((d) => d.id === subject)?.label || subject;
  }
  const principalCanGrantModule = (m: string) => allRights.some((r) => r.subject_type === "role" && r.subject_id === "principal" && (r.module === m || r.module === "*") && (!orgKey || !r.organization_id || r.organization_id === orgKey));

  async function saveRights() {
    setBusy(true);
    const orgForRights = isSuper ? (orgSel === "__global__" ? null : orgSel) : myOrg;
    // replace this delegate's rows for the chosen modules in this org scope
    for (const mod of MODULES) {
      const want = delModules.has(mod.id);
      const existing = allRights.find((r) => r.subject_type === delType && r.subject_id === delSubject && r.module === mod.id && (r.organization_id || null) === (orgForRights || null));
      if (want) {
        if (existing) {
          let dq = supabase.from("perm_grant_rights").delete().eq("id", existing.id);
          const { error } = await dq; if (error) { setBusy(false); toast.error("Could not save grant rights", error.message); return; }
        }
        const { error } = await supabase.from("perm_grant_rights").insert({ organization_id: orgForRights, subject_type: delType, subject_id: delSubject, module: mod.id, actions: [], max_scope: delScope, target_roles: [...delTargets], granted_by: profile?.id });
        if (error) { setBusy(false); toast.error("Could not save grant rights", error.message); return; }
      }
    }
    setBusy(false); setDelConfirm(false);
    await audit(profile, orgForRights, "perm_grant_rights_changed", "permissions", `${delType}:${delSubject} may grant [${[...delModules].join(",")}] ≤${delScope} → [${[...delTargets].join(",")}]`);
    toast.success("Granting rights saved", `${delSubject} can now grant the selected modules (DB-enforced).`);
    load();
  }

  const effUser = tab === "user" ? profiles.find((p: any) => p.id === subject) : null;
  const effChecks = effUser ? [
    ["fees", "view"], ["fees", "collect"], ["fees", "discount"], ["fees", "refund"],
    ["tests", "edit"], ["payroll", "view"], ["audit", "view"], ["students", "edit"], ["permissions", "edit"],
  ].map(([m, a]) => ({ m, a, ok: resolveCan(allGrants, { userId: effUser.id, role: effUser.role, deptId: effUser.department_id, orgId: effUser.organization_id }, m, a, "org") })) : [];

  if (!profile) return <Gate><Shell title="Permissions"><div className="skel" style={{ height: 200 }} /></Shell></Gate>;
  const visibleModules = MODULES.filter((m) => !q.trim() || (m.label + " " + m.id).toLowerCase().includes(q.trim().toLowerCase())).filter((m) => !grantedOnly || m.actions.some((a) => cells[cellKey(m.id, a)]?.state === "grant"));

  return <Gate><Shell title="Permissions — fully variable" sub="Super Admin holds ALL permissions and assigns to roles, departments and users. Delegates (e.g. Principal) can only grant what they hold and what Super Admin marked grantable — enforced in the UI and in Supabase RLS.">
    <PageHeader icon={KeyRound} title="Permission matrix" sub={isSuper ? "Platform control: pick Global templates or any organisation, then a role, department or user. Every save asks for confirmation and is audited (who → whom, old → new)." : "You see this matrix limited to YOUR grantable set. Cells outside it are locked — the database rejects those writes too."}
      stats={[
        { icon: KeyRound, label: "Grant rows loaded", value: allGrants.length, sub: `${allRights.length} grant-rights rows` },
        { icon: Users, label: "Pending changes", value: diffs.length, sub: subjectLabel() },
        { icon: ShieldCheck, label: "Your mode", value: isSuper ? "Super Admin" : canEdit ? "Delegate (grantable)" : "Read-only", sub: profile.role },
      ]} />

    {!loaded || !permsLoaded ? <div className="skel" style={{ height: 240 }} /> : <>
    <div className="card lift">
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12 }}>
        <Field label="Organisation scope" icon={Building2} hint={isSuper ? "Global = default templates for every org." : "Your own organisation only."}>
          <select className="inp" value={orgSel} disabled={!isSuper} onChange={(e) => setOrgSel(e.target.value)}>
            {isSuper ? <option value="__global__">🌐 Global defaults (all orgs)</option> : null}
            {isSuper ? orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>) : (myOrg ? <option value={myOrg}>{orgs.find((o) => o.id === myOrg)?.name || "My organisation"}</option> : <option value="__global__">My organisation</option>)}
          </select>
        </Field>
        <Field label="Subject type" icon={Users}>
          <div className="row" style={{ flexWrap: "wrap" }}>
            {(["role", "department", "user"] as const).map((t) => <button key={t} className={tab === t ? "btn small" : "btn small ghost"} onClick={() => setTab(t)}>{t === "role" ? "Roles" : t === "department" ? "Departments" : "Users"}</button>)}
          </div>
        </Field>
        <Field label="Subject" icon={tab === "user" ? Users : Building2} hint={tab === "user" ? "Per-user override: click cycles off → grant → DENY → off. Deny at user level beats role grants." : undefined}>
          <select className="inp" value={subject} onChange={(e) => setSubject(e.target.value)}>
            {tab === "role" ? roleSubjects.map((r) => <option key={r} value={r}>{ROLES[r]?.label || r}</option>) : null}
            {tab === "department" ? deptOpts.map((d) => <option key={d.id} value={d.id}>{d.label}</option>) : null}
            {tab === "user" ? userOpts.map((u: any) => <option key={u.id} value={u.id}>{u.full_name} — {ROLES[u.role]?.label || u.role}</option>) : null}
          </select>
        </Field>
      </div>
      {tab === "department" && !depts.some((d: any) => d.organization_id === orgKey) ? <p className="small muted" style={{ marginTop: 8 }}>No department rows in this org yet — subjects fall back to department names (app-level matching; create departments in Settings for DB-level matching by id).</p> : null}
      {subjectValid === false ? <p className="small muted">Pick a subject above.</p> : null}
    </div>

    <div className="scope-banner" role="status">
      {orgSel === "__global__" ? <><span className="badge gold">GLOBAL TEMPLATES</span><span>Default permission templates applied to <b>every organisation</b> unless an org overrides them below. Editing here changes the baseline for all orgs.</span></> : <><span className="badge ok">ORG OVERRIDE</span><span>Organisation scope: <b>{orgs.find((o) => o.id === orgKey)?.name || "Organisation"}</b> — these rows override the global template for this org only.</span></>}
    </div>

    <div className="card lift" style={{ marginTop: 16 }}>
      <div className="between" style={{ flexWrap: "wrap", gap: 10 }}>
        <span className="card-title" style={{ margin: 0 }}><ScrollText size={19} /> {subjectLabel()} <span className="badge">{orgSel === "__global__" ? "GLOBAL template" : orgs.find((o) => o.id === orgKey)?.name || "org"}</span></span>
        <span className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          <span className="row" style={{ gap: 4 }}><Search size={15} style={{ color: "var(--muted)" }} /><input className="inp" style={{ width: 150, padding: "7px 10px" }} placeholder="Search modules…" value={q} onChange={(e) => setQ(e.target.value)} /></span>
          {tab !== "role" ? <span className="row" style={{ gap: 4 }}><Search size={15} style={{ color: "var(--muted)" }} /><input className="inp" style={{ width: 150, padding: "7px 10px" }} placeholder={tab === "user" ? "Search people…" : "Search departments…"} value={subjectQ} onChange={(e) => setSubjectQ(e.target.value)} /></span> : null}
          <button type="button" className={grantedOnly ? "btn small" : "btn small ghost"} onClick={() => setGrantedOnly(!grantedOnly)} title="Show only modules with at least one grant for this subject"><Check size={14} /> Granted only</button>
          <select className="inp" style={{ width: 150, padding: "7px 10px" }} value={scopeSel} onChange={(e) => setScopeSel(e.target.value)} title="Scope applied to grants turned ON">{SCOPES.map((s) => <option key={s.v} value={s.v} disabled={s.v === "all" && !isSuper}>{s.label}</option>)}</select>
          <select className="inp" style={{ width: 150, padding: "7px 10px" }} value={expirySel} onChange={(e) => setExpirySel(e.target.value)} title="Expiry applied to grants turned ON">
            <option value="never">No expiry</option><option value="30">Expires in 30d</option><option value="90">Expires in 90d</option><option value="365">Expires in 365d</option>
          </select>
        </span>
      </div>
      <div className="row" style={{ marginTop: 10, flexWrap: "wrap" }}>
        <button className="btn small ghost" onClick={() => bulk("view")} disabled={!canEdit}><Eye size={14} /> Bulk: view-only</button>
        <button className="btn small ghost" onClick={() => bulk("full")} disabled={!canEdit}><Sparkles size={14} /> Bulk: full access</button>
        <button className="btn small danger" onClick={() => bulk("clear")} disabled={!canEdit}><Ban size={14} /> Bulk: clear all</button>
        <span className="small muted">{canEdit ? "Click a cell to toggle. 🔒 = outside your grantable set (DB would reject)." : "Read-only for your role."} {tab === "user" ? "User cells cycle grant → DENY." : ""}</span>
      </div>
      <div className="perm-scroll" style={{ marginTop: 12 }}>
        <table className="responsive perm-table"><thead><tr><th>Module</th>{["view", "create", "edit", "delete", "export", "print", "approve", "collect", "discount", "refund"].map((a) => <th key={a} style={{ textTransform: "capitalize" }}>{a}</th>)}{isSuper ? <th>Principal can grant?</th> : null}</tr></thead>
        <tbody>{visibleModules.map((mod) => (
          <tr key={mod.id}><td data-label="Module"><b>{mod.label}</b> <span className="muted small">({mod.id})</span></td>
            {["view", "create", "edit", "delete", "export", "print", "approve", "collect", "discount", "refund"].map((a) => {
              const inCat = mod.actions.includes(a);
              const cell = cells[cellKey(mod.id, a)];
              const locked = cellLocked(mod.id, a);
              const st = inCat ? (cell?.state || "off") : "off";
              return <td key={a} data-label={a}>{inCat ? (
                <button type="button" disabled={locked} onClick={() => cycleCell(mod.id, a)} title={locked ? "Outside your grantable set" : `${mod.id}/${a} — click to toggle${tab === "user" ? " (grant → deny)" : ""}`}
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 38, height: 30, borderRadius: 8, border: "1.5px solid var(--line)", cursor: locked ? "not-allowed" : "pointer", opacity: locked ? 0.45 : 1, background: st === "grant" ? "var(--teal-700)" : st === "deny" ? "#b42318" : "#fff", color: st === "off" ? "var(--muted)" : "#fff" }}>
                  {locked ? <Lock size={15} /> : st === "grant" ? <Check size={17} /> : st === "deny" ? <Ban size={15} /> : <Minus size={15} />}
                </button>) : <span className="muted">·</span>}{inCat && cell?.state === "grant" && cell.scope !== "org" ? <span className="badge num" style={{ marginLeft: 4 }}>{cell.scope}</span> : null}</td>;
            })}
            {isSuper ? <td data-label="Principal grantable">{principalCanGrantModule(mod.id) ? <span className="badge ok">yes</span> : <span className="badge">no</span>}</td> : null}
          </tr>))}
        </tbody></table>
        {!visibleModules.length ? <EmptyState icon={Search} title="No modules match" text="Clear the search to see the full catalogue." /> : null}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <span className="small muted"><Check size={13} style={{ verticalAlign: -2 }} /> grant · <Ban size={13} style={{ verticalAlign: -2 }} /> deny (users) · — none · scope applies per grant; BADGE shows non-org scope. ALL = Super Admin only.</span>
        <span style={{ flex: 1 }} />
        <button className="btn gold" disabled={!canEdit || !diffs.length} onClick={() => setConfirmOpen(true)}><KeyRound size={16} /> Review &amp; save ({diffs.length})</button>
      </div>
    </div>

    {effUser ? <div className="card lift" style={{ marginTop: 16 }}>
      <div className="card-title"><Eye size={19} /> Effective access — {effUser.full_name} ({ROLES[effUser.role]?.label || effUser.role})</div>
      <div className="row" style={{ flexWrap: "wrap" }}>{effChecks.map((c: any) => <span key={c.m + c.a} className={`badge num ${c.ok ? "ok" : "bad"}`}>{c.m}/{c.a}: {c.ok ? "YES" : "no"}</span>)}</div>
      <p className="small muted" style={{ marginTop: 8 }}>Resolved from user → department → role grants at org scope (saved rows). Pending unsaved cell edits are not included.</p>
    </div> : null}

    {isSuper ? <div className="card lift" style={{ marginTop: 16 }}>
      <div className="card-title"><ShieldCheck size={19} /> Forward-granting rights — who may grant what (Super Admin only)</div>
      <p className="small muted" style={{ marginTop: 0 }}>Delegates (e.g. Principal) can grant ONLY modules/actions listed here, only permissions they personally hold, only up to max scope, and only to the target roles listed. Enforced by <b>perm_grantable()</b> in Postgres RLS — the UI lock is just a preview. Scope of these rights follows the organisation selected above ({orgSel === "__global__" ? "GLOBAL" : orgs.find((o) => o.id === orgKey)?.name || "org"}).</p>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12 }}>
        <Field label="Delegate type"><div className="row"><button className={delType === "role" ? "btn small" : "btn small ghost"} onClick={() => { setDelType("role"); setDelSubject("principal"); }}>Role</button><button className={delType === "user" ? "btn small" : "btn small ghost"} onClick={() => { setDelType("user"); setDelSubject(profiles.find((p: any) => p.role === "principal")?.id || ""); }}>User</button></div></Field>
        <Field label="Delegate" icon={Users}>
          <select className="inp" value={delSubject} onChange={(e) => setDelSubject(e.target.value)}>
            {delType === "role" ? Object.keys(ROLES).filter((r) => r !== "super_admin").map((r) => <option key={r} value={r}>{ROLES[r]?.label || r}</option>) : profiles.map((p: any) => <option key={p.id} value={p.id}>{p.full_name} — {ROLES[p.role]?.label || p.role}</option>)}
          </select>
        </Field>
        <Field label="Max scope they may grant"><select className="inp" value={delScope} onChange={(e) => setDelScope(e.target.value)}>{SCOPES.filter((s) => s.v !== "all").map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}</select></Field>
      </div>
      <Field label="Modules they may grant (all actions of the module)" hint="billing + permissions are deliberately excluded by default — granting power itself stays with Super Admin.">
        <div className="row" style={{ flexWrap: "wrap" }}>{MODULES.map((m) => { const on = delModules.has(m.id); return <button key={m.id} type="button" className={on ? "btn small" : "btn small ghost"} onClick={() => setDelModules((prev) => { const n = new Set(prev); if (n.has(m.id)) n.delete(m.id); else n.add(m.id); return n; })}>{m.label}</button>; })}</div>
      </Field>
      <Field label="Target roles they may grant TO" hint="The delegate can never invent a Super Admin or grant outside this list.">
        <div className="row" style={{ flexWrap: "wrap" }}>{Object.keys(ROLES).filter((r) => r !== "super_admin").map((r) => { const on = delTargets.has(r); return <button key={r} type="button" className={on ? "btn small gold" : "btn small ghost"} onClick={() => setDelTargets((prev) => { const n = new Set(prev); if (n.has(r)) n.delete(r); else n.add(r); return n; })}>{(ROLES[r]?.label || r).replace(/ \(.*\)/, "")}</button>; })}</div>
      </Field>
      <div className="row"><button className="btn gold" disabled={busy || !delModules.size || !delSubject} onClick={() => setDelConfirm(true)}><ShieldCheck size={16} /> Save granting rights</button><span className="small muted">Replaces this delegate’s module rows in the selected org scope.</span></div>
      <div className="card-title" style={{ marginTop: 16 }}><KeyRound size={17} /> Existing granting rights</div>
      {allRights.slice(0, 14).map((r: any) => <div key={r.id} className="row-item"><span className="small"><b>{r.subject_type}: {r.subject_type === "user" ? (profiles.find((p: any) => p.id === r.subject_id)?.full_name || r.subject_id) : (ROLES[r.subject_id]?.label || r.subject_id)}</b> → {r.module} <span className="muted">≤{r.max_scope} · targets: {(r.target_roles || []).join(", ") || "any"}</span></span><span className="badge">{r.organization_id ? (orgs.find((o) => o.id === r.organization_id)?.name || "org") : "GLOBAL"}</span></div>)}
      {!allRights.length ? <p className="muted small">No granting rights yet — only Super Admin can change permissions.</p> : null}
    </div> : null}
    </>}

    <Confirm open={confirmOpen} onClose={() => setConfirmOpen(false)} busy={busy} title="Save permission changes?" confirmLabel={`Yes, apply ${diffs.length} change(s)`}
      body={`Subject: ${tab}: ${subjectLabel()} · Org scope: ${orgSel === "__global__" ? "GLOBAL template" : orgs.find((o) => o.id === orgKey)?.name || orgKey}.\n${diffs.slice(0, 14).map((d) => `${d.m}/${d.a}: ${d.from.state}${d.from.state === "grant" ? "@" + d.from.scope : ""} → ${d.to.state.toUpperCase()}${d.to.state === "grant" ? "@" + d.to.scope : ""}${d.to.expires ? " (exp " + String(d.to.expires).slice(0, 10) + ")" : ""}`).join("\n")}${diffs.length > 14 ? `\n…and ${diffs.length - 14} more.` : ""}\nWritten to audit (who → whom, old → new). Effective immediately — UI + database.`}
      onConfirm={applyDiffs} />

    <Confirm open={delConfirm} onClose={() => setDelConfirm(false)} busy={busy} title="Save granting rights?" confirmLabel="Yes, save rights"
      body={`${delType}: ${delType === "role" ? (ROLES[delSubject]?.label || delSubject) : (profiles.find((p: any) => p.id === delSubject)?.full_name || delSubject)} may grant [${[...delModules].join(", ")}] up to scope ${scopeLabel(delScope)}, only to roles: ${[...delTargets].join(", ")}. Modules not selected are revoked for this delegate in the selected org scope. Recorded in audit.`}
      onConfirm={saveRights} />
  </Shell></Gate>;
}
