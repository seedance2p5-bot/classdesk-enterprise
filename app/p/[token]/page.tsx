"use client";
import { useEffect, useState } from "react"; import { useParams } from "next/navigation"; import { supabase } from "@/lib/supabase";
export default function Parent(){
 const {token}=useParams() as any; const [d,setD]=useState<any>(null); const [err,setErr]=useState("");
 useEffect(()=>{ supabase.rpc("parent_view",{tok:token}).then(({data,error})=>{ if(error){setErr(error.message);return;} if(data?.error) setErr(data.error); else setD(data); }); },[token]);
 return <div style={{maxWidth:720,margin:"0 auto",padding:16}}>
  <div className="cover" style={{borderRadius:12}}><h1 style={{color:"#fff"}}>Parent view</h1><p style={{color:"#cfe3dc",margin:0}}>Latest performance only. No login.</p></div>
  {err?<div className="card" style={{marginTop:16}}><b>{err}</b><p className="muted">If you switched phones, ask the school to regenerate your QR card.</p></div>:null}
  {!d&&!err?<p className="muted" style={{marginTop:16}}>Loading…</p>:null}
  {d?<><div className="card" style={{marginTop:16}}><h2 style={{marginTop:0}}>{d.student?.name} {d.student?.is_sample?<span className="badge gold">SAMPLE</span>:null}</h2>
  <h3>Latest tests</h3>{(d.marks||[]).slice(0,5).map((m:any,i:number)=><div key={i} className="between" style={{borderBottom:"1px solid var(--line)",padding:"6px 0"}}><span>{m.test} <span className="muted small">{m.type} · {String(m.date||"").slice(0,10)}</span></span><span><b>{m.marks}/{m.max}</b> {Number(m.marks)>=Number(m.pass)?<span className="badge ok">Pass</span>:<span className="badge bad">Try again</span>}</span></div>)}{!(d.marks||[]).length?<p className="muted">No test result yet.</p>:null}
  <h3>Attendance (last 30)</h3><div className="small">{(d.attendance||[]).map((a:any,i:number)=><span key={i} title={a.date} style={{display:"inline-block",margin:2,padding:"2px 6px",borderRadius:6,background:a.status==="absent"?"#fdecea":a.status==="present"?"#e6f4ec":"#fff4d6"}}>{String(a.date).slice(5,10)} {a.status}</span>)}</div>
  <h3>Recent fees</h3>{(d.fees||[]).map((f:any,i:number)=><div key={i} className="small">Rs {f.amount} · {f.kind} · {f.month||String(f.date).slice(0,10)}</div>)}
  <h3>Diary</h3>{(d.diary||[]).map((x:any,i:number)=><div key={i} className="small"><b>{x.title}</b> — {x.body}</div>)}</div></>:null}
 </div>;
}
