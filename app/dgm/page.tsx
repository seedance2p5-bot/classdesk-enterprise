"use client";
import { useEffect, useState } from "react";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { fmtRs } from "@/lib/data";
import { PageHeader, EntityCard, EmptyState, SkeletonCards, SkeletonHero } from "@/components/ui";
import { Building2, Wallet, Percent, ShieldCheck, Eye } from "lucide-react";

export default function Dgm() {
  const { profile } = useApp();
  const [orgs, setOrgs] = useState<any[]>([]); const [fees, setFees] = useState<any[]>([]); const [loaded, setLoaded] = useState(false);
  useEffect(() => { if (profile) { Promise.all([supabase.from("organizations").select("*").order("name"), supabase.from("fee_transactions").select("amount,created_at")]).then(([o, f]) => { setOrgs(o.data || []); setFees(f.data || []); setLoaded(true); }); } }, [profile]); // eslint-disable-line
  const month = new Date().toISOString().slice(0, 7);
  const coll = fees.filter((f) => String(f.created_at).slice(0, 7) === month).reduce((a, f) => a + Number(f.amount), 0);
  const share = Math.round(coll * Number(profile?.dgm_share_pct || 0) / 100);
  const statusTone = (s: string) => /paid/i.test(s || "") ? "ok" : /trial/i.test(s || "") ? "warn" : "";
  return <Gate roles={["sub_super_admin"]}><Shell title="DGM home — view only" sub="Clients, trial/paid, collection, your share. No edit buttons exist for you.">
    <PageHeader icon={Eye} title="DGM home" sub="View-only by design — clients, collection and your share. Nothing here can be changed."
      stats={[
        { icon: Building2, label: "Clients", value: orgs.length, sub: "organisations" },
        { icon: Wallet, label: "Collection", value: fmtRs(coll), sub: month },
        { icon: Percent, label: "Your share", value: fmtRs(share), sub: `${profile?.dgm_share_pct || 0}% of collection` },
      ]} />
    <div className="sec-head"><span className="sec-ico"><Building2 size={19} /></span><h2 style={{ margin: 0 }}>Client organisations</h2></div>
    {!loaded ? <><SkeletonHero /><SkeletonCards count={4} /></>
      : !orgs.length ? <EmptyState icon={Building2} title="No clients yet" text="Organisations will appear here once created." />
      : <div className="grid g3">{orgs.map((o, i) => (
        <EntityCard key={o.id} name={o.name} index={i} title={o.name}
          meta={<>{o.org_type || "—"}{o.city ? ` · ${o.city}` : ""}</>}
          badges={<><span className={`badge ${statusTone(o.status)}`}>{o.status || "—"}</span>{o.is_sample ? <span className="badge gold">SAMPLE</span> : null}</>}
          stats={[{ label: "Trial end", value: o.trial_end || "—" }, { label: "Paid until", value: o.paid_until || "—" }]} />
      ))}</div>}
    <div className="msgbar info" style={{ marginTop: 16 }}><ShieldCheck size={18} /><span>Enforced twice: this page has no write controls, and the database rejects writes for role sub_super_admin (can_write()). Students, marks and audit are not visible to you.</span></div>
  </Shell></Gate>;
}
