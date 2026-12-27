"use client";
import { useEffect, useState } from "react"; import Link from "next/link"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp, audit } from "@/lib/store"; import { fetchAll, fmtRs } from "@/lib/data"; import { supabase } from "@/lib/supabase"; import { waLink, fillTemplate, SYSTEM_TEMPLATES, waNumber } from "@/lib/whatsapp";
export default function WhatsApp(){
 const {profile,org,scopeOrg,ownerId}=useApp(); const [d,setD]=useState<any>(null); const [tpl,setTpl]=useState(SYSTEM_TEMPLATES[0]); const [custom,setCustom]=useState<any>({name:"",body:""}); const [extra,setExtra]=useState<Record<string,string>>({}); const [msg,setMsg]=useState(""); const [manual,setManual]=useState({phone:"",text:"Assalam-o-Alaikum!"});
 const load=()=>fetchAll(scopeOrg(),ownerId(),profile).then(setD); useEffect(()=>{if(profile)load()},[profile]);
 const allTpl=[...SYSTEM_TEMPLATES, ...(d?.templates||[]).map((t:any)=>({name:t.name,body:t.body,custom:true}))];
 async function saveCustom(e:any){ e.preventDefault(); await supabase.from("whatsapp_templates").insert({organization_id:scopeOrg(),owner_id:ownerId(),name:custom.name,body:custom.body}); await audit(profile,scopeOrg(),"whatsapp_template_created","template",custom.name); setMsg("Your template saved."); load(); }
 async function logSend(s:any){ await supabase.from("whatsapp_log").insert({organization_id:scopeOrg(),owner_id:ownerId(),student_id:s.id,template_name:tpl.name,phone:s.parent_whatsapp,sent_by:profile?.id}); load(); }
 if(!d) return <Gate><Shell title="WhatsApp"><p className="muted">Loading…</p></Shell></Gate>;
 return <Gate><Shell title="WhatsApp parents" sub="Text first. Opens WhatsApp on the exact number — saved in phone contacts or not.">
  {msg?<div className="card" style={{marginBottom:12}}>{msg}</div>:null}
  <div className="grid g2"><div className="card"><b>Choose template</b><div className="row" style={{marginTop:8}}>{allTpl.map((t:any,i:number)=><button key={i} className={tpl.name===t.name?"btn small":"btn small ghost"} onClick={()=>setTpl(t)}>{t.name}</button>)}</div>
   <label>Message (per student placeholders auto-filled)</label><textarea className="inp" rows={4} value={tpl.body} onChange={e=>setTpl({...tpl,body:e.target.value})}/>
   <label>Extra: announcement / date (optional)</label><input className="inp" value={extra.announcement||""} onChange={e=>setExtra({announcement:e.target.value,date:extra.date||""})} placeholder="e.g. Sports day on Friday"/>
   <p className="small muted">Placeholders: {"{parent} {student} {date} {marks} {max} {test} {result} {amount} {month} {org} {announcement} {classes}"}</p></div>
  <div className="card"><b>Send to exact unsaved number</b><label>Number (0300…, +92…, any)</label><input className="inp" value={manual.phone} onChange={e=>setManual({...manual,phone:e.target.value})} placeholder="0300 1234567"/><div className="small muted">Becomes wa.me/{waNumber(manual.phone)||"…"}</div><label>Message</label><textarea className="inp" rows={3} value={manual.text} onChange={e=>setManual({...manual,text:e.target.value})}/><a className="btn gold" style={{marginTop:10}} href={waLink(manual.phone,manual.text)} target="_blank" rel="noreferrer">Open WhatsApp</a></div></div>
  <h2>Students — tap to send selected template</h2><div className="card">{d.students.map((s:any)=>{ const text=fillTemplate(tpl.body,{parent:s.parent_name||"",student:s.full_name,date:new Date().toISOString().slice(0,10),marks:"—",max:"100",test:tpl.name,result:"see result card",amount:String(s.monthly_fee),month:new Date().toISOString().slice(0,7),org:org?.name||"",announcement:extra.announcement||"",classes:"Class 8 to 10"}); return <div key={s.id} className="between" style={{padding:"7px 0",borderBottom:"1px solid var(--line)"}}><span><Link href={`/students/${s.id}`}>{s.full_name}</Link> <span className="muted small">{s.parent_whatsapp}</span></span>{s.parent_whatsapp?<a className="btn small gold" href={waLink(s.parent_whatsapp,text)} target="_blank" rel="noreferrer" onClick={()=>logSend(s)}>Send WhatsApp</a>:<span className="badge warn">No number</span>}</div>;})}</div>
  <h2>Your own template builder</h2><form className="card" onSubmit={saveCustom}><label>Template name</label><input className="inp" required value={custom.name} onChange={e=>setCustom({...custom,name:e.target.value})}/><label>Body</label><textarea className="inp" rows={3} required value={custom.body} onChange={e=>setCustom({...custom,body:e.target.value})} placeholder="Assalam-o-Alaikum {parent}, {student} …"/><button className="btn" style={{marginTop:10}}>Save my template</button></form>
  <p className="small muted">Sent badge: after you tap Send, the tap is logged below. WhatsApp opens outside this app (wa.me) — opening counts as sent by you; we cannot see inside WhatsApp.</p>
  <h2>WhatsApp log — Sent badge</h2><div className="card"><WalLog students={d.students}/></div>
 </Shell></Gate>;
}

function WalLog({students}:{students:any[]}){
 const {scopeOrg,ownerId}=useApp(); const [rows,setRows]=useState<any[]>([]);
 useEffect(()=>{ const oid=scopeOrg(); let q=supabase.from("whatsapp_log").select("*").order("created_at",{ascending:false}).limit(30); if(oid) q=q.eq("organization_id",oid); else if(ownerId()) q=q.eq("owner_id",ownerId()); q.then(({data})=>setRows(data||[])); },[]);
 if(!rows.length) return <p className="muted">No sends yet — tap Send WhatsApp for a student above.</p>;
 return <>{rows.map((r:any)=><div key={r.id} className="between" style={{padding:"5px 0",borderBottom:"1px solid var(--line)"}}><span className="small">{students.find((s:any)=>s.id===r.student_id)?.full_name||"Student"} · {r.template_name} · {r.phone}</span><span className="badge ok">Sent ✓ {String(r.created_at).slice(0,10)}</span></div>)}</>;
}
