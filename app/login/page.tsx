"use client";
import { useState } from "react"; import { useRouter } from "next/navigation"; import { supabase, hasSupabase } from "@/lib/supabase"; import { ROLES } from "@/lib/roles";
export default function Login(){
 const [email,setEmail]=useState(""); const [pw,setPw]=useState(""); const [name,setName]=useState(""); const [orgName,setOrgName]=useState(""); const [mode,setMode]=useState<"login"|"solo">("login"); const [err,setErr]=useState(""); const [busy,setBusy]=useState(false); const r=useRouter();
 async function login(e:any){ e.preventDefault(); setBusy(true); setErr(""); const {data,error}=await supabase.auth.signInWithPassword({email,password:pw}); if(error){setErr(error.message);setBusy(false);return;} r.push(data.user.email?.includes("dgm")?"/dgm":"/"); }
 async function solo(e:any){ e.preventDefault(); setBusy(true); setErr(""); const {data,error}=await supabase.auth.signUp({email,password:pw}); if(error){setErr(error.message);setBusy(false);return;}
   let uid=data.user?.id; if(!uid){ const {data:s}=await supabase.auth.signInWithPassword({email,password:pw}); uid=s.user?.id; }
   if(uid){ await supabase.from("profiles").upsert({id:uid,email,full_name:name||"Solo Teacher",role:"solo_teacher",level:40,organization_id:null}); r.push("/"); } setBusy(false); }
 return <div style={{maxWidth:520,margin:"0 auto",padding:20}}>
  <div className="cover" style={{borderRadius:12,marginTop:24}}><h1 style={{color:"#fff"}}>ClassDesk Enterprise</h1><p style={{color:"#cfe3dc",margin:0}}>School register, timetable, fees and result cards — in simple English.</p></div>
  {!hasSupabase?<div className="card" style={{marginTop:16}}><b>Setup needed:</b> Supabase keys are missing. Copy <code>.env.example</code> to <code>.env.local</code> and set the Classdesk Enterprise keys, then restart.</div>:null}
  <form className="card" style={{marginTop:16}} onSubmit={mode==="login"?login:solo}>
   <div className="row"><button type="button" className={mode==="login"?"btn small":"btn small ghost"} onClick={()=>setMode("login")}>Log in</button><button type="button" className={mode==="solo"?"btn small":"btn small ghost"} onClick={()=>setMode("solo")}>New solo teacher</button></div>
   {mode==="solo"?<><label>Your name</label><input className="inp" value={name} onChange={e=>setName(e.target.value)} required placeholder="e.g. Ahmed Raza"/><label>Where do you teach? (optional place)</label><input className="inp" value={orgName} onChange={e=>setOrgName(e.target.value)} placeholder="Home tuition, Lahore"/></>:null}
   <label>Email</label><input className="inp" type="email" value={email} onChange={e=>setEmail(e.target.value)} required/>
   <label>Password</label><input className="inp" type="password" value={pw} onChange={e=>setPw(e.target.value)} required/>
   {err?<p style={{color:"var(--bad)"}}>{err}</p>:null}
   <button className="btn" style={{marginTop:16,width:"100%"}} disabled={busy}>{busy?"Please wait…":mode==="login"?"Log in":"Create my account"}</button>
   <p className="muted small" style={{marginTop:12}}>TEST accounts (for Abdullah demo): abdullah@classdesk.test · dgm@classdesk.test · principal@classdesk.test · teacher@classdesk.test — password <b>Test@1234</b>. Parent? Use the special link / QR card from your school — no login needed.</p>
  </form></div>;
}
