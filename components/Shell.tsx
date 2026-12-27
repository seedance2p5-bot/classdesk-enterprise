"use client";
import Link from "next/link"; import { usePathname, useRouter } from "next/navigation"; import { useEffect, useState } from "react";
import { useApp } from "@/lib/store"; import { supabase } from "@/lib/supabase"; import { ROLES } from "@/lib/roles";
export default function Shell({children,title,sub}:{children:React.ReactNode;title:string;sub?:string}){
 const p=usePathname(); const r=useRouter(); const {profile,org,scopeOrg,effectiveOrgId,setEffectiveOrgId,viewRole,setViewRole,user}=useApp();
 const [q,setQ]=useState(""); const [camp,setCamp]=useState<string>(()=>{try{return sessionStorage.getItem("cd_campus")||"all"}catch{return "all"}}); const [hits,setHits]=useState<any[]>([]); const [orgs,setOrgs]=useState<any[]>([]);
 const isSuper=profile?.role==="super_admin"; const role=viewRole||profile?.role||"";
 const links=[["/","Dashboard"],["/students","Students"],["/attendance","Attendance"],["/tests","Tests"],["/results","Results"],["/fees","Fees"],["/timetable","Timetable"],["/whatsapp","WhatsApp"],["/announcements","Notices"],["/reports","Reports"],["/hr","HR"],["/admissions","Admissions"],["/library","Library"],["/transport","Transport"],["/exam","Exams"],["/audit","Audit log"],["/settings","Settings"]];
 if(isSuper) links.push(["/admin","Super Admin"]); if(profile?.role==="sub_super_admin") links.splice(1,links.length-1,["/dgm","DGM home"],["/admin","Clients & collection"]);
 const DOMAIN:Record<string,string[]>={accountant:["/","/students","/fees","/reports","/announcements","/settings"],reception:["/","/admissions","/students","/announcements","/settings"],library:["/","/library","/students","/settings"],transport:["/","/transport","/students","/settings"],hr:["/","/hr","/students","/timetable","/reports","/announcements","/settings"],exam_controller:["/","/tests","/results","/exam","/reports","/settings"],teacher:["/","/students","/attendance","/tests","/results","/timetable","/whatsapp","/announcements","/settings"],solo_teacher:["/","/students","/attendance","/tests","/results","/timetable","/whatsapp","/announcements","/settings"]};
 const domLinks=(!isSuper&&profile?.role&&DOMAIN[profile.role])?links.filter(([h])=>DOMAIN[profile.role].includes(h)):links;
 useEffect(()=>{ if(isSuper) supabase.from("organizations").select("id,name").order("name").then(({data})=>setOrgs(data||[])); },[isSuper]);
 useEffect(()=>{ if(q.length<2){setHits([]);return;} const oid=scopeOrg(); let query=supabase.from("students").select("id,full_name").ilike("full_name",`%${q}%`).limit(8); if(oid) query=query.eq("organization_id",oid); query.then(({data})=>setHits(data||[])); },[q]);
 if(!user) return <>{children}</>;
 return <div className="shell">
  <aside className="sidebar">
   <div style={{padding:"4px 12px 12px"}}><div style={{fontWeight:800,fontSize:18,color:"#fff"}}>ClassDesk</div><div className="small" style={{color:"#9fc6ba"}}>Enterprise register</div><div style={{borderTop:"2px solid var(--gold)",marginTop:10,paddingTop:8}} className="small">{org?.name||"—"}{org?.is_sample?" SAMPLE":""}</div></div>
   <nav>{domLinks.map(([h,l])=><Link key={h} href={h} className={p===h?"on":""}>{l}</Link>)}</nav>
   <div style={{padding:12}} className="small"><div>{profile?.full_name} {profile?.is_test?<span className="badge gold">TEST</span>:null}</div><div>{ROLES[role]?.label||role}</div>
   <button className="btn small ghost" style={{marginTop:8}} onClick={async()=>{await supabase.auth.signOut(); r.push("/login");}}>Log out</button></div>
  </aside>
  <div>
   <div className="cover noprint">
    <div className="between"><div><h1 style={{color:"#fff",margin:0}}>{title}</h1>{sub?<div className="small" style={{color:"#cfe3dc"}}>{sub}</div>:null}</div>
    <div style={{minWidth:200}}><input className="inp" placeholder="Search student…" value={q} onChange={e=>setQ(e.target.value)} />{hits.map(h=><div key={h.id}><Link href={`/students/${h.id}`} onClick={()=>setQ("")} style={{color:"#ffe9a8"}}>{h.full_name}</Link></div>)}</div></div>
    {isSuper?<div className="row" style={{marginTop:12}}><span className="badge gold">Private view-switch — nobody sees this</span>
     <select className="inp" style={{maxWidth:280}} value={effectiveOrgId||""} onChange={e=>setEffectiveOrgId(e.target.value||null)}><option value="">My own view (all orgs)</option>{orgs.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select>
     <select className="inp" style={{maxWidth:220}} value={viewRole||""} onChange={e=>setViewRole(e.target.value||null)}><option value="">Real role</option>{Object.entries(ROLES).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select>
     {(effectiveOrgId||viewRole)?<button className="btn small gold" onClick={()=>{setEffectiveOrgId(null);setViewRole(null);}}>Back to Abdullah view</button>:null}</div>:null}
    {["principal","hr","accountant","exam_controller","reception","hod","class_incharge","library","transport","super_admin"].includes(profile?.role||"")?<div className="row" style={{marginTop:10}}><span className="badge gold">Campus</span><select className="inp" style={{maxWidth:220}} value={camp} onChange={e=>{setCamp(e.target.value); try{e.target.value==="all"?sessionStorage.removeItem("cd_campus"):sessionStorage.setItem("cd_campus",e.target.value)}catch{}; window.location.reload();}}><option value="all">All campuses (one college)</option><option value="boys">Boys campus only</option><option value="girls">Girls campus only</option></select><span className="small" style={{color:"#cfe3dc"}}>{org?.boys_timing?`Boys ${org.boys_timing}`:""} {org?.girls_timing?`· Girls ${org.girls_timing}`:""}</span></div>:null}
   </div>
   <main className="main">{children}</main>
   <nav className="bottomnav">{[["/","Home"],["/students","Students"],["/attendance","Attend"],["/fees","Fees"],["/settings","More"]].map(([h,l])=><Link key={h} href={h} className={p===h?"on":""}>{l}</Link>)}</nav>
  </div></div>;
}
