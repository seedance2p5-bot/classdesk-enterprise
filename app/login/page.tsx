"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, hasSupabase } from "@/lib/supabase";
import { Eye, EyeOff, GraduationCap, Users, Wallet, CalendarCheck2, BookOpenCheck, ShieldCheck, Sparkles, ArrowRight, UserRound } from "lucide-react";

const TEST_GROUPS: { title: string; items: { label: string; email: string; portal: string }[] }[] = [
  { title: "Owners", items: [
    { label: "Abdullah — Super Admin", email: "abdullah@classdesk.test", portal: "all orgs" },
    { label: "DGM — view only", email: "dgm@classdesk.test", portal: "clients & share" },
  ]},
  { title: "City College (Boys + Girls)", items: [
    { label: "Principal", email: "principal.college@classdesk.test", portal: "Today Board" },
    { label: "Accounts", email: "accountant.college@classdesk.test", portal: "fees only" },
    { label: "HR", email: "hr.college@classdesk.test", portal: "staff & payroll" },
    { label: "Admissions", email: "reception.college@classdesk.test", portal: "enquiries" },
    { label: "Teacher — Maths", email: "t.maths@classdesk.test", portal: "own classes" },
    { label: "Teacher — English", email: "t.english@classdesk.test", portal: "own classes" },
  ]},
  { title: "City School & Solo", items: [
    { label: "Principal (school)", email: "principal@classdesk.test", portal: "whole school" },
    { label: "Teacher (school)", email: "teacher@classdesk.test", portal: "own classes" },
    { label: "Solo teacher", email: "solo@classdesk.test", portal: "own students" },
  ]},
];
const PW = "Test@1234";
function simpleError(m: string) {
  if (/invalid login credentials/i.test(m)) return "Email or password is wrong. Please check the spelling — or tap a test account below (it fills everything for you).";
  if (/email not confirmed/i.test(m)) return "This account is not confirmed yet. Ask Abdullah to confirm it, then try again.";
  if (/too many requests|rate limit/i.test(m)) return "Too many tries in a short time. Wait one minute, then try again.";
  if (/fetch|network/i.test(m)) return "Cannot reach the server. Check your internet, then try again.";
  return m;
}
export default function Login() {
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [name, setName] = useState(""); const [orgName, setOrgName] = useState("");
  const [mode, setMode] = useState<"login" | "solo">("login"); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [showPw, setShowPw] = useState(false); const [picked, setPicked] = useState("");
  const r = useRouter();
  async function login(e: any) { e.preventDefault(); setBusy(true); setErr(""); let em = email.trim().toLowerCase();
    if (!em.includes("@")) { const digits = em.replace(/\D/g, ""); const norm = digits.startsWith("0") ? "92" + digits.slice(1) : digits; for (const cand of [norm, digits]) { if (!cand) continue; const { data: pf } = await supabase.from("profiles").select("email").eq("mobile", cand).maybeSingle(); if (pf?.email) { em = pf.email; break; } } }
    const { data, error } = await supabase.auth.signInWithPassword({ email: em, password: pw }); if (error) { setErr(simpleError(error.message)); setBusy(false); return; } const { data: prof } = await supabase.from("profiles").select("role").eq("id", data.user!.id).single(); r.push(prof?.role === "sub_super_admin" || em === "dgm@classdesk.test" ? "/dgm" : "/"); }
  async function solo(e: any) { e.preventDefault(); setBusy(true); setErr(""); const em = email.trim().toLowerCase(); const { data, error } = await supabase.auth.signUp({ email: em, password: pw }); if (error) { setErr(simpleError(error.message)); setBusy(false); return; }
    let uid = data.user?.id; if (!uid) { const { data: s } = await supabase.auth.signInWithPassword({ email: em, password: pw }); uid = s.user?.id; }
    if (uid) { await supabase.from("profiles").upsert({ id: uid, email: em, full_name: name || "Solo Teacher", role: "solo_teacher", level: 40, organization_id: null }); r.push("/"); } setBusy(false); }
  const pick = (em: string) => { setMode("login"); setEmail(em); setPw(PW); setPicked(em); setErr(""); };
  return <div style={{ minHeight: "100vh", display: "grid", gridTemplateColumns: "minmax(0,1.05fr) minmax(0,1fr)" }} className="login-grid">
    <style>{`@media(max-width:900px){.login-grid{grid-template-columns:1fr!important}.login-brand{padding:24px 20px!important}.brand-stats{flex-wrap:wrap}}`}</style>
    <aside className="login-brand" style={{ background: "linear-gradient(160deg,#04211d 0%,#06302b 55%,#08463f 100%)", color: "#fff", padding: "44px 40px", display: "flex", flexDirection: "column", justifyContent: "space-between", borderRight: "4px solid var(--gold)" }}>
      <div>
        <div className="row" style={{ gap: 10 }}><span style={{ width: 44, height: 44, borderRadius: 12, background: "var(--gold)", color: "#2a1f00", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><GraduationCap size={26} /></span><div><div className="serif" style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.1 }}>ClassDesk</div><div style={{ color: "#8fb8aa", fontSize: 13, letterSpacing: 1.5 }}>ENTERPRISE</div></div></div>
        <h1 style={{ fontSize: 34, lineHeight: 1.2, marginTop: 36, color: "#fff" }}>The register, timetable, fees and result cards — one calm desk for your whole institution.</h1>
        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 26, color: "#cfe3da", fontSize: 15.5 }}>
          <span className="row"><CalendarCheck2 size={19} color="#c9a227" /> Daily attendance in one tap — holidays never spoil the percentage</span>
          <span className="row"><BookOpenCheck size={19} color="#c9a227" /> Tests, marks and beautiful printable result cards</span>
          <span className="row"><Wallet size={19} color="#c9a227" /> Fees by month, part-payment or installments — with receipts</span>
          <span className="row"><Users size={19} color="#c9a227" /> Every role sees only its own work — principal sees all</span>
          <span className="row"><ShieldCheck size={19} color="#c9a227" /> Separate login and permission for every person</span>
        </div>
      </div>
      <div>
        <svg viewBox="0 0 520 90" width="100%" height="86" aria-hidden="true" style={{ marginTop: 30 }}>
          <polyline points="0,72 60,66 120,70 180,52 240,58 300,38 360,44 420,26 480,30 520,16" fill="none" stroke="#c9a227" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          <polygon points="0,90 0,72 60,66 120,70 180,52 240,58 300,38 360,44 420,26 480,30 520,16 520,90" fill="#c9a227" opacity="0.16" />
          <text x="6" y="16" fill="#8fb8aa" fontSize="12">Attendance this term — rising ↗</text>
        </svg>
        <div className="row brand-stats" style={{ gap: 26, marginTop: 10 }}>
          {[["24", "classes · Boys + Girls"], ["528", "students in City College"], ["33", "teacher accounts"], ["56", "demo logins ready"]].map(([n, l]) => <div key={l}><div className="serif num" style={{ fontSize: 26, fontWeight: 800 }}>{n}</div><div className="small" style={{ color: "#8fb8aa" }}>{l}</div></div>)}
        </div>
        <div className="small" style={{ color: "#7fa396", marginTop: 10 }}>Preview the desk with demo data. Your real school gets its own private space.</div>
      </div>
    </aside>
    <main style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "28px 18px", background: "var(--paper)" }}>
      <div style={{ width: "100%", maxWidth: 460 }}>
        {!hasSupabase ? <div className="card" style={{ marginBottom: 16 }}><b>Setup needed:</b> Supabase keys are missing. Copy <code>.env.example</code> to <code>.env.local</code> and set the Classdesk Enterprise keys, then restart.</div> : null}
        <form className="card" onSubmit={mode === "login" ? login : solo} style={{ padding: 26, boxShadow: "var(--shadow-lg)" }} autoComplete="on">
          <div className="serif" style={{ fontSize: 22, fontWeight: 800 }}>{mode === "login" ? "Welcome back" : "Create your solo account"}</div>
          <p className="muted small" style={{ marginTop: 4 }}>{mode === "login" ? "Enter your email and password. Your desk opens exactly for your role." : "For home-tuition and academy teachers — your own private class register."}</p>
          <div className="row" style={{ marginTop: 14 }}>
            <button type="button" className={mode === "login" ? "pill on" : "pill"} onClick={() => setMode("login")}>Log in</button>
            <button type="button" className={mode === "solo" ? "pill on" : "pill"} onClick={() => setMode("solo")}><UserRound size={16} /> New solo teacher</button>
          </div>
          {mode === "solo" ? <><label>Your name</label><input className="inp" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Ahmed Raza" /><label>Where do you teach? (optional)</label><input className="inp" value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Home tuition, Lahore" /></> : null}
          {mode === "login" ? <><label>Email or mobile number</label><input className="inp" type="text" name="username" autoComplete="username" value={email} onChange={(e) => { setEmail(e.target.value); setPicked(""); }} required placeholder="you@school.edu  ·  or  0300 1234567" /></> : <><label>Email</label><input className="inp" type="email" name="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setPicked(""); }} required placeholder="you@school.edu" /></>}
          <label>Password</label>
          <div style={{ position: "relative" }}>
            <input className="inp" type={showPw ? "text" : "password"} name="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={pw} onChange={(e) => setPw(e.target.value)} required style={{ paddingRight: 48 }} />
            <button type="button" aria-label={showPw ? "Hide password" : "Show password"} onClick={() => setShowPw(!showPw)} style={{ position: "absolute", right: 6, top: 6, width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", cursor: "pointer", color: "var(--teal-700)", borderRadius: 8 }}>{showPw ? <EyeOff size={20} /> : <Eye size={20} />}</button>
          </div>
          {err ? <div role="alert" style={{ background: "var(--bad-bg)", border: "1px solid #f0b9b4", color: "var(--bad)", borderRadius: 10, padding: "10px 12px", marginTop: 14, fontSize: 13.5 }}>{err}</div> : null}
          <button className="btn" style={{ marginTop: 18, width: "100%", minHeight: 50, fontSize: 16 }} disabled={busy}>{busy ? "Please wait…" : mode === "login" ? <>Log in <ArrowRight size={18} /></> : "Create my account"}</button>
          <p className="muted small" style={{ marginTop: 14 }}>Parent? Open the special link or QR card from your school — no login needed.</p>
        </form>
        <div className="card" style={{ marginTop: 16, padding: 18 }}>
          <div className="row"><Sparkles size={17} color="var(--gold-dark)" /><b>One-tap test accounts</b><span className="badge gold">password {PW}</span></div>
          <p className="small muted" style={{ marginTop: 4 }}>Tap any account — email and password fill themselves. Then press Log in. No copy-paste mistakes.</p>
          {TEST_GROUPS.map((g) => <div key={g.title} style={{ marginTop: 12 }}>
            <div className="small" style={{ fontWeight: 800, color: "var(--muted)", letterSpacing: ".4px", textTransform: "uppercase" }}>{g.title}</div>
            <div className="row" style={{ marginTop: 6 }}>{g.items.map((it) => <button type="button" key={it.email} className={picked === it.email ? "pill gold-on on" : "pill"} onClick={() => pick(it.email)} title={`${it.email} · ${it.portal}`}>{it.label}</button>)}</div>
          </div>)}
          <p className="small muted" style={{ marginTop: 12 }}>All 56 demo logins (every teacher, college departments, school staff) are listed in HANDOVER.md. Password for every demo account: <b>{PW}</b></p>
        </div>
      </div>
    </main>
  </div>;
}
