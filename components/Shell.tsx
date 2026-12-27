"use client";
import Link from "next/link"; import { usePathname, useRouter } from "next/navigation"; import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/lib/store"; import { ToastProvider, Modal, Field } from "@/components/ui"; import { fmtRs } from "@/lib/data"; import { supabase } from "@/lib/supabase"; import { ROLES } from "@/lib/roles";
import { LayoutDashboard, Users, UserPlus, BriefcaseBusiness, CalendarCheck2, ClipboardList, Award, CalendarRange, GraduationCap, Wallet, ChartColumn, MessageCircle, Megaphone, BookOpen, Bus, ScrollText, Settings, ShieldCheck, Eye, Search, Bell, LogOut, PanelLeft, X, Home, MoreHorizontal, ChevronRight, RotateCcw, School, UserRound, KeyRound, Lock } from "lucide-react";
import { ROUTE_MODULE, moduleForPath, MODULE_MAP } from "@/lib/perms";

const ICONS: Record<string, any> = { "/": LayoutDashboard, "/students": Users, "/classes": School, "/teachers": GraduationCap, "/hr": BriefcaseBusiness, "/admissions": UserPlus, "/attendance": CalendarCheck2, "/tests": ClipboardList, "/results": Award, "/timetable": CalendarRange, "/exam": GraduationCap, "/fees": Wallet, "/reports": ChartColumn, "/whatsapp": MessageCircle, "/announcements": Megaphone, "/library": BookOpen, "/transport": Bus, "/audit": ScrollText, "/settings": Settings, "/admin": ShieldCheck, "/dgm": Eye, "/permissions": KeyRound };
const GROUPS: [string, string[]][] = [["Overview", ["/"]], ["People", ["/classes", "/students", "/teachers", "/hr", "/admissions"]], ["Studies", ["/attendance", "/tests", "/results", "/timetable", "/exam"]], ["Money", ["/fees", "/reports"]], ["Communication", ["/whatsapp", "/announcements", "/library", "/transport"]], ["System", ["/dgm", "/audit", "/settings", "/admin", "/permissions"]]];
const DOMAIN: Record<string, string[]> = { accountant: ["/", "/students", "/classes", "/fees", "/reports", "/announcements", "/settings"], reception: ["/", "/admissions", "/students", "/classes", "/announcements", "/settings"], library: ["/", "/library", "/students", "/classes", "/teachers", "/settings"], transport: ["/", "/transport", "/students", "/classes", "/settings"], hr: ["/", "/hr", "/students", "/classes", "/teachers", "/timetable", "/reports", "/announcements", "/settings"], exam_controller: ["/", "/tests", "/results", "/exam", "/classes", "/teachers", "/settings"], teacher: ["/", "/students", "/classes", "/teachers", "/attendance", "/tests", "/results", "/timetable", "/whatsapp", "/announcements", "/settings"], solo_teacher: ["/", "/students", "/classes", "/teachers", "/attendance", "/tests", "/results", "/timetable", "/whatsapp", "/announcements", "/settings"] };


