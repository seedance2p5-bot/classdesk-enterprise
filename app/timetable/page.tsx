"use client";
import { useEffect, useState } from "react"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp, audit } from "@/lib/store"; import { fetchAll, className } from "@/lib/data"; import { supabase } from "@/lib/supabase";
import { classSuffix } from "@/lib/flex"; import Link from "next/link";
import { CalendarRange, SquarePlus, CircleCheck, CircleAlert, TriangleAlert, Clock3, School } from "lucide-react";
import { Modal, Confirm, FAB } from "@/components/ui";
const DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
export default function Timetable(){
 const {profile,scopeOrg,ownerId}=useApp(); const [d,setD]=useState<any>(null); const [f,setF]=useState<any>({class_id:"",subject_id:"",teacher_id:"",room_id:"",day_of_week:1,period:1,start_time:"08:00",end_time:"08:45"}); const [msg,setMsg]=useState(""); const [err,setErr]=useState(""); const [open,setOpen]=useState(false); const [delFor,setDelFor]=useState<any>(null); const [busy,setBusy]=useState(false);
 const dowToday=new Date().getDay()||7;
 const load=()=>fetchAll(scopeOrg(),ownerId(),profile).then(setD); useEffect(()=>{if(profile)load()},[profile]);
 function clashes(candidate:any){ const out:string[]=[]; for(const s of d.slots){ if(s.day_of_week!==Number(candidate.day_of_week)) continue;
   if(candidate.class_id&&s.class_id===candidate.class_id&&s.period===Number(candidate.period)) out.push(`Class clash: ${className(d.classes,s.class_id)} already has a lecture period ${candidate.period} on ${DAYS[candidate.day_of_week-1]}.`);
   if(candidate.teacher_id&&s.teacher_id===candidate.teacher_id&&s.period===Number(candidate.period)) out.push(`Teacher clash: this teacher already teaches period ${candidate.period} on ${DAYS[candidate.day_of_week-1]}.`);
   if(candidate.room_id&&s.room_id===candidate.room_id&&s.period===Number(candidate.period)) out.push(`Room clash: room already used period ${candidate.period} on ${DAYS[candidate.day_of_week-1]}.`); } return out; }
 async function add(e:any){ e.preventDefault(); setErr(""); const c=clashes(f); if(c.length){setErr("Cannot save — "+c.join(" "));return;}
  const {error}=await supabase.from("timetable_slots").insert({organization_id:scopeOrg(),owner_id:ownerId(),class_id:f.class_id||null,subject_id:f.subject_id||null,teacher_id:f.teacher_id||null,room_id:f.room_id||null,day_of_week:Number(f.day_of_week),period:Number(f.period),start_time:f.start_time,end_time:f.end_time});
  if(error){setErr(error.message);return;} await audit(profile,scopeOrg(),"timetable_added","slot",`${DAYS[f.day_of_week-1]} P${f.period}`); setMsg("Lecture saved."); setOpen(false); load(); }
 async function del(id:string){ setBusy(true); await supabase.from("timetable_slots").delete().eq("id",id); setDelFor(null); setBusy(false); setMsg("Lecture removed."); load(); }
 if(!d) return <Gate><Shell title="Timetable"><div className="skel" style={{height:120}}/><div className="skel" style={{height:280,marginTop:16}}/></Shell></Gate>;
 const SUBJ_COLORS=["#0e6e63","#c9a227","#1759a6","#7a4fa3","#b35c1e","#157347","#a33b5e","#3f6b7a"];
 const subjColor=(sid:any)=>{const i=d.subjects.findIndex((x:any)=>x.id===sid); return SUBJ_COLORS[Math.max(0,i)%SUBJ_COLORS.length];};
 const isClash=(s:any)=>d.slots.some((x:any)=>x.id!==s.id&&x.day_of_week===s.day_of_week&&x.period===s.period&&(x.teacher_id===s.teacher_id&&s.teacher_id||x.class_id===s.class_id&&s.class_id));
 const Block=({s,mini}:{s:any;mini?:boolean})=><div className={`tt-block${s.day_of_week===dowToday?" today":""}${isClash(s)?" clash":""}`} style={{borderLeftColor:isClash(s)?"var(--bad)":subjColor(s.subject_id),minHeight:mini?0:"auto"}}>
   <Link href={`/classes/${s.class_id}`} style={{color:"inherit",fontWeight:700}}>{className(d.classes,s.class_id)}</Link>
   <div className="small">{d.subjects.find((x:any)=>x.id===s.subject_id)?.name||"—"}</div>
   <div className="small muted">{s.teacher_id?<Link href={`/teachers/${s.teacher_id}`} style={{color:"inherit"}}>{d.profiles.find((x:any)=>x.id===s.teacher_id)?.full_name||"—"}</Link>:"—"}{d.rooms.find((r:any)=>r.id===s.room_id)?.name?` · ${d.rooms.find((r:any)=>r.id===s.room_id)?.name}`:""} · {s.start_time}-{s.end_time}{isClash(s)?<span className="badge bad" style={{marginLeft:6}}>clash</span>:null}</div></div>;

 const teachers=d.profiles.filter((p:any)=>["teacher","hod","class_incharge"].includes(p.role));
 const todaySlots=d.slots.filter((s:any)=>s.day_of_week===dowToday).sort((a:any,b:any)=>a.period-b.period);
 const clashCount=d.slots.filter((s:any)=>isClash(s)).length;
 const classesInTt=new Set(d.slots.map((s:any)=>s.class_id).filter(Boolean)).size;

 return <Gate><Shell title="Timetable" sub="Today first. Double-booking a teacher, class or room is stopped with a warning.">
  <div className="hero" style={{marginBottom:18}}><div className="hero-stats">
   <div className="hs"><div className="hs-label"><Clock3 size={14}/> Lectures today</div><div className="hs-num">{todaySlots.length}</div><div className="hs-sub">{DAYS[dowToday-1]}</div></div>
   <div className="hs"><div className="hs-label"><CalendarRange size={14}/> Week slots</div><div className="hs-num">{d.slots.length}</div><div className="hs-sub">all lectures</div></div>
   <div className="hs"><div className="hs-label"><School size={14}/> Classes timetabled</div><div className="hs-num">{classesInTt}</div><div className="hs-sub">of {d.classes.length}</div></div>
   <div className="hs"><div className="hs-label"><TriangleAlert size={14}/> Clashes</div><div className="hs-num" style={clashCount?{color:"#f3c969"}:{}}>{clashCount}</div><div className="hs-sub">{clashCount?"needs fixing":"all clear"}</div></div>
  </div></div>
  {msg?<div className="msgbar"><CircleCheck size={18}/><span>{msg}</span></div>:null}
  {err?<div className="msgbar err"><CircleAlert size={18}/><span>{err}</span></div>:null}
  <div className="sec-head" style={{marginTop:4}}><span className="sec-ico"><Clock3 size={19}/></span><h2>Today ({DAYS[dowToday-1]}) — tap a block to open the class</h2></div>
  {todaySlots.length?<div className="grid g3">{todaySlots.map((s:any)=><div key={s.id}><div className="small muted" style={{marginBottom:4}}>Period {s.period}</div><Block s={s}/></div>)}</div>:<div className="empty"><span className="e-ico"><CalendarRange size={26}/></span><b>No lectures today</b>Add lectures from the Add lecture popup.</div>}
  <div className="row" style={{marginTop:20}}><button className="btn gold" onClick={()=>setOpen(true)}><SquarePlus size={16}/> Add lecture</button><span className="small muted">Clash-checked popup — nothing is typed on the page itself.</span></div>
  <Modal open={open} onClose={()=>setOpen(false)} title="Add lecture" sub="Double-booking a teacher, class or room is stopped with a warning." icon={SquarePlus} locked={busy}
    footer={<><button className="btn ghost" onClick={()=>setOpen(false)} disabled={busy}>Cancel</button><span style={{flex:1}}/><button className="btn gold" onClick={add} disabled={busy}><SquarePlus size={17}/> Save lecture (clash-checked)</button></>}>
    {err?<div className="msgbar err"><CircleAlert size={18}/><span>{err}</span></div>:null}
    <form onSubmit={add}><div className="grid g2" style={{gap:12}}>
   <div><label>Class</label><select className="inp" required value={f.class_id} onChange={e=>setF({...f,class_id:e.target.value})}><option value="">Choose…</option>{d.classes.map((c:any)=><option key={c.id} value={c.id}>{c.name} {c.section}{classSuffix(c)}</option>)}</select></div>
   <div><label>Subject</label><select className="inp" value={f.subject_id} onChange={e=>setF({...f,subject_id:e.target.value})}><option value="">Any</option>{d.subjects.map((s:any)=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
   <div><label>Teacher</label><select className="inp" value={f.teacher_id} onChange={e=>setF({...f,teacher_id:e.target.value})}><option value="">Any</option>{teachers.map((t:any)=><option key={t.id} value={t.id}>{t.full_name}</option>)}</select></div>
   <div><label>Room</label><select className="inp" value={f.room_id} onChange={e=>setF({...f,room_id:e.target.value})}><option value="">Any</option>{d.rooms.map((r:any)=><option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
   <div><label>Day</label><select className="inp" value={f.day_of_week} onChange={e=>setF({...f,day_of_week:e.target.value})}>{DAYS.map((day,i)=><option key={day} value={i+1}>{day}</option>)}</select></div>
   <div><label>Period</label><input className="inp" type="number" min="1" max="10" value={f.period} onChange={e=>setF({...f,period:e.target.value})}/></div>
   <div><label>Time</label><div className="row"><input className="inp" type="time" value={f.start_time} onChange={e=>setF({...f,start_time:e.target.value})}/><input className="inp" type="time" value={f.end_time} onChange={e=>setF({...f,end_time:e.target.value})}/></div></div></div>
   <button type="submit" style={{display:"none"}} aria-hidden="true" tabIndex={-1}/></form>
  </Modal>
  <Confirm open={!!delFor} onClose={()=>setDelFor(null)} busy={busy} title="Remove this lecture?" confirmLabel="Yes, remove" body="The slot is deleted from the timetable. The class and teacher records are untouched." onConfirm={()=>del(delFor.id)} />
  <FAB onClick={()=>setOpen(true)} label="Add lecture" icon={SquarePlus} />
  <div className="sec-head"><span className="sec-ico gold"><CalendarRange size={19}/></span><h2>Week grid — tap class/teacher names to open</h2></div>
  <div className="card" style={{overflowX:"auto",padding:6}}><table className="tt-grid"><thead><tr><th>Day</th>{[1,2,3,4,5,6].map(p=><th key={p}>P{p}</th>)}</tr></thead><tbody>{DAYS.slice(0,6).map((day,di)=><tr key={day}><td><b>{day}</b>{di+1===dowToday?<span className="badge gold" style={{marginLeft:6}}>today</span>:null}</td>{[1,2,3,4,5,6].map(p=>{const s=d.slots.find((x:any)=>x.day_of_week===di+1&&x.period===p); return <td key={p} className="small" style={{minWidth:150}}>{s?<><Block s={s} mini/> <button className="btn small danger noprint" style={{marginTop:4}} onClick={()=>setDelFor(s)}>Remove</button></>:<span className="muted">—</span>}</td>;})}</tr>)}</tbody></table></div>
 </Shell></Gate>;
}
