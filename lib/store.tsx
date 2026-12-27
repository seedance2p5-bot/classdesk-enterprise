"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Profile } from "./roles";
import { resolveCan, resolveGrantable, type GrantRow, type RightRow } from "./perms";
type Ctx={user:any;profile:Profile|null;org:any;effectiveOrgId:string|null;setEffectiveOrgId:(v:string|null)=>void;viewRole:string|null;setViewRole:(v:string|null)=>void;loading:boolean;scopeOrg:()=>string|null;ownerId:()=>string|null;canWrite:boolean;refreshOrg:()=>Promise<void>;can:(m:string,a?:string,s?:string)=>boolean;grantable:(m:string,a:string,s?:string,targetRole?:string|null)=>boolean;grants:GrantRow[];rights:RightRow[];permsLoaded:boolean};
const C=createContext<Ctx>(null as any);
export const useApp=()=>useContext(C);
export function Provider({children}:{children:React.ReactNode}){
 const [user,setUser]=useState<any>(null); const [profile,setProfile]=useState<Profile|null>(null); const [org,setOrg]=useState<any>(null);
 const [effectiveOrgId,setEffectiveOrgIdState]=useState<string|null>(()=>{try{return sessionStorage.getItem("cd_eff_org")}catch{return null}});
 const [viewRole,setViewRoleState]=useState<string|null>(()=>{try{return sessionStorage.getItem("cd_view_role")}catch{return null}});
 const [loading,setLoading]=useState(true);
 const [grants,setGrants]=useState<GrantRow[]>([]); const [rights,setRights]=useState<RightRow[]>([]); const [permsLoaded,setPermsLoaded]=useState(false);
 const setEffectiveOrgId=(v:string|null)=>{setEffectiveOrgIdState(v); try{v?sessionStorage.setItem("cd_eff_org",v):sessionStorage.removeItem("cd_eff_org")}catch{}};
 const setViewRole=(v:string|null)=>{setViewRoleState(v); try{v?sessionStorage.setItem("cd_view_role",v):sessionStorage.removeItem("cd_view_role")}catch{}};
 async function loadPerms(p:any){ setPermsLoaded(false);
   try{
     const orgIds=[null, p.organization_id].filter(Boolean);
     let gq=supabase.from("perm_grants").select("*").limit(5000);
     if(p.role!=="super_admin") gq=gq.in("organization_id", orgIds);
     const [g,r]=await Promise.all([gq, supabase.from("perm_grant_rights").select("*").limit(2000)]);
     setGrants((g.data||[]) as GrantRow[]); setRights((r.data||[]) as RightRow[]);
   }catch{ setGrants([]); setRights([]); }
   setPermsLoaded(true); }
 async function loadProfile(u:any){ if(!u){setProfile(null);setOrg(null);setGrants([]);setRights([]);setPermsLoaded(false);setLoading(false);return;}
   const {data}=await supabase.from("profiles").select("*").eq("id",u.id).single();
   if(data){setProfile(data as Profile); if(data.organization_id){const {data:o}=await supabase.from("organizations").select("*").eq("id",effectiveOrgId||data.organization_id).single(); setOrg(o||null);} await loadPerms(data); }
   setLoading(false); }
 const refreshOrg=async()=>{ const oid=effectiveOrgId||profile?.organization_id; if(oid){const {data}=await supabase.from("organizations").select("*").eq("id",oid).single(); setOrg(data||null);} };
 useEffect(()=>{ supabase.auth.getSession().then(({data})=>{setUser(data.session?.user||null); loadProfile(data.session?.user||null);}); const {data:l}=supabase.auth.onAuthStateChange((_e,s)=>{setUser(s?.user||null); loadProfile(s?.user||null);}); return ()=>l.subscription.unsubscribe(); },[]);
 useEffect(()=>{ refreshOrg(); },[effectiveOrgId]);
 const isSuper=profile?.role==="super_admin";
 const scopeOrg=()=>{ if(isSuper && effectiveOrgId) return effectiveOrgId; return profile?.organization_id||null; };
 const ownerId=()=> (profile?.role==="solo_teacher" ? profile.id : null);
 const canWrite = profile?.role!=="sub_super_admin";
 const effRole = (isSuper && viewRole) ? viewRole : profile?.role;
 const who = { userId: (isSuper && viewRole) ? null : profile?.id, role: effRole, deptId: (isSuper && viewRole) ? null : (profile as any)?.department_id, orgId: (isSuper && effectiveOrgId) ? effectiveOrgId : profile?.organization_id || null };
 const can = (m:string,a="view",s="own") => { if(!profile) return false; if(isSuper && !viewRole) return true; return resolveCan(grants, who, m, a, s); }; // default 'own' = holds at ANY scope
 const grantable = (m:string,a:string,s="org",targetRole?:string|null) => resolveGrantable(rights, grants, { ...who, role: profile?.role, userId: profile?.id, deptId: (profile as any)?.department_id, orgId: profile?.organization_id || null, isSuper }, m, a, s, targetRole);
 return <C.Provider value={{user,profile,org,effectiveOrgId,setEffectiveOrgId,viewRole,setViewRole,loading,scopeOrg,ownerId,canWrite,refreshOrg,can,grantable,grants,rights,permsLoaded}}>{children}</C.Provider>;
}
export async function audit(profile:Profile|null, orgId:string|null, action:string, entity="", detail=""){
 // Super Admin private view-switching is NEVER written to audit (Step 22). Normal actions by super are level 100, invisible below.
 if(!profile || profile.role==="sub_super_admin") return;
 try{ await supabase.from("audit_log").insert({organization_id:orgId,actor_id:profile.id,actor_name:profile.full_name,actor_role:profile.role,actor_level:profile.level,action,entity,detail}); }catch{}
}
