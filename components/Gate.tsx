"use client"; import { useEffect } from "react"; import { useRouter } from "next/navigation"; import { useApp } from "@/lib/store";
export default function Gate({children,roles}:{children:React.ReactNode;roles?:string[]}){
 const {user,profile,loading,viewRole}=useApp(); const r=useRouter();
 useEffect(()=>{ if(!loading && !user) r.push("/login"); },[loading,user]);
 if(loading) return <main className="main"><p className="muted">Opening your register…</p></main>;
 if(!user) return <main className="main">Redirecting to login…</main>;
 const role=viewRole||profile?.role;
 if(roles && profile?.role!=="super_admin" && !roles.includes(role||"")) return <main className="main"><div className="card"><h1>Not for this role</h1><p>Your role cannot open this page. Go to <a href="/">Dashboard</a>.</p></div></main>;
 return <>{children}</>;
}
