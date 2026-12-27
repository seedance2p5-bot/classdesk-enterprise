"use client";
import { useEffect, useState } from "react"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp } from "@/lib/store"; import { supabase } from "@/lib/supabase"; import { fmtRs } from "@/lib/data"; import { Building2, Wallet, Percent, ShieldCheck } from "lucide-react";
export default function Dgm(){
 const {profile}=useApp(); const [orgs,setOrgs]=useState<any[]>([]); const [fees,setFees]=useState<any[]>([]);
 useEffect(()=>{ if(profile){ supabase.from("organizations").select("*").order("name").then(({data})=>setOrgs(data||[])); supabase.from("fee_transactions").select("amount,created_at").then(({data})=>setFees(data||[])); } },[profile]);
 const month=new Date().toISOString().slice(0,7); const coll=fees.filter(f=>String(f.created_at).slice(0,7)===month).reduce((a,f)=>a+Number(f.amount),0); const share=Math.round(coll*Number(profile?.dgm_share_pct||0)/100);
 const statusCls=(s:string)=>/paid/i.test(s||"")?"badge ok":/trial/i.test(s||"")?"badge warn":"badge";
 return <Gate roles={["sub_super_admin"]}><Shell title="DGM home — view only" sub="Clients, trial/paid, collection, your share. No edit buttons exist for you.">
  <div className="hero" style={{marginBottom:18}}><div className="hero-stats">
   <div className="hs"><div className="hs-label"><Building2 size={14}/> Clients</div><div className="hs-num">{orgs.length}</div><div className="hs-sub">organisations</div></div>
   <div className="hs"><div className="hs-label"><Wallet size={14}/> Collection this month</div><div className="hs-num">{fmtRs(coll)}</div><div className="hs-sub">{month}</div></div>
   <div className="hs"><div className="hs-label"><Percent size={14}/> Your share</div><div className="hs-num">{fmtRs(share)}</div><div className="hs-sub">{profile?.dgm_share_pct||0}% of collection</div></div>
  </div></div>
  <div className="sec-head"><span className="sec-ico"><Building2 size={19}/></span><h2>Client organisations</h2></div>
  <div className="card" style={{overflowX:"auto",padding:6}}><table className="responsive"><thead><tr><th>Client</th><th>Type</th><th>Status</th><th>Trial end</th><th>Paid until</th></tr></thead><tbody>{orgs.map(o=><tr key={o.id}><td data-label="Client"><b>{o.name}</b></td><td data-label="Type">{o.org_type}</td><td data-label="Status"><span className={statusCls(o.status)}>{o.status}</span></td><td data-label="Trial end" className="num">{o.trial_end||"—"}</td><td data-label="Paid until" className="num">{o.paid_until||"—"}</td></tr>)}</tbody></table>
  {!orgs.length?<div className="empty" style={{border:0,padding:"22px 12px"}}><span className="e-ico"><Building2 size={26}/></span><b>No clients yet</b>Organisations will appear here once created.</div>:null}</div>
  <div className="msgbar info" style={{marginTop:16}}><ShieldCheck size={18}/><span>Enforced twice: this page has no write controls, and the database rejects writes for role sub_super_admin (can_write()). Students, marks and audit are not visible to you.</span></div>
 </Shell></Gate>;
}
