"use client";
import { useEffect, useState } from "react"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp, audit } from "@/lib/store"; import { fetchAll } from "@/lib/data"; import { supabase } from "@/lib/supabase"; import { UserPlus, ListChecks, Inbox, CircleCheck, FlaskConical, GraduationCap } from "lucide-react";
export default function Admissions(){
 const {profile,scopeOrg,ownerId}=useApp(); const [d,setD]=useState<any>(null); const [f,setF]=useState<any>({name:"",phone:"",subject:"Class enquiry"}); const [msg,setMsg]=useState("");
 const load=()=>fetchAll(scopeOrg(),ownerId(),profile).then(setD); useEffect(()=>{if(profile)load()},[profile]);
 async function add(e:any){ e.preventDefault(); await supabase.from("applicants").insert({organization_id:scopeOrg(),owner_id:ownerId(),name:f.name,phone:f.phone,subject:f.subject,status:"enquiry"}); await audit(profile,scopeOrg(),"admission_enquiry","admissions",f.name); setMsg("Enquiry saved."); load(); }
 async function move(x:any,status:string){ await supabase.from("applicants").update({status}).eq("id",x.id); if(status==="admitted"){ await supabase.from("students").insert({organization_id:scopeOrg(),owner_id:ownerId(),full_name:x.name,parent_whatsapp:x.phone,monthly_fee:3000,is_sample:true,is_active:true}); await audit(profile,scopeOrg(),"student_admitted","student",x.name);} load(); }
 if(!d) return <Gate><Shell title="Admissions"><div className="skel" style={{height:170}}/><div className="skel" style={{height:220,marginTop:16}}/></Shell></Gate>;
 const cnt=(s:string)=>d.applicants.filter((x:any)=>x.status===s).length;
 const statusCls=(s:string)=>s==="admitted"?"badge ok":s==="trial"?"badge gold":"badge warn";
 return <Gate roles={["reception","principal"]}><Shell title="Reception / Admissions" sub="Enquiry → trial class → admission → student record.">
  <div className="hero" style={{marginBottom:18}}><div className="hero-stats">
   <div className="hs"><div className="hs-label"><Inbox size={14}/> Enquiries</div><div className="hs-num">{d.applicants.length}</div><div className="hs-sub">total pipeline</div></div>
   <div className="hs"><div className="hs-label"><FlaskConical size={14}/> Trial class</div><div className="hs-num">{cnt("trial")}</div><div className="hs-sub">in trial</div></div>
   <div className="hs"><div className="hs-label"><GraduationCap size={14}/> Admitted</div><div className="hs-num">{cnt("admitted")}</div><div className="hs-sub">became students</div></div>
  </div></div>
  {msg?<div className="msgbar"><CircleCheck size={18}/><span>{msg}</span></div>:null}
  <form className="card lift" onSubmit={add}><div className="card-title"><UserPlus size={19}/> New enquiry</div><div className="grid g3"><div><label>Parent / student name</label><input className="inp" required value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></div><div><label>Phone / WhatsApp</label><input className="inp" value={f.phone} onChange={e=>setF({...f,phone:e.target.value})}/></div><div><label>Class asked</label><input className="inp" value={f.subject} onChange={e=>setF({...f,subject:e.target.value})}/></div></div><button className="btn" style={{marginTop:12}}><UserPlus size={16}/> Save enquiry</button></form>
  <div className="sec-head"><span className="sec-ico"><ListChecks size={19}/></span><h2>Pipeline</h2></div>
  {d.applicants.length?<div className="card">{d.applicants.map((x:any)=><div key={x.id} className="row-item"><span><b>{x.name}</b> <span className="muted small">{x.phone} · {x.subject}</span> <span className={statusCls(x.status)}>{x.status}</span></span><span className="row"><button className="btn small ghost" onClick={()=>move(x,"trial")}>Trial class</button><button className="btn small" onClick={()=>move(x,"admitted")}>Admit → student</button></span></div>)}</div>
  :<div className="empty"><span className="e-ico"><Inbox size={26}/></span><b>No enquiries yet</b>New enquiries saved above will appear in this pipeline.</div>}
 </Shell></Gate>;
}
