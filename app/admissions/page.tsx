"use client";
import { useEffect, useState } from "react";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { Modal, Field, PageHeader, AddBtn, FAB, EmptyState, SkeletonCards, SkeletonHero, Avatar, useToast } from "@/components/ui";
import { UserPlus, ListChecks, Inbox, FlaskConical, GraduationCap, Phone, CircleAlert, Search } from "lucide-react";

export default function Admissions() {
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [f, setF] = useState<any>({ name: "", phone: "", subject: "Class enquiry" });
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [ferr, setFerr] = useState("");

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then(setD);
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  async function add(e: any) {
    e.preventDefault(); setFerr("");
    if (!f.name.trim()) { setFerr("Name is required."); return; }
    setBusy(true);
    const { error } = await supabase.from("applicants").insert({ organization_id: scopeOrg(), owner_id: ownerId(), name: f.name.trim(), phone: f.phone, subject: f.subject, status: "enquiry" });
    setBusy(false);
    if (error) { setFerr(error.message); toast.error("Could not save enquiry", error.message); return; }
    await audit(profile, scopeOrg(), "admission_enquiry", "admissions", f.name);
    toast.success("Enquiry saved", f.name);
    setF({ name: "", phone: "", subject: "Class enquiry" }); setOpen(false); load();
  }
  async function move(x: any, status: string) {
    const { error } = await supabase.from("applicants").update({ status }).eq("id", x.id);
    if (error) { toast.error("Could not update", error.message); return; }
    if (status === "admitted") {
      const { error: sErr } = await supabase.from("students").insert({ organization_id: scopeOrg(), owner_id: ownerId(), full_name: x.name, parent_whatsapp: x.phone, monthly_fee: 3000, is_sample: true, is_active: true });
      if (sErr) { toast.error("Marked admitted, but student record failed", sErr.message); load(); return; }
      await audit(profile, scopeOrg(), "student_admitted", "student", x.name);
      toast.success("Admitted — student record created", x.name);
    } else toast.success("Moved to trial class", x.name);
    load();
  }

  if (!d) return <Gate roles={["reception", "principal"]}><Shell title="Admissions"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const cnt = (s: string) => d.applicants.filter((x: any) => x.status === s).length;
  const statusBadge = (s: string) => s === "admitted" ? "badge ok" : s === "trial" ? "badge gold" : "badge warn";
  const list = d.applicants.filter((x: any) => !q || `${x.name} ${x.phone || ""} ${x.subject || ""}`.toLowerCase().includes(q.toLowerCase()));
  const openAdd = () => { setFerr(""); setOpen(true); };

  return <Gate roles={["reception", "principal"]}><Shell title="Admissions" sub="Enquiry → trial class → admission → student record.">
    <PageHeader icon={Inbox} title="Admissions" sub="Every enquiry in one pipeline — trial, then one tap to a real student record."
      stats={[
        { icon: Inbox, label: "Enquiries", value: d.applicants.length, sub: "total pipeline" },
        { icon: FlaskConical, label: "Trial class", value: cnt("trial"), sub: "in trial" },
        { icon: GraduationCap, label: "Admitted", value: cnt("admitted"), sub: "became students" },
      ]}
      actions={canWrite ? <AddBtn onClick={openAdd}>New enquiry</AddBtn> : null} />

    <div className="sec-head"><span className="sec-ico"><ListChecks size={19} /></span><h2 style={{ margin: 0 }}>Pipeline</h2><span className="sp" />
      <span className="search-wrap" style={{ maxWidth: 240 }}><Search size={15} /><input className="inp" placeholder="Search name/phone…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search enquiries" /></span></div>

    {!d.applicants.length ? <EmptyState icon={Inbox} title="No enquiries yet" text="New enquiries you save appear in this pipeline instantly." actionLabel={canWrite ? "New enquiry" : undefined} onAction={openAdd} />
      : !list.length ? <EmptyState icon={Search} title="No enquiry matches" text="Try a different name or phone." actionLabel="Clear search" onAction={() => setQ("")} />
      : <div className="grid g3">
        {list.map((x: any, i: number) => (
          <div key={x.id} className="entity-card ui-in" style={{ animationDelay: `${Math.min(i * 45, 400)}ms` }}>
            <Avatar name={x.name} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="ec-title">{x.name}</span>
              <span className="ec-meta">{x.subject || "—"}{x.phone ? ` · ${x.phone}` : ""}</span>
              <span className="ec-badges"><span className={statusBadge(x.status)}>{x.status}</span></span>
            </span>
            <span className="ec-side">
              {x.status !== "trial" && x.status !== "admitted" ? <button className="btn small ghost" onClick={() => move(x, "trial")}><FlaskConical size={14} /> Trial</button> : null}
              {x.status !== "admitted" ? <button className="btn small gold" onClick={() => move(x, "admitted")}><GraduationCap size={14} /> Admit</button> : <span className="badge ok">student created</span>}
            </span>
          </div>
        ))}
      </div>}

    {canWrite ? <FAB onClick={openAdd} label="New enquiry" icon={UserPlus} /> : null}

    <Modal open={open} onClose={() => setOpen(false)} title="New enquiry" sub="Saved to the pipeline — move to trial or admit anytime." icon={UserPlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={add} disabled={busy}><UserPlus size={17} />{busy ? "Saving…" : "Save enquiry"}</button></>}>
      {ferr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ferr}</span></div> : null}
      <form onSubmit={add}>
        <Field label="Parent / student name" icon={UserPlus} required><input className="inp" required autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Ahmad Raza" /></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Phone / WhatsApp" icon={Phone}><input className="inp" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="0300 1234567" /></Field>
          <Field label="Class asked"><input className="inp" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} placeholder="e.g. Inter Part 1" /></Field>
        </div>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  </Shell></Gate>;
}