// v3.8 NAV PLANS — only the items each role actually needs, intersected live
// with the permission system (can(module,'view')) so revoking a grant hides
// its nav item immediately. Bottom nav = top 4 of the plan + More sheet.
const NAV_LABELS: Record<string, string> = { "/": "Dashboard", "/classes": "Classes", "/students": "Students", "/teachers": "Teachers", "/attendance": "Attendance", "/timetable": "Timetable", "/tests": "Tests", "/results": "Results", "/fees": "Fees", "/admissions": "Admissions", "/hr": "HR", "/library": "Library", "/transport": "Transport", "/whatsapp": "WhatsApp", "/announcements": "Notices", "/reports": "Reports", "/audit": "Audit log", "/settings": "Settings", "/permissions": "Permissions", "/dgm": "DGM home", "/exam": "Exams" };
const NAV_PLAN: Record<string, string[]> = {
  super_admin: ["/", "/admin", "/permissions", "/classes", "/students", "/teachers", "/admissions", "/hr", "/attendance", "/timetable", "/tests", "/results", "/exam", "/fees", "/library", "/transport", "/whatsapp", "/announcements", "/reports", "/audit", "/settings"],
  sub_super_admin: ["/", "/dgm", "/admin", "/fees", "/reports", "/classes", "/students"],
  principal: ["/", "/classes", "/students", "/teachers", "/attendance", "/timetable", "/tests", "/results", "/fees", "/admissions", "/hr", "/library", "/transport", "/whatsapp", "/announcements", "/reports", "/permissions", "/audit", "/settings"],
  accountant: ["/", "/fees", "/students", "/reports", "/announcements"],
  reception: ["/", "/admissions", "/students", "/classes", "/fees", "/whatsapp", "/announcements"],
  hr: ["/", "/teachers", "/hr", "/attendance", "/announcements", "/students", "/reports"],
  exam_controller: ["/", "/tests", "/results", "/classes", "/students", "/timetable", "/reports"],
  hod: ["/", "/teachers", "/classes", "/students", "/tests", "/results", "/timetable", "/attendance"],
  class_incharge: ["/", "/classes", "/students", "/attendance", "/tests", "/timetable", "/announcements"],
  teacher: ["/", "/classes", "/attendance", "/timetable", "/tests", "/announcements", "/whatsapp"],
  library: ["/", "/library", "/students", "/reports", "/announcements"],
  transport: ["/", "/transport", "/students", "/announcements"],
  solo_teacher: ["/", "/students", "/classes", "/attendance", "/tests", "/fees", "/timetable", "/whatsapp"],
};
const BOTTOM_PLAN: Record<string, string[]> = {
  super_admin: ["/", "/fees", "/attendance", "/tests"],
  sub_super_admin: ["/", "/dgm", "/admin", "/fees"],
  principal: ["/", "/students", "/attendance", "/fees"],
  accountant: ["/", "/fees", "/students", "/reports"],
  reception: ["/", "/admissions", "/students", "/announcements"],
  hr: ["/", "/teachers", "/hr", "/attendance"],
  exam_controller: ["/", "/tests", "/results", "/classes"],
  hod: ["/", "/classes", "/students", "/tests"],
  class_incharge: ["/", "/classes", "/attendance", "/tests", "/students"],
  teacher: ["/", "/classes", "/attendance", "/tests"],
  library: ["/", "/library", "/students", "/reports"],
  transport: ["/", "/transport", "/students", "/announcements"],
  solo_teacher: ["/", "/students", "/attendance", "/fees", "/tests"],
};
export default function Shell({ children, title, sub }: { children: React.ReactNode; title: string; sub?: string }) {
  const p = usePathname(); const r = useRouter(); const { profile, org, scopeOrg, ownerId, effectiveOrgId, setEffectiveOrgId, viewRole, setViewRole, user, can, permsLoaded } = useApp();
  const [camp, setCamp] = useState<string>(() => { try { return sessionStorage.getItem("cd_campus") || "all"; } catch { return "all"; } });
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem("cd_collapsed") === "1"; } catch { return false; } });
  const [orgs, setOrgs] = useState<any[]>([]);
  const [palOpen, setPalOpen] = useState(false); const [palQ, setPalQ] = useState(""); const [palHits, setPalHits] = useState<any[]>([]); const [sel, setSel] = useState(0);
  const [recents, setRecents] = useState<any[]>(() => { try { return JSON.parse(localStorage.getItem("cd_recents") || "[]"); } catch { return []; } });
  const [bellOpen, setBellOpen] = useState(false); const [notes, setNotes] = useState<any[]>([]);
  const [moreOpen, setMoreOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false); const [tmpOrg, setTmpOrg] = useState(""); const [tmpRole, setTmpRole] = useState("");
  const [avOpen, setAvOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false); const [pw1, setPw1] = useState(""); const [pw2, setPw2] = useState(""); const [pwErr, setPwErr] = useState(""); const [pwBusy, setPwBusy] = useState(false); const [pwDone, setPwDone] = useState(false);
  const palInput = useRef<HTMLInputElement>(null); const coverRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = coverRef.current; if (!el) return; const set = () => document.documentElement.style.setProperty("--cover-h", el.offsetHeight + "px"); set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => { const parts = (p || "/").split("/").filter(Boolean); const seg = parts[0] || ""; const T: Record<string, string> = { "": "Dashboard", fees: "Fees", students: parts.length > 1 ? "Student profile" : "Students", classes: parts.length > 1 ? "Class profile" : "Classes", teachers: parts.length > 1 ? "Teacher profile" : "Teachers", attendance: "Attendance", timetable: "Timetable", tests: "Tests", results: "Results", admissions: "Admissions", hr: "HR & staff", library: "Library", transport: "Transport", whatsapp: "WhatsApp", announcements: "Notices", reports: "Reports", audit: "Audit log", settings: "Settings", permissions: "Permissions", admin: "Organisations", dgm: "DGM home", exam: "Exam control", login: "Sign in" }; document.title = `${T[seg] || "ClassDesk"} · ClassDesk`; }, [p]);
  const isSuper = profile?.role === "super_admin"; const role = viewRole || profile?.role || "";

  const effNavRole = (isSuper && viewRole) ? viewRole : (profile?.role || "");
  const navPlan = NAV_PLAN[effNavRole];
  const allLinks: [string, string][] = navPlan ? navPlan.map((h) => [h, h === "/admin" ? "Organisations" : (NAV_LABELS[h] || h)] as [string, string]) : [["/", "Dashboard"], ["/classes", "Classes"], ["/students", "Students"], ["/teachers", "Teachers"], ["/attendance", "Attendance"], ["/tests", "Tests"], ["/results", "Results"], ["/fees", "Fees"], ["/timetable", "Timetable"], ["/whatsapp", "WhatsApp"], ["/announcements", "Notices"], ["/reports", "Reports"], ["/hr", "HR"], ["/admissions", "Admissions"], ["/library", "Library"], ["/transport", "Transport"], ["/exam", "Exams"], ["/audit", "Audit log"], ["/settings", "Settings"]];
  const domLinksRaw = allLinks;
  const domLinks = permsLoaded ? domLinksRaw.filter(([h]) => { const m = ROUTE_MODULE[h]; return !m || can(m, "view"); }) : domLinksRaw;
  const grouped = useMemo(() => GROUPS.map(([g, hrefs]) => [g, domLinks.filter(([h]) => hrefs.includes(h))] as [string, [string, string][]]).filter(([, ls]) => ls.length), [domLinks.length, profile?.role]); // eslint-disable-line
  const initials = (profile?.full_name || "?").split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();

  useEffect(() => { if (isSuper) supabase.from("organizations").select("id,name").order("name").then(({ data }) => setOrgs(data || [])); }, [isSuper]);
  useEffect(() => { const oid = scopeOrg(); if (!oid && !ownerId()) { setNotes([]); return; } const filt = (q: any) => oid ? q.eq("organization_id", oid) : q.eq("owner_id", ownerId()); Promise.all([filt(supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(10)), filt(supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(4))]).then(([n, a]) => { const merged = [...(n.data || []), ...(a.data || []).map((x: any) => ({ ...x, _ann: true }))].sort((x: any, y: any) => String(y.created_at).localeCompare(String(x.created_at))).slice(0, 12); setNotes(merged); }); }, [profile?.id, effectiveOrgId]); // eslint-disable-line
  useEffect(() => { const h = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalOpen(true); } if (e.key === "Escape") { setPalOpen(false); setBellOpen(false); setMoreOpen(false); setAvOpen(false); } }; window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, []);
  useEffect(() => { if (palOpen) setTimeout(() => palInput.current?.focus(), 30); }, [palOpen]);
  useEffect(() => {
    if (!palOpen) return;
    const q = palQ.trim();
    const pages = domLinks.map(([h, l]) => ({ kind: "Page", label: l, sub: h, href: h, Icon: ICONS[h] || ChevronRight }));
    if (q.length < 2) { setPalHits([...recents.map((x: any) => ({ ...x, kind: "Recent" })), ...pages.slice(0, 8)]); setSel(0); return; }
    const oid = scopeOrg(); const allOrgs = isSuper && !oid; const filt = (qq: any) => allOrgs ? qq : oid ? qq.eq("organization_id", oid) : qq.eq("owner_id", ownerId());
    let cancelled = false;
    (async () => {
      const [st, pr, cl, tt, an, bk, fe, og] = await Promise.all([
        filt(supabase.from("students").select("id,full_name,campus,roll_no").ilike("full_name", `%${q}%`).limit(6)),
        supabase.from("profiles").select("id,full_name,role").ilike("full_name", `%${q}%`).limit(4),
        filt(supabase.from("classes").select("id,name,campus").ilike("name", `%${q}%`).limit(4)),
        filt(supabase.from("tests").select("id,title,test_type").ilike("title", `%${q}%`).limit(4)),
        filt(supabase.from("announcements").select("id,title").ilike("title", `%${q}%`).limit(3)),
        filt(supabase.from("library_books").select("id,title").ilike("title", `%${q}%`).limit(3)),
        filt(supabase.from("fee_transactions").select("id,receipt_no,amount,student_id").ilike("receipt_no", `%${q}%`).limit(3)),
        isSuper ? supabase.from("organizations").select("id,name").ilike("name", `%${q}%`).limit(3) : Promise.resolve({ data: [] }),
      ]);
      if (cancelled) return;
      const stuName = new Map((st.data || []).map((s: any) => [s.id, s.full_name]));
      const hits: any[] = [
        ...(st.data || []).map((s: any) => ({ kind: "Student", label: s.full_name, sub: `${s.campus ? s.campus + " campus" : "student"}${s.roll_no ? " · Roll " + s.roll_no : ""}`, href: `/students/${s.id}`, Icon: UserRound })),
        ...(pr.data || []).filter((x: any) => x.role === "teacher").map((t: any) => ({ kind: "Teacher", label: t.full_name, sub: "teacher · profile", href: `/teachers/${t.id}`, Icon: GraduationCap })),
        ...(cl.data || []).map((c: any) => ({ kind: "Class", label: c.name, sub: c.campus || "class profile", href: `/classes/${c.id}`, Icon: School })),
        ...(tt.data || []).map((t: any) => ({ kind: "Test", label: t.title, sub: `${t.test_type} · marks & reschedule`, href: `/tests`, Icon: ClipboardList })),
        ...(an.data || []).map((a: any) => ({ kind: "Notice", label: a.title, sub: "notice board", href: `/announcements`, Icon: Megaphone })),
        ...(bk.data || []).map((b: any) => ({ kind: "Book", label: b.title, sub: "library catalogue", href: `/library`, Icon: BookOpen })),
        ...(fe.data || []).map((f: any) => ({ kind: "Receipt", label: `Receipt ${f.receipt_no}`, sub: `${stuName.get(f.student_id) || "fee"} · ${fmtRs(Number(f.amount || 0))}`, href: `/fees`, Icon: Wallet })),
        ...(og.data || []).map((o: any) => ({ kind: "Organisation", label: o.name, sub: "super admin · switch view", href: `/admin`, Icon: ShieldCheck, orgId: o.id })),
        ...pages.filter((x) => x.label.toLowerCase().includes(q.toLowerCase())),
      ];
      setPalHits(hits.slice(0, 14)); setSel(0);
    })();
    return () => { cancelled = true; };
  }, [palQ, palOpen]); // eslint-disable-line
  const goPal = (h: any) => { if (h.orgId) setEffectiveOrgId(h.orgId); if (h.kind !== "Recent" && h.kind !== "Page") { const next = [{ label: h.label, sub: h.sub, href: h.href, Icon: h.Icon }, ...recents.filter((x: any) => x.href !== h.href)].slice(0, 6); setRecents(next); try { localStorage.setItem("cd_recents", JSON.stringify(next.map((x: any) => ({ label: x.label, sub: x.sub, href: x.href })))); } catch {} } setPalOpen(false); setPalQ(""); r.push(h.href); };
  const setCampus = (v: string) => { setCamp(v); try { v === "all" ? sessionStorage.removeItem("cd_campus") : sessionStorage.setItem("cd_campus", v); } catch {} window.location.reload(); };
  const viewing = isSuper && (effectiveOrgId || viewRole);
  const viewOrgName = orgs.find((o) => o.id === effectiveOrgId)?.name || org?.name || "";
  const exitPreview = () => { setEffectiveOrgId(null); setViewRole(null); setCamp("all"); try { sessionStorage.removeItem("cd_campus"); } catch {} };
  const isDemoCtx = !!(org?.is_demo || (profile?.is_test && !org) || (isSuper && !effectiveOrgId && orgs.some((o: any) => o.is_demo)));
  const myProfileHref = (profile?.role === "teacher" || profile?.role === "class_incharge") && profile?.id ? `/teachers/${profile.id}` : "/settings";

  const routeMod = moduleForPath(p);
  const blocked = !!(profile && permsLoaded && routeMod && !can(routeMod, "view"));
  if (!user) return <>{children}</>;
  return <ToastProvider><div className={`shell${collapsed ? " collapsed" : ""}`}>
    <aside className="sidebar noprint">
      <div className="brand">
        <div className="brand-name">ClassDesk</div><div className="brand-sub">Enterprise register</div>
        <div className="org-name">{org?.name || "My desk"}{isDemoCtx ? <span className="badge gold demo-pill" title="Demo data — sample records for preview, not real students or money. Everything else in ClassDesk is the real product.">Demo data</span> : null}</div>
      </div>
      <nav>
        {grouped.map(([g, ls]) => <div key={g}><div className="nav-group">{g}</div>{ls.map(([h, l]) => { const Ic = ICONS[h] || ChevronRight; return <Link key={h} href={h} className={p === h || (h !== "/" && p?.startsWith(h)) ? "on" : ""} title={l}><Ic size={19} /><span className="nav-label">{l}</span></Link>; })}</div>)}
      </nav>
      <div style={{ marginTop: "auto", paddingTop: 14 }}>
        <div className="row side-foot-text" style={{ gap: 9 }}><span className="avatar" style={{ width: 36, height: 36, fontSize: 13 }}>{initials}</span><span><span style={{ display: "block", color: "#fff", fontWeight: 700, fontSize: 13.5, lineHeight: 1.2 }}>{profile?.full_name}</span><span className="small" style={{ color: "#8fb8aa" }}>{ROLES[role]?.label || role}</span></span></div>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="iconbtn" style={{ width: 38, height: 38 }} title={collapsed ? "Expand menu" : "Collapse menu"} onClick={() => { const v = !collapsed; setCollapsed(v); try { localStorage.setItem("cd_collapsed", v ? "1" : "0"); } catch {} }}><PanelLeft size={18} /></button>
          <button className="btn small ghost" onClick={async () => { await supabase.auth.signOut(); r.push("/login"); }}><LogOut size={15} /><span className="nav-label">Log out</span></button>
        </div>
      </div>
    </aside>
    <div style={{ minWidth: 0 }}>
      <div className="cover noprint" ref={coverRef}>
        <div className="row top-row" style={{ gap: 14, flexWrap: "nowrap" }}>
          <div className="top-title" style={{ flex: 1, minWidth: 0 }}><h1 style={{ color: "#fff", margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</h1>{sub ? <div className="small" style={{ color: "#a9cbc0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sub}</div> : null}</div>
          <button className="btn ghost noprint top-search" onClick={() => setPalOpen(true)} style={{ maxWidth: 300, flex: "0 1 300px", minWidth: 0, justifyContent: "flex-start", color: "var(--muted)" }}><Search size={16} /> <span className="search-label" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Search anything…</span><span className="badge kbd-hint" style={{ marginLeft: "auto" }}>Ctrl K</span></button>
          <div style={{ position: "relative" }}>
            <button className="iconbtn" aria-label="Notifications" onClick={() => setBellOpen(!bellOpen)}><Bell size={19} />{notes.length ? <span className="n-badge">{notes.length > 9 ? "9+" : notes.length}</span> : null}</button>
            {bellOpen ? <div className="panel noprint">
              <div className="between" style={{ padding: "12px 14px", borderBottom: "1px solid var(--line)" }}><b>Notifications</b><button className="btn small ghost" onClick={() => setBellOpen(false)}><X size={14} /> Close</button></div>
              {notes.length ? notes.map((n: any) => <Link key={n.id + (n._ann ? "a" : "n")} href="/announcements" className="panel-item" onClick={() => setBellOpen(false)} style={{ color: "var(--ink)" }}><span className="i-icon teal" style={{ width: 34, height: 34 }}><Megaphone size={16} /></span><span><b className="small">{n.title}</b><span className="small muted" style={{ display: "block" }}>{String(n.body || "").slice(0, 120)}</span><span className="small muted">{n.created_at ? new Date(n.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}</span></span></Link>) : <p className="muted small" style={{ padding: 14 }}>No new notifications.</p>}
              <Link href="/announcements" className="small" onClick={() => setBellOpen(false)} style={{ display: "block", padding: "10px 14px", fontWeight: 700 }}>Open notice board →</Link>
            </div> : null}
          </div>
          <div style={{ position: "relative" }}>
            <button className="avatar gold top-avatar" aria-label="Profile menu" title={`${profile?.full_name} · ${ROLES[role]?.label || role}`} style={{ width: 42, height: 42, border: 0, cursor: "pointer", fontSize: 15 }} onClick={() => setAvOpen(!avOpen)}>{initials}</button>
            {avOpen ? <>
              <div onClick={() => setAvOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 59 }} />
              <div className="panel noprint" style={{ zIndex: 61, minWidth: 250 }}>
                <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--line)" }}>
                  <b style={{ display: "block", fontSize: 15 }}>{profile?.full_name}</b>
                  <span className="small muted" style={{ display: "block", marginTop: 2 }}>{profile?.email || ""}</span>
                  <span className="badge gold" style={{ marginTop: 7 }}>{ROLES[role]?.label || role}</span>
                </div>
                <Link href={myProfileHref as string} className="panel-item" onClick={() => setAvOpen(false)}><UserRound size={16} /> My profile</Link>
                <Link href="/settings" className="panel-item" onClick={() => setAvOpen(false)}><Settings size={16} /> Settings</Link>
                <button className="panel-item" onClick={() => { setAvOpen(false); setPwOpen(true); setPwErr(""); setPwDone(false); setPw1(""); setPw2(""); }}><KeyRound size={16} /> Change password</button>
                <button className="panel-item" onClick={async () => { await supabase.auth.signOut(); r.push("/login"); }}><LogOut size={16} /> Log out</button>
              </div>
            </> : null}
          </div>
        </div>
        {["principal", "hr", "accountant", "exam_controller", "reception", "hod", "class_incharge", "library", "transport", "super_admin"].includes(profile?.role || "") && org?.id ? <div className="row" style={{ marginTop: 10 }}>
          <span className="small" style={{ color: "#a9cbc0", fontWeight: 700 }}>Campus view:</span>
          {[["all", "All — one college"], ["boys", "Boys"], ["girls", "Girls"]].map(([v, l]) => <button key={v} className={`pill${camp === v ? " on" : ""}`} onClick={() => setCampus(v)}>{l}</button>)}
          <span className="small" style={{ color: "#8fb8aa" }}>{org?.boys_timing ? `Boys ${org.boys_timing}` : ""}{org?.girls_timing ? ` · Girls ${org.girls_timing}` : ""}</span>
        </div> : null}
      </div>
      {isSuper ? <div className="viewbar noprint">
        <ShieldCheck size={15} />
        <span>Viewing: <b>{effectiveOrgId ? (viewOrgName || "Organisation") : "My desk"}</b> as <b>{viewRole ? (ROLES[viewRole]?.label || viewRole) : "Super Admin"}</b></span>
        <span style={{ flex: 1 }} />
        <button className="btn small ghost" onClick={() => { setTmpOrg(effectiveOrgId || ""); setTmpRole(viewRole || ""); setViewOpen(true); }}>Change</button>
        {viewing ? <button className="btn small gold" onClick={exitPreview}><RotateCcw size={13} /> Exit preview</button> : null}
      </div> : null}
      <main className="main" key={(effectiveOrgId || "own") + "|" + (viewRole || "real")}>{blocked ? <div className="card lift" style={{ textAlign: "center", padding: "38px 20px", maxWidth: 520, margin: "30px auto" }}>
          <span className="i-icon red" style={{ margin: "0 auto 12px" }}><Lock size={24} /></span>
          <h2 style={{ margin: "0 0 8px" }}>No permission for {MODULE_MAP[routeMod!]?.label || routeMod}</h2>
          <p className="muted small" style={{ margin: "0 0 16px" }}>Your role ({ROLES[profile?.role || ""]?.label || profile?.role}) has no <b>{routeMod}/view</b> permission in this organisation. Access is fully variable — ask your Super Admin (or Principal, within his grantable set) from the Permissions matrix. The database also returns no rows for this module.</p>
          <Link className="btn gold" href="/">Back to dashboard</Link>
        </div> : children}</main>
      <nav className="bottomnav noprint">
        {(BOTTOM_PLAN[effNavRole] || ["/", "/students", "/attendance", "/fees"]).map((h) => [h, h === "/" ? "Home" : (NAV_LABELS[h] || h), ICONS[h] || ChevronRight] as any[]).filter(([h]: any) => { const mm = ROUTE_MODULE[h]; return !permsLoaded || !mm || can(mm, "view"); }).map(([h, l, Ic]: any) => <Link key={h} href={h} className={p === h || (h !== "/" && p?.startsWith(h)) ? "on" : ""}><Ic size={21} />{l}</Link>)}
        <button onClick={() => setMoreOpen(true)} style={{ flex: 1, background: "none", border: "none", color: "#cfe3da", fontSize: 11.5, fontWeight: 600, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, minHeight: 60, justifyContent: "center", cursor: "pointer" }}><MoreHorizontal size={21} />More</button>
      </nav>
      {moreOpen ? <><div className="more-backdrop noprint" onClick={() => setMoreOpen(false)} />
        <div className="more-sheet noprint" role="dialog" aria-label="All sections">
          <div className="more-head"><b>All sections</b><span className="small muted">{ROLES[effNavRole]?.label || effNavRole}</span><span style={{ flex: 1 }} /><button className="btn small ghost" onClick={() => setMoreOpen(false)}><X size={15} /> Close</button></div>
          <div className="more-grid">{domLinks.map(([h, l]) => { const Ic = ICONS[h] || ChevronRight; return <Link key={h} href={h} onClick={() => setMoreOpen(false)} className="more-item"><Ic size={19} color="var(--teal-700)" />{l}</Link>; })}</div>
          <div className="more-foot"><button className="btn ghost" style={{ width: "100%" }} onClick={async () => { await supabase.auth.signOut(); r.push("/login"); }}><LogOut size={16} /> Log out ({profile?.full_name})</button></div>
        </div></> : null}
      {palOpen ? <div className="palette noprint" onClick={() => setPalOpen(false)}>
        <div className="palette-box" onClick={(e) => e.stopPropagation()}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderBottom: "1px solid var(--line)" }}>
            <Search size={19} color="var(--teal-700)" />
            <input ref={palInput} value={palQ} onChange={(e) => setPalQ(e.target.value)} placeholder="Type a student, teacher, class or page…" style={{ flex: 1, border: "none", outline: "none", fontSize: 16, background: "none" }}
              onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(palHits.length - 1, s + 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); } if (e.key === "Enter" && palHits[sel]) goPal(palHits[sel]); }} />
            <span className="badge">ESC</span>
          </div>
          <div style={{ maxHeight: "52vh", overflowY: "auto", padding: "8px 0" }}>
            {palHits.length ? palHits.map((h: any, i: number) => { const Ic = h.Icon || ChevronRight; const head = i === 0 || palHits[i - 1].kind !== h.kind; return <span key={i} style={{ display: "contents" }}>{head ? <div className="palette-group">{h.kind}s{h.kind === "Recent" ? "" : ""}</div> : null}<button className={`palette-item${i === sel ? " sel" : ""}`} onMouseEnter={() => setSel(i)} onClick={() => goPal(h)}><Ic size={18} color="var(--teal-700)" /><span style={{ flex: 1, minWidth: 0 }}><b>{h.label}</b> <span className="muted small">· {h.sub}</span></span><span className="badge gold">{h.kind}</span></button></span>; }) : <p className="muted small" style={{ padding: "14px 18px" }}>Nothing found. Try another spelling.</p>}
          </div>
          <div className="small muted" style={{ padding: "10px 16px", borderTop: "1px solid var(--line)" }}>↑↓ keys to move · Enter to open · Every result opens the full record page.</div>
        </div>
      </div> : null}
    <Modal open={pwOpen} onClose={() => setPwOpen(false)} title="Change password" sub="Use at least 8 characters. You stay signed in on this device." icon={KeyRound} locked={pwBusy}
        footer={pwDone ? <><span style={{ flex: 1 }} /><button className="btn gold" onClick={() => setPwOpen(false)}>Done</button></> : <><button className="btn ghost" onClick={() => setPwOpen(false)} disabled={pwBusy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" disabled={pwBusy} onClick={async () => { setPwErr(""); if (pw1.length < 8) { setPwErr("Password must be at least 8 characters."); return; } if (pw1 !== pw2) { setPwErr("Both passwords must match."); return; } setPwBusy(true); const { error } = await supabase.auth.updateUser({ password: pw1 }); setPwBusy(false); if (error) { setPwErr(error.message); return; } setPw1(""); setPw2(""); setPwDone(true); }}><KeyRound size={16} />{pwBusy ? "Saving…" : "Save new password"}</button></>}>
        {pwDone ? <p className="small"><b>Password changed.</b> Use the new password next time you log in — with your email <b>or</b> mobile number.</p> : <>
          {pwErr ? <div className="msgbar err" style={{ marginBottom: 10 }}><span>{pwErr}</span></div> : null}
          <Field label="New password"><input className="inp" type="password" autoComplete="new-password" value={pw1} onChange={(e) => setPw1(e.target.value)} placeholder="At least 8 characters" /></Field>
          <Field label="Repeat new password"><input className="inp" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Type it again" /></Field>
        </>}
      </Modal>
    <Modal open={viewOpen} onClose={() => setViewOpen(false)} title="Change preview" sub="Private to Super Admin only — invisible to the organisation and never written to the audit log." icon={Eye}
        footer={<><button className="btn ghost" onClick={() => setViewOpen(false)}>Cancel</button><button className="btn gold" onClick={() => { setEffectiveOrgId(tmpOrg || null); setViewRole(tmpRole || null); setViewOpen(false); }}><Eye size={15} /> Apply view</button></>}>
        <Field label="Organisation" icon={ShieldCheck}>
          <select className="inp" value={tmpOrg} onChange={(e) => setTmpOrg(e.target.value)}>
            <option value="">My own view — platform (all organisations)</option>
            {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </Field>
        <Field label="Look as role" icon={UserRound}>
          <select className="inp" value={tmpRole} onChange={(e) => setTmpRole(e.target.value)}>
            <option value="">Real role — Super Admin (Abdullah)</option>
            {Object.entries(ROLES).map(([k, v]: any) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </Field>
        <p className="small muted">Pick an organisation and/or a role to preview its exact desk. <b>Exit preview</b> in the top bar returns to your own clean Super Admin view.</p>
      </Modal>
    </div></div></ToastProvider>;
}
