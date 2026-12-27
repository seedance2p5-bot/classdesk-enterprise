"use client";
import { useEffect, useState } from "react"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp } from "@/lib/store"; import { supabase } from "@/lib/supabase"; import { fmtRs } from "@/lib/data";
export default function Dgm(){
 const {profile}=useApp(); const [orgs,setOrgs]=useState<any[]>([]); const [fees,setFees]=useState<any[]>([]);
 useEffect(()=>{ if(profile){ supabase.from("organizations").select("*").order("name").then(({data})=>setOrgs(data||[])); supabase.from("fee_transactions").select("amount,created_at").then(({data})=>setFees(data||[])); } },[profile]);
 const month=new Date().toISOString().slice(0,7); const coll=fees.filter(f=>String(f.created_at).slice(0,7)===month).reduce((a,f)=>a+Number(f.amount),0); const share=Math.round(coll*Number(profile?.dgm_share_pct||0)/100);
 return <Gate roles={["sub_super_admin"]}><Shell title="DGM home — view only" sub="Clients, trial/paid, collection, your share. No edit buttons exist for you.">
  <div className="grid g3"><div className="card"><div className="muted small">Clients</div><b style={{fontSize:24}}>{orgs.length}</b></div><div className="card"><div className="muted small">Collection this month</div><b style={{fontSize:24}}>{fmtRs(coll)}</b></div><div className="card"><div className="muted small">Your share ({profile?.dgm_share_pct||0}%)</div><b style={{fontSize:24}}>{fmtRs(share)}</b></div></div>
  <div className="card" style={{marginTop:16,overflowX:"auto"}}><table><thead><tr><th>Client</th><th>Type</th><th>Status</th><th>Trial end</th><th>Paid until</th></tr></thead><tbody>{orgs.map(o=><tr key={o.id}><td><b>{o.name}</b></td><td>{o.org_type}</td><td><span className="badge">{o.status}</span></td><td>{o.trial_end||"—"}</td><td>{o.paid_until||"—"}</td></tr>)}</tbody></table></div>
  <p className="muted small">Enforced twice: this page has no write controls, and the database rejects writes for role sub_super_admin (can_write()). Students, marks and audit are not visible to you.</p>
 </Shell></Gate>;
}
