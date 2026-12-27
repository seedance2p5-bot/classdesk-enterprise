"use client";
import { useEffect, useMemo, useState } from "react";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { PageHeader, Toolbar, EmptyState, Avatar } from "@/components/ui";
import { ScrollText, Users, Clock3, CircleAlert, ShieldCheck, Search } from "lucide-react";

export default function Audit() {
  const { profile, scopeOrg } = useApp();
  const [rows, setRows] = useState<any[]>([]); const [msg, setMsg] = useState(""); const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  useEffect(() => { if (profile) { (async () => { const oid = scopeOrg(); let query = supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(200); if (oid) query = query.eq("organization_id", oid); const { data, error } = await query; if (error) setMsg("Audit not available for your role/permission: " + error.message); setRows(data || []); setLoading(false); })(); } }, [profile]); // eslint-disable-line
  const actors = useMemo(() => new Set(rows.map((r: any) => r.actor_name).filter(Boolean)).size, [rows]);
  const visible = q ? rows.filter((r: any) => `${r.actor_name} ${r.action} ${r.entity} ${r.detail}`.toLowerCase().includes(q.toLowerCase())) : rows;
  return <Gate><Shell title="Activity / audit log" sub="You see only people below you (if permission assigned). Never people above you. Super Admin private viewing is never listed here for anyone.">
    <PageHeader icon={ScrollText} title="Activity log" sub="Every action by people below your level — Super Admin private viewing is never listed."
      stats={[
        { icon: ScrollText, label: "Entries shown", value: rows.length, sub: "latest 200" },
        { icon: Users, label: "People", value: actors, sub: "who acted below you" },
        { icon: Clock3, label: "Last activity", value: rows[0] ? String(rows[0].created_at).slice(0, 16).replace("T", " · ") : "—", sub: "most recent entry" },
      ]} />
    {msg ? <div className="msgbar err ui-in"><CircleAlert size={18} /><span>{msg} — ask Super Admin / Principal to assign the “audit_below” permission to your profile.</span></div> : null}
    <Toolbar>
      <div className="search-wrap"><Search size={16} /><input className="inp" placeholder="Search who, action or detail…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <span className="badge"><ShieldCheck size={13} /> below-you only</span>
    </Toolbar>
    {loading ? <div className="card"><div className="skel skel-line" style={{ width: "55%" }} /><div className="skel skel-line" style={{ width: "80%" }} /><div className="skel skel-line" style={{ width: "65%" }} /><div className="skel skel-line" style={{ width: "72%" }} /></div>
      : !visible.length ? (rows.length ? <EmptyState icon={Search} title={`Nothing matches “${q}”`} text="Try a different name, action or detail." /> : <EmptyState icon={ScrollText} title="No entries below you yet" text="Actions by people under your level will appear here. Super Admin private viewing is never listed." />)
      : <div className="card" style={{ overflowX: "auto", padding: 6 }}><table className="responsive"><thead><tr><th>When</th><th>Who</th><th>Role (level)</th><th>Action</th><th>Detail</th></tr></thead><tbody>{visible.map((r: any, i: number) => (
        <tr key={r.id} className={i < 12 ? "row-in" : undefined} style={i < 12 ? { animationDelay: `${i * 30}ms` } : undefined}>
          <td data-label="When" className="small num">{String(r.created_at).slice(0, 16).replace("T", " ")}</td>
          <td data-label="Who"><span className="row" style={{ gap: 8, flexWrap: "nowrap" }}><Avatar name={r.actor_name || "?"} size={26} /><b>{r.actor_name}</b></span></td>
          <td data-label="Role (level)">{r.actor_role} ({r.actor_level})</td>
          <td data-label="Action"><span className="badge">{r.action}</span> {r.entity}</td>
          <td data-label="Detail" className="small">{r.detail}</td>
        </tr>))}</tbody></table></div>}
  </Shell></Gate>;
}
