"use client";
import { useEffect, useState } from "react"; import { useParams } from "next/navigation"; import { supabase } from "@/lib/supabase"; import { Heart, ClipboardList, CalendarCheck2, Receipt, NotebookPen, CircleAlert, GraduationCap } from "lucide-react";
export default function Parent(){
 const {token}=useParams() as any; const [d,setD]=useState<any>(null); const [err,setErr]=useState("");
 useEffect(()=>{ supabase.rpc("parent_view",{tok:token}).then(({data,error})=>{ if(error){setErr(error.message);return;} if(data?.error) setErr(data.error); else setD(data); }); },[token]);
 const att=d?.attendance||[]; const attPct=att.length?Math.round(att.filter((a:any)=>a.status==="present"||a.status==="late").length/att.length*100):0;
 const feesTotal=(d?.fees||[]).reduce((a:number,f:any)=>a+Number(f.amount||0),0);
 return <div style={{maxWidth:720,margin:"0 auto",padding:16}}>
  <div className="cover" style={{borderRadius:16,padding:"22px 22px 18px"}}>
   <div className="row" style={{alignItems:"center"}}><span className="sec-ico gold" style={{width:46,height:46,borderRadius:14}}><Heart size={22}/></span><div><h1 style={{color:"#fff",margin:0,fontFamily:"Georgia,serif",fontSize:26}}>Parent view</h1><p style={{color:"#cfe3dc",margin:"2px 0 0"}}>Latest performance only. No login needed.</p></div></div>
  </div>
  {err?<div className="msgbar err" style={{marginTop:16}}><CircleAlert size={20}/><span><b>{err}</b><br/><span className="small">If you switched phones, ask the school to regenerate your QR card.</span></span></div>:null}
  {!d&&!err?<div className="card" style={{marginTop:16}}><div className="skel skel-line" style={{width:"45%"}}/><div className="skel skel-line" style={{width:"75%"}}/><div className="skel skel-line" style={{width:"60%"}}/></div>:null}
  {d?<>
  <div className="hero" style={{marginTop:16}}><div className="hero-stats">
   <div className="hs"><div className="hs-label"><GraduationCap size={14}/> Student</div><div className="hs-num" style={{fontSize:21,paddingTop:6}}>{d.student?.name}</div><div className="hs-sub">{d.student?.is_sample?"SAMPLE demo":""}</div></div>
   <div className="hs"><div className="hs-label"><CalendarCheck2 size={14}/> Attendance</div><div className="hs-num">{att.length?attPct+"%":"—"}</div><div className="hs-sub">last {att.length} marked</div></div>
   <div className="hs"><div className="hs-label"><Receipt size={14}/> Fees paid</div><div className="hs-num">Rs {feesTotal.toLocaleString()}</div><div className="hs-sub">{(d.fees||[]).length} payment(s)</div></div>
  </div></div>
  <div className="sec-head"><span className="sec-ico"><ClipboardList size={19}/></span><h2>Latest tests</h2></div>
  <div className="card">{(d.marks||[]).slice(0,5).map((m:any,i:number)=><div key={i} className="row-item"><span><b>{m.test}</b> <span className="muted small">{m.type} · {String(m.date||"").slice(0,10)}</span></span><span><b className="num">{m.marks}/{m.max}</b> {Number(m.marks)>=Number(m.pass)?<span className="badge ok">Pass</span>:<span className="badge bad">Try again</span>}</span></div>)}{!(d.marks||[]).length?<p className="muted">No test result yet.</p>:null}</div>
  <div className="sec-head"><span className="sec-ico gold"><CalendarCheck2 size={19}/></span><h2>Attendance (last 30)</h2></div>
  <div className="card"><div className="small">{(d.attendance||[]).map((a:any,i:number)=><span key={i} title={a.date} style={{display:"inline-block",margin:2,padding:"3px 8px",borderRadius:8,fontWeight:700,fontSize:12,background:a.status==="absent"?"#fdecea":a.status==="present"?"#e6f4ec":"#fff4d6"}}>{String(a.date).slice(5,10)} {a.status}</span>)}{!(d.attendance||[]).length?<span className="muted">No attendance marked yet.</span>:null}</div></div>
  <div className="sec-head"><span className="sec-ico"><Receipt size={19}/></span><h2>Recent fees</h2></div>
  <div className="card">{(d.fees||[]).map((f:any,i:number)=><div key={i} className="row-item"><span className="small"><b className="num">Rs {Number(f.amount).toLocaleString()}</b> · {f.kind}</span><span className="badge num">{f.month||String(f.date).slice(0,10)}</span></div>)}{!(d.fees||[]).length?<p className="muted">No payments recorded yet.</p>:null}</div>
  {(d.diary||[]).length?<><div className="sec-head"><span className="sec-ico gold"><NotebookPen size={19}/></span><h2>Diary</h2></div>
  <div className="card">{(d.diary||[]).map((x:any,i:number)=><div key={i} className="row-item"><span className="small"><b>{x.title}</b> — {x.body}</span></div>)}</div></>:null}
  </>:null}
 </div>;
}
