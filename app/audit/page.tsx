"use client";
import { useEffect, useState } from "react"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp } from "@/lib/store"; import { supabase } from "@/lib/supabase";
export default function Audit(){
 const {profile,scopeOrg}=useApp(); const [rows,setRows]=useState<any[]>([]); const [msg,setMsg]=useState("");
 useEffect(()=>{ if(profile){ (async()=>{ const oid=scopeOrg(); let q=supabase.from("audit_log").select("*").order("created_at",{ascending:false}).limit(200); if(oid) q=q.eq("organization_id",oid); const {data,error}=await q; if(error) setMsg("Audit not available for your role/permission: "+error.message); setRows(data||[]); })(); } },[profile]);
 return <Gate><Shell title="Activity / audit log" sub="You see only people below you (if permission assigned). Never people above you. Super Admin private viewing is never listed here for anyone.">
  {msg?<div className="card">{msg}<p className="small muted">Ask Super Admin / Principal to assign “audit_below” permission to your profile.</p></div>:null}
  <div className="card" style={{overflowX:"auto"}}><table><thead><tr><th>When</th><th>Who</th><th>Role (level)</th><th>Action</th><th>Detail</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td className="small">{String(r.created_at).slice(0,16).replace("T"," ")}</td><td>{r.actor_name}</td><td>{r.actor_role} ({r.actor_level})</td><td>{r.action} {r.entity}</td><td className="small">{r.detail}</td></tr>)}</tbody></table>{!rows.length&&!msg?<p className="muted">No entries below you yet.</p>:null}</div>
 </Shell></Gate>;
}
