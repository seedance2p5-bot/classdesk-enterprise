"use client";
import { useEffect, useMemo, useState } from "react"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp } from "@/lib/store"; import { supabase } from "@/lib/supabase"; import { ScrollText, Users, Clock3, CircleAlert, ShieldCheck } from "lucide-react";
export default function Audit(){
 const {profile,scopeOrg}=useApp(); const [rows,setRows]=useState<any[]>([]); const [msg,setMsg]=useState(""); const [loading,setLoading]=useState(true);
 useEffect(()=>{ if(profile){ (async()=>{ const oid=scopeOrg(); let q=supabase.from("audit_log").select("*").order("created_at",{ascending:false}).limit(200); if(oid) q=q.eq("organization_id",oid); const {data,error}=await q; if(error) setMsg("Audit not available for your role/permission: "+error.message); setRows(data||[]); setLoading(false); })(); } },[profile]);
 const actors=useMemo(()=>new Set(rows.map((r:any)=>r.actor_name).filter(Boolean)).size,[rows]);
 return <Gate><Shell title="Activity / audit log" sub="You see only people below you (if permission assigned). Never people above you. Super Admin private viewing is never listed here for anyone.">
  <div className="hero" style={{marginBottom:18}}><div className="hero-stats">
   <div className="hs"><div className="hs-label"><ScrollText size={14}/> Entries shown</div><div className="hs-num">{rows.length}</div><div className="hs-sub">latest 200</div></div>
   <div className="hs"><div className="hs-label"><Users size={14}/> People</div><div className="hs-num">{actors}</div><div className="hs-sub">who acted below you</div></div>
   <div className="hs"><div className="hs-label"><Clock3 size={14}/> Last activity</div><div className="hs-num" style={{fontSize:19,paddingTop:8}}>{rows[0]?String(rows[0].created_at).slice(0,16).replace("T"," · "):"—"}</div><div className="hs-sub">most recent entry</div></div>
  </div></div>
  {msg?<div className="msgbar err"><CircleAlert size={18}/><span>{msg} — ask Super Admin / Principal to assign the “audit_below” permission to your profile.</span></div>:null}
  <div className="sec-head"><span className="sec-ico"><ScrollText size={19}/></span><h2>Activity</h2><span className="sp"/><span className="badge"><ShieldCheck size={13}/> below-you only</span></div>
  {loading?<div className="card"><div className="skel skel-line" style={{width:"55%"}}/><div className="skel skel-line" style={{width:"80%"}}/><div className="skel skel-line" style={{width:"65%"}}/><div className="skel skel-line" style={{width:"72%"}}/></div>:
  !rows.length&&!msg?<div className="empty"><span className="e-ico"><ScrollText size={26}/></span><b>No entries below you yet</b>Actions by people under your level will appear here.<br/>Super Admin private viewing is never listed.</div>:
  <div className="card" style={{overflowX:"auto",padding:6}}><table className="responsive"><thead><tr><th>When</th><th>Who</th><th>Role (level)</th><th>Action</th><th>Detail</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td data-label="When" className="small num">{String(r.created_at).slice(0,16).replace("T"," ")}</td><td data-label="Who"><b>{r.actor_name}</b></td><td data-label="Role (level)">{r.actor_role} ({r.actor_level})</td><td data-label="Action"><span className="badge">{r.action}</span> {r.entity}</td><td data-label="Detail" className="small">{r.detail}</td></tr>)}</tbody></table></div>}
 </Shell></Gate>;
}
