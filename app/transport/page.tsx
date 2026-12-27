"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { Modal, Field, PageHeader, AddBtn, FAB, EmptyState, SkeletonCards, SkeletonHero, IconAction, useToast } from "@/components/ui";
import { Bus, Route, CircleUserRound, Car, Phone, SquarePlus, Link2, CircleAlert } from "lucide-react";

export default function Transport() {
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [f, setF] = useState<any>({ name: "", vehicle: "", driver: "", phone: "" });
  const [assign, setAssign] = useState<any>({ route_id: "", student_id: "" });
  const [routeOpen, setRouteOpen] = useState(false); const [assignOpen, setAssignOpen] = useState(false);
  const [busy, setBusy] = useState(false); const [rerr, setRerr] = useState(""); const [aerr, setAerr] = useState("");

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then(setD);
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  async function add(e: any) {
    e.preventDefault(); setRerr("");
    if (!f.name.trim()) { setRerr("Route name is required."); return; }
    setBusy(true);
    const { error } = await supabase.from("transport_routes").insert({ organization_id: scopeOrg(), owner_id: ownerId(), ...f, name: f.name.trim() });
    setBusy(false);
    if (error) { setRerr(error.message); toast.error("Could not save route", error.message); return; }
    await audit(profile, scopeOrg(), "route_added", "transport", f.name);
    toast.success("Route added", f.name);
    setF({ name: "", vehicle: "", driver: "", phone: "" }); setRouteOpen(false); load();
  }
  async function doAssign(e: any) {
    e.preventDefault(); setAerr("");
    if (!assign.route_id || !assign.student_id) { setAerr("Choose a route and a student."); return; }
    setBusy(true);
    const { error } = await supabase.from("transport_students").insert({ organization_id: scopeOrg(), owner_id: ownerId(), route_id: assign.route_id, student_id: assign.student_id });
    setBusy(false);
    if (error) { setAerr(error.message); toast.error("Could not assign student", error.message); return; }
    const r = d.routes.find((x: any) => x.id === assign.route_id); const s = d.students.find((x: any) => x.id === assign.student_id);
    toast.success("Student assigned", `${s?.full_name || "Student"} → ${r?.name || "route"}`);
    setAssign({ route_id: "", student_id: "" }); setAssignOpen(false); load();
  }

  if (!d) return <Gate roles={["transport", "principal"]}><Shell title="Transport"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const drivers = new Set(d.routes.map((r: any) => r.driver).filter(Boolean)).size;
  const vehicles = new Set(d.routes.map((r: any) => r.vehicle).filter(Boolean)).size;
  const openRoute = () => { setRerr(""); setRouteOpen(true); };
  const openAssign = () => { setAerr(""); setAssignOpen(true); };

  return <Gate roles={["transport", "principal"]}><Shell title="Transport" sub="Routes, vehicles, drivers and students on each route.">
    <PageHeader icon={Bus} title="Transport" sub="Routes, vehicles and drivers — assign students to a route in two taps."
      stats={[
        { icon: Route, label: "Routes", value: d.routes.length, sub: "active routes" },
        { icon: Car, label: "Vehicles", value: vehicles, sub: "in fleet" },
        { icon: CircleUserRound, label: "Drivers", value: drivers, sub: "on routes" },
      ]}
      actions={canWrite ? <><AddBtn onClick={openRoute}>New route</AddBtn><button className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.45)", background: "rgba(255,255,255,.08)" }} onClick={openAssign}><Link2 size={16} /> Assign student</button></> : null} />

    <div className="sec-head"><span className="sec-ico"><Bus size={19} /></span><h2 style={{ margin: 0 }}>Routes</h2></div>
    {!d.routes.length ? <EmptyState icon={Bus} title="No routes yet" text="Add your first route — vehicle, driver and phone in under a minute." actionLabel={canWrite ? "New route" : undefined} onAction={openRoute} />
      : <div className="grid g2">
        {d.routes.map((r: any, i: number) => (
          <div key={r.id} className="entity-card ui-in" style={{ animationDelay: `${Math.min(i * 45, 400)}ms` }}>
            <span className="ec-avatar" style={{ width: 46, height: 46, fontSize: 19, background: "linear-gradient(135deg,#c9a227,#8a6d14)", borderRadius: 13 }}><Bus size={22} /></span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="ec-title">{r.name}</span>
              <span className="ec-meta"><Car size={13} /> {r.vehicle || "vehicle —"} · <CircleUserRound size={13} /> Driver {r.driver || "—"}</span>
              <span className="ec-badges">{r.phone ? <span className="badge num">{r.phone}</span> : <span className="badge warn">no phone</span>}</span>
            </span>
            {r.phone ? <IconAction external href={`tel:${r.phone}`} label={`Call driver ${r.driver || ""}`} icon={Phone} /> : null}
          </div>
        ))}
      </div>}

    {canWrite ? <FAB onClick={openRoute} label="New route" icon={SquarePlus} /> : null}

    <Modal open={routeOpen} onClose={() => setRouteOpen(false)} title="New route" sub="Vehicle, driver and phone — students attach after." icon={SquarePlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setRouteOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={add} disabled={busy}><SquarePlus size={17} />{busy ? "Saving…" : "Save route"}</button></>}>
      {rerr ? <div className="msgbar err"><CircleAlert size={17} /><span>{rerr}</span></div> : null}
      <form onSubmit={add}>
        <Field label="Route name" icon={Route} required><input className="inp" required autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Route A — Gulberg" /></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Vehicle" icon={Car}><input className="inp" value={f.vehicle} onChange={(e) => setF({ ...f, vehicle: e.target.value })} placeholder="VAN-102" /></Field>
          <Field label="Driver" icon={CircleUserRound}><input className="inp" value={f.driver} onChange={(e) => setF({ ...f, driver: e.target.value })} placeholder="Driver name" /></Field>
        </div>
        <Field label="Phone" icon={Phone}><input className="inp" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="0300 9876543" /></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign student to route" sub="The student starts riding this route from today." icon={Link2} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setAssignOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={doAssign} disabled={busy}><Link2 size={17} />{busy ? "Assigning…" : "Assign student"}</button></>}>
      {aerr ? <div className="msgbar err"><CircleAlert size={17} /><span>{aerr}</span></div> : null}
      <form onSubmit={doAssign}>
        <Field label="Route" icon={Route} required><select className="inp" required value={assign.route_id} onChange={(e) => setAssign({ ...assign, route_id: e.target.value })}><option value="">Choose…</option>{d.routes.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
        <Field label="Student" required hint={assign.student_id ? `Preview: ${d.students.find((s: any) => s.id === assign.student_id)?.full_name}` : undefined}><select className="inp" required value={assign.student_id} onChange={(e) => setAssign({ ...assign, student_id: e.target.value })}><option value="">Choose…</option>{d.students.map((s: any) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  </Shell></Gate>;
}
