"use client";
import { useEffect, useState } from "react"; import Link from "next/link"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp } from "@/lib/store"; import { fetchAll, className, fmtRs } from "@/lib/data"; import { supabase } from "@/lib/supabase"; import { audit } from "@/lib/store"; import { downloadCSV } from "@/lib/csv"; import { canAddGender, classSuffix, classMode, modeLabel, genderBadge } from "@/lib/flex";
export default function Students(){
 const {profile,scopeOrg,ownerId}=useApp(); const [d,setD]=useState<any>(null); const [q,setQ]=useState(""); const [cls,setCls]=useState(""); const [gf,setGf]=useState(""); const [f,setF]=useState<any>({full_name:"",parent_name:"",parent_whatsapp:"",monthly_fee:3000,class_id:"",gender:""}); const [msg,setMsg]=useState("");
 const load=()=>fetchAll(scopeOrg(),ownerId(),profile).then(setD); useEffect(()=>{if(profile)load()},[profile]);
 async function add(e:any){ e.preventDefault(); const selCls=d?.classes.find((x:any)=>x.id===f.class_id); if(selCls){ const chk=canAddGender(f.gender,selCls); if(!chk.ok){ setMsg(chk.msg); return; } }
  const payload:any={full_name:f.full_name,parent_name:f.parent_name,parent_whatsapp:f.parent_whatsapp,monthly_fee:Number(f.monthly_fee),gender:f.gender||"",campus:selCls?.campus||"",class_id:f.class_id||null,organization_id:scopeOrg(),owner_id:ownerId(),is_sample:true};
  const {data,error}=await supabase.from("students").insert(payload).select().single(); if(error){setMsg(error.message);return;}
  if(data.class_id){const c=d.classes.find((x:any)=>x.id===data.class_id); await supabase.from("class_history").insert({organization_id:scopeOrg(),owner_id:ownerId(),student_id:data.id,class_name:c?c.name:"",from_date:new Date().toISOString().slice(0,10)});}
  await audit(profile,scopeOrg(),"student_added","student",data.full_name); setMsg("Student saved."); load(); }
 async function importCSV(e:any){ const file=e.target.files?.[0]; if(!file||!d) return; const text=await file.text(); const lines=text.trim().split("\n"); const head=lines[0].split(",").map((x:string)=>x.trim()); let ok=0,skipped:string[]=[];
  for(const line of lines.slice(1)){ const vals=line.split(","); const obj:any={}; head.forEach((h:string,i:number)=>obj[h]=(vals[i]||"").trim()); if(!obj.full_name){skipped.push(line);continue;} const c=d.classes.find((x:any)=>x.name.toLowerCase()===String(obj.class||"").toLowerCase()); const gnr=["male","m"].includes(String(obj.gender||"").toLowerCase())?"male":["female","f"].includes(String(obj.gender||"").toLowerCase())?"female":"";
   if(c&&!canAddGender(gnr,c).ok){ skipped.push(obj.full_name+": gender does not fit "+modeLabel(classMode(c))); continue; }
   const {error}=await supabase.from("students").insert({full_name:obj.full_name,parent_name:obj.parent_name||"",parent_whatsapp:obj.parent_whatsapp||"",monthly_fee:Number(obj.monthly_fee||3000),gender:gnr,campus:c?.campus||"",class_id:c?.id||null,organization_id:scopeOrg(),owner_id:ownerId(),is_sample:true}); if(error) skipped.push(obj.full_name+": "+error.message); else ok++; }
  setMsg(`Imported ${ok} students. Skipped ${skipped.length}. ${skipped.slice(0,3).join(" | ")}`); load(); }
 if(!d) return <Gate><Shell title="Students"><p className="muted">Loading…</p></Shell></Gate>;
 const list=d.students.filter((s:any)=>(!q||s.full_name.toLowerCase().includes(q.toLowerCase()))&&(!cls||s.class_id===cls)&&(!gf||s.gender===gf)); const selAddCls=d.classes.find((c:any)=>c.id===f.class_id);
 return <Gate><Shell title="Students" sub="Tap a name to open the student profile heart.">
  <div className="row noprint"><input className="inp" style={{maxWidth:300}} placeholder="Search name…" value={q} onChange={e=>setQ(e.target.value)}/>
  <select className="inp" style={{maxWidth:200}} value={cls} onChange={e=>setCls(e.target.value)}><option value="">All classes</option>{d.classes.map((c:any)=><option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}</select>
  {[["","All"],["male","♂ Male"],["female","♀ Female"]].map(([v,l])=><button key={v} className={gf===v?"btn small":"btn small ghost"} onClick={()=>setGf(v)}>{l}</button>)}
  <button className="btn ghost" onClick={()=>downloadCSV("students.csv",list.map((s:any)=>({name:s.full_name,class:className(d.classes,s.class_id),parent_whatsapp:s.parent_whatsapp,fee:s.monthly_fee,gender:s.gender||"",active:s.is_active})))}>Export CSV</button>
  <label className="btn ghost" style={{margin:0}}>Import CSV<input type="file" accept=".csv" hidden onChange={importCSV}/></label></div>
  <p className="small muted">Import columns: full_name,parent_name,parent_whatsapp,monthly_fee,class,gender (optional: male/female — must fit the class: boys class=male, girls class=female, mixed=any). Campus is optional per class; leave unset for a single/merged campus.</p>{msg?<p>{msg}</p>:null}
  <div className="card" style={{overflowX:"auto",marginTop:12}}><table><thead><tr><th>Student</th><th>♂/♀</th><th>Class</th><th>Parent WhatsApp</th><th>Monthly fee</th><th></th></tr></thead><tbody>
  {list.map((s:any)=><tr key={s.id}><td><Link href={`/students/${s.id}`}><b>{s.full_name}</b></Link> {s.is_sample?<span className="badge gold">SAMPLE</span>:null} {!s.is_active?<span className="badge bad">inactive</span>:null}</td><td title={s.gender||"not set"}>{genderBadge(s.gender||"")}</td><td>{className(d.classes,s.class_id)}</td><td>{s.parent_whatsapp||"—"}</td><td>{fmtRs(s.monthly_fee)}{s.discount_pct?` (-${s.discount_pct}%)`:""}</td><td><Link href={`/students/${s.id}`}>Open heart →</Link></td></tr>)}
  </tbody></table>{!list.length?<p className="muted">No student found. Add below.</p>:null}</div>
  <h2>Add student</h2><form className="card" onSubmit={add}><div className="grid g2">
   <div><label>Full name</label><input className="inp" required value={f.full_name} onChange={e=>setF({...f,full_name:e.target.value})}/></div>
   <div><label>Class</label><select className="inp" value={f.class_id} onChange={e=>setF({...f,class_id:e.target.value})}><option value="">Choose…</option>{d.classes.map((c:any)=><option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}</select></div>
   <div><label>Gender</label><select className="inp" value={f.gender} onChange={e=>setF({...f,gender:e.target.value})}><option value="">Not set</option><option value="male">♂ Male</option><option value="female">♀ Female</option></select>{selAddCls?<p className="small muted" style={{marginTop:4}}>Selected: <b>{modeLabel(classMode(selAddCls))}</b>{selAddCls.campus?` · ${selAddCls.campus} campus`:""} — {classMode(selAddCls)==="mixed"?"any gender fits":classMode(selAddCls)==="boys"?"male fits (female blocked)":"female fits (male blocked)"}</p>:null}</div>
   <div><label>Parent name</label><input className="inp" value={f.parent_name} onChange={e=>setF({...f,parent_name:e.target.value})}/></div>
   <div><label>Parent WhatsApp (any format)</label><input className="inp" value={f.parent_whatsapp} onChange={e=>setF({...f,parent_whatsapp:e.target.value})} placeholder="0300 1234567"/></div>
   <div><label>Monthly fee (Rs)</label><input className="inp" type="number" min="0" value={f.monthly_fee} onChange={e=>setF({...f,monthly_fee:e.target.value})}/></div></div>
   <button className="btn" style={{marginTop:14}}>Save student</button></form>
 </Shell></Gate>;
}
