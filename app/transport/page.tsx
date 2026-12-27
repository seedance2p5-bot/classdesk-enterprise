"use client";
import { useEffect, useState } from "react"; import Link from "next/link"; import Gate from "@/components/Gate"; import Shell from "@/components/Shell"; import { useApp, audit } from "@/lib/store"; import { fetchAll } from "@/lib/data"; import { supabase } from "@/lib/supabase"; import { Bus, Route, CircleUserRound, Car, Phone, SquarePlus, Link2 } from "lucide-react";
export default function Transport(){
 const {profile,scopeOrg,ownerId}=useApp(); const [d,setD]=useState<any>(null); const [f,setF]=useState<any>({name:"",vehicle:"",driver:"",phone:""}); const [assign,setAssign]=useState<any>({route_id:"",student_id:""});
 const load=()=>fetchAll(scopeOrg(),ownerId(),profile).then(setD); useEffect(()=>{if(profile)load()},[profile]);
 async function add(e:any){ e.preventDefault(); await supabase.from("transport_routes").insert({organization_id:scopeOrg(),owner_id:ownerId(),...f}); await audit(profile,scopeOrg(),"route_added","transport",f.name); load(); }
 async function doAssign(e:any){ e.preventDefault(); await supabase.from("transport_students").insert({organization_id:scopeOrg(),owner_id:ownerId(),route_id:assign.route_id,student_id:assign.student_id}); load(); }
 if(!d) return <Gate><Shell title="Transport"><div className="grid g2"><div className="skel" style={{height:120}}/><div className="skel" style={{height:120}}/></div><div className="skel" style={{height:240,marginTop:16}}/></Shell></Gate>;
 const drivers=new Set(d.routes.map((r:any)=>r.driver).filter(Boolean)).size;
 const vehicles=new Set(d.routes.map((r:any)=>r.vehicle).filter(Boolean)).size;
 return <Gate roles={["transport","principal"]}><Shell title="Transport" sub="Routes, vehicles, drivers and students on each route.">
  <div className="hero" style={{marginBottom:18}}><div className="hero-stats">
   <div className="hs"><div className="hs-label"><Route size={14}/> Routes</div><div className="hs-num">{d.routes.length}</div><div className="hs-sub">active routes</div></div>
   <div className="hs"><div className="hs-label"><Car size={14}/> Vehicles</div><div className="hs-num">{vehicles}</div><div className="hs-sub">in fleet</div></div>
   <div className="hs"><div className="hs-label"><CircleUserRound size={14}/> Drivers</div><div className="hs-num">{drivers}</div><div className="hs-sub">on routes</div></div>
  </div></div>
  <div className="sec-head"><span className="sec-ico"><Bus size={19}/></span><h2>Routes</h2></div>
  {d.routes.length?<div className="grid g2">{d.routes.map((r:any)=><div key={r.id} className="card lift"><div className="row" style={{alignItems:"center"}}><span className="sec-ico gold"><Bus size={19}/></span><div><b style={{fontSize:16}}>{r.name}</b><div className="small muted"><Car size={13} style={{verticalAlign:"-2px"}}/> {r.vehicle||"—"} · <CircleUserRound size={13} style={{verticalAlign:"-2px"}}/> Driver {r.driver||"—"} · <Phone size={13} style={{verticalAlign:"-2px"}}/> {r.phone||"—"}</div></div></div></div>)}</div>
  :<div className="empty"><span className="e-ico"><Bus size={26}/></span><b>No routes yet</b>Add your first route with the form below.</div>}
  <div className="grid g2" style={{marginTop:20}}>
   <form className="card lift" onSubmit={add}><div className="card-title"><SquarePlus size={19}/> New route</div><label>Route name</label><input className="inp" required value={f.name} onChange={e=>setF({...f,name:e.target.value})}/><label>Vehicle</label><input className="inp" value={f.vehicle} onChange={e=>setF({...f,vehicle:e.target.value})}/><label>Driver</label><input className="inp" value={f.driver} onChange={e=>setF({...f,driver:e.target.value})}/><label>Phone</label><input className="inp" value={f.phone} onChange={e=>setF({...f,phone:e.target.value})}/><button className="btn" style={{marginTop:12}}><SquarePlus size={16}/> Save route</button></form>
   <form className="card lift" onSubmit={doAssign}><div className="card-title"><Link2 size={19}/> Assign student to route</div><label>Route</label><select className="inp" required value={assign.route_id} onChange={e=>setAssign({...assign,route_id:e.target.value})}><option value="">Choose…</option>{d.routes.map((r:any)=><option key={r.id} value={r.id}>{r.name}</option>)}</select><label>Student</label><select className="inp" required value={assign.student_id} onChange={e=>setAssign({...assign,student_id:e.target.value})}><option value="">Choose…</option>{d.students.map((s:any)=><option key={s.id} value={s.id}>{s.full_name}</option>)}</select><button className="btn" style={{marginTop:12}}><Link2 size={16}/> Assign</button>{assign.student_id?<div className="small muted" style={{marginTop:8}}>Preview: <Link className="linkname" href={`/students/${assign.student_id}`}>{d.students.find((s:any)=>s.id===assign.student_id)?.full_name}</Link></div>:null}</form>
  </div>
 </Shell></Gate>;
}
