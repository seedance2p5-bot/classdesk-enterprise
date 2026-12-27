"use client";
import { useEffect, useState } from "react"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp, audit } from "@/lib/store"; import { fetchAll } from "@/lib/data"; import { supabase } from "@/lib/supabase";
export default function Admissions(){
 const {profile,scopeOrg,ownerId}=useApp(); const [d,setD]=useState<any>(null); const [f,setF]=useState<any>({name:"",phone:"",subject:"Class enquiry"}); const [msg,setMsg]=useState("");
 const load=()=>fetchAll(scopeOrg(),ownerId(),profile).then(setD); useEffect(()=>{if(profile)load()},[profile]);
 async function add(e:any){ e.preventDefault(); await supabase.from("applicants").insert({organization_id:scopeOrg(),owner_id:ownerId(),name:f.name,phone:f.phone,subject:f.subject,status:"enquiry"}); await audit(profile,scopeOrg(),"admission_enquiry","admissions",f.name); setMsg("Enquiry saved."); load(); }
 async function move(x:any,status:string){ await supabase.from("applicants").update({status}).eq("id",x.id); if(status==="admitted"){ await supabase.from("students").insert({organization_id:scopeOrg(),owner_id:ownerId(),full_name:x.name,parent_whatsapp:x.phone,monthly_fee:3000,is_sample:true,is_active:true}); await audit(profile,scopeOrg(),"student_admitted","student",x.name);} load(); }
 if(!d) return <Gate><Shell title="Admissions"><p className="muted">Loading…</p></Shell></Gate>;
 return <Gate roles={["reception","principal"]}><Shell title="Reception / Admissions" sub="Enquiry → trial class → admission → student record.">
  {msg?<div className="card" style={{marginBottom:12}}>{msg}</div>:null}
  <form className="card" onSubmit={add}><b>New enquiry</b><div className="grid g3"><div><label>Parent / student name</label><input className="inp" required value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></div><div><label>Phone / WhatsApp</label><input className="inp" value={f.phone} onChange={e=>setF({...f,phone:e.target.value})}/></div><div><label>Class asked</label><input className="inp" value={f.subject} onChange={e=>setF({...f,subject:e.target.value})}/></div></div><button className="btn" style={{marginTop:10}}>Save enquiry</button></form>
  <h2>Pipeline</h2><div className="card">{d.applicants.map((x:any)=><div key={x.id} className="between" style={{padding:"7px 0",borderBottom:"1px solid var(--line)"}}><span><b>{x.name}</b> <span className="muted small">{x.phone} · {x.subject}</span> <span className="badge">{x.status}</span></span><span className="row"><button className="btn small ghost" onClick={()=>move(x,"trial")}>Trial class</button><button className="btn small" onClick={()=>move(x,"admitted")}>Admit → student</button></span></div>)}{!d.applicants.length?<p className="muted">No enquiries yet.</p>:null}</div>
 </Shell></Gate>;
}
