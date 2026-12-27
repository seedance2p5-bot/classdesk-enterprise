"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Profile } from "./roles";
type Ctx={user:any;profile:Profile|null;org:any;effectiveOrgId:string|null;setEffectiveOrgId:(v:string|null)=>void;viewRole:string|null;setViewRole:(v:string|null)=>void;loading:boolean;scopeOrg:()=>string|null;ownerId:()=>string|null;canWrite:boolean;refreshOrg:()=>Promise<void>};
const C=createContext<Ctx>(null as any);
export const useApp=()=>useContext(C);
export function Provider({children}:{children:React.ReactNode}){
 const [user,setUser]=useState<any>(null); const [profile,setProfile]=useState<Profile|null>(null); const [org,setOrg]=useState<any>(null);
 const [effectiveOrgId,setEffectiveOrgIdState]=useState<string|null>(()=>{try{return sessionStorage.getItem("cd_eff_org")}catch{return null}});
 const [viewRole,setViewRoleState]=useState<string|null>(()=>{try{return sessionStorage.getItem("cd_view_role")}catch{return null}});
 const [loading,setLoading]=useState(true);
 const setEffectiveOrgId=(v:string|null)=>{setEffectiveOrgIdState(v); try{v?sessionStorage.setItem("cd_eff_org",v):sessionStorage.removeItem("cd_eff_org")}catch{}};
 const setViewRole=(v:string|null)=>{setViewRoleState(v); try{v?sessionStorage.setItem("cd_view_role",v):sessionStorage.removeItem("cd_view_role")}catch{}};
 async function loadProfile(u:any){ if(!u){setProfile(null);setOrg(null);setLoading(false);return;}
   const {data}=await supabase.from("profiles").select("*").eq("id",u.id).single();
   if(data){setProfile(data as Profile); if(data.organization_id){const {data:o}=await supabase.from("organizations").select("*").eq("id",effectiveOrgId||data.organization_id).single(); setOrg(o||null);} }
   setLoading(false); }
 const refreshOrg=async()=>{ const oid=effectiveOrgId||profile?.organization_id; if(oid){const {data}=await supabase.from("organizations").select("*").eq("id",oid).single(); setOrg(data||null);} };
 useEffect(()=>{ supabase.auth.getSession().then(({data})=>{setUser(data.session?.user||null); loadProfile(data.session?.user||null);}); const {data:l}=supabase.auth.onAuthStateChange((_e,s)=>{setUser(s?.user||null); loadProfile(s?.user||null);}); return ()=>l.subscription.unsubscribe(); },[]);
 useEffect(()=>{ refreshOrg(); },[effectiveOrgId]);
 const isSuper=profile?.role==="super_admin";
 const scopeOrg=()=>{ if(isSuper && effectiveOrgId) return effectiveOrgId; return profile?.organization_id||null; };
 const ownerId=()=> (profile?.role==="solo_teacher" ? profile.id : null);
 const canWrite = profile?.role!=="sub_super_admin";
 return <C.Provider value={{user,profile,org,effectiveOrgId,setEffectiveOrgId,viewRole,setViewRole,loading,scopeOrg,ownerId,canWrite,refreshOrg}}>{children}</C.Provider>;
}
export async function audit(profile:Profile|null, orgId:string|null, action:string, entity="", detail=""){
 // Super Admin private view-switching is NEVER written to audit (Step 22). Normal actions by super are level 100, invisible below.
 if(!profile || profile.role==="sub_super_admin") return;
 try{ await supabase.from("audit_log").insert({organization_id:orgId,actor_id:profile.id,actor_name:profile.full_name,actor_role:profile.role,actor_level:profile.level,action,entity,detail}); }catch{}
}
