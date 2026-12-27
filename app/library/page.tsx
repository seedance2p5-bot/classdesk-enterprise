"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Gate from "@/components/Gate";
import Shell from "@/components/Shell";
import { useApp, audit } from "@/lib/store";
import { fetchAll } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { Modal, Field, PageHeader, AddBtn, FAB, EmptyState, SkeletonCards, SkeletonHero, Avatar, IconAction, useToast, Drawer } from "@/components/ui";
import { BookOpen, BookMarked, TriangleAlert, NotebookPen, SquarePlus, CheckCheck, CircleAlert, Search, Eye } from "lucide-react";

export default function Library() {
  const { profile, scopeOrg, ownerId, canWrite } = useApp();
  const toast = useToast();
  const [d, setD] = useState<any>(null);
  const [q, setQ] = useState("");
  const [bf, setBf] = useState<any>({ title: "", author: "", copies: 1 });
  const [sel, setSel] = useState<any>({ book_id: "", student_id: "" });
  const [bookOpen, setBookOpen] = useState(false); const [issueOpen, setIssueOpen] = useState(false); const [drawerBook, setDrawerBook] = useState<any>(null);
  const [busy, setBusy] = useState(false); const [berr, setBerr] = useState(""); const [ierr, setIerr] = useState("");

  const load = () => fetchAll(scopeOrg(), ownerId(), profile).then(setD);
  useEffect(() => { if (profile) load(); }, [profile]); // eslint-disable-line

  async function addBook(e: any) {
    e.preventDefault(); setBerr("");
    if (!bf.title.trim()) { setBerr("Book title is required."); return; }
    setBusy(true);
    const { error } = await supabase.from("library_books").insert({ organization_id: scopeOrg(), owner_id: ownerId(), title: bf.title.trim(), author: bf.author, copies: Number(bf.copies) || 0 });
    setBusy(false);
    if (error) { setBerr(error.message); toast.error("Could not add book", error.message); return; }
    await audit(profile, scopeOrg(), "book_added", "library", bf.title);
    toast.success("Book added to catalogue", bf.title);
    setBf({ title: "", author: "", copies: 1 }); setBookOpen(false); load();
  }
  async function issue(e: any) {
    e.preventDefault(); setIerr("");
    if (!sel.book_id || !sel.student_id) { setIerr("Choose a book and a student."); return; }
    setBusy(true);
    const { error } = await supabase.from("library_issues").insert({ organization_id: scopeOrg(), owner_id: ownerId(), book_id: sel.book_id, student_id: sel.student_id });
    setBusy(false);
    if (error) { setIerr(error.message); toast.error("Could not issue book", error.message); return; }
    await audit(profile, scopeOrg(), "book_issued", "library", sel.book_id);
    const bk = d.books.find((b: any) => b.id === sel.book_id); const st = d.students.find((s: any) => s.id === sel.student_id);
    toast.success("Book issued", `${bk?.title || "Book"} → ${st?.full_name || "student"}`);
    setSel({ book_id: "", student_id: "" }); setIssueOpen(false); load();
  }
  async function ret(id: string) {
    const { error } = await supabase.from("library_issues").update({ returned_at: new Date().toISOString() }).eq("id", id);
    if (error) { toast.error("Could not return book", error.message); return; }
    toast.success("Book returned"); load();
  }

  if (!d) return <Gate roles={["library", "principal", "teacher"]}><Shell title="Library"><SkeletonHero /><SkeletonCards count={4} /></Shell></Gate>;
  const open = d.issues.filter((i: any) => !i.returned_at);
  const overdue = open.filter((i: any) => (Date.now() - new Date(i.issued_at).getTime()) > 14 * 864e5);
  const totalCopies = d.books.reduce((a: number, b: any) => a + Number(b.copies || 0), 0);
  const availOf = (b: any) => Math.max(0, Number(b.copies || 0) - open.filter((i: any) => i.book_id === b.id).length);
  const bookName = (id: string) => d.books.find((b: any) => b.id === id)?.title || "Book";
  const stuName = (id: string) => d.students.find((s: any) => s.id === id)?.full_name;
  const filtered = d.books.filter((b: any) => !q || `${b.title} ${b.author || ""}`.toLowerCase().includes(q.toLowerCase()));
  const openBook = () => { setBerr(""); setBookOpen(true); };
  const openIssue = (bookId = "") => { setIerr(""); setSel({ book_id: bookId, student_id: "" }); setIssueOpen(true); };

  return <Gate roles={["library", "principal", "teacher"]}><Shell title="Library" sub="Books, issue/return. Overdue = out more than 14 days.">
    <PageHeader icon={BookOpen} title="Library" sub="Catalogue, issue and return — overdue flags itself after 14 days."
      stats={[
        { icon: BookOpen, label: "Titles", value: d.books.length, sub: `${totalCopies} copies total` },
        { icon: NotebookPen, label: "Out now", value: open.length, sub: "books issued" },
        { icon: TriangleAlert, label: "Overdue", value: overdue.length, sub: "out over 14 days" },
      ]}
      actions={canWrite ? <><AddBtn onClick={openBook}>Add book</AddBtn><button className="btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.45)", background: "rgba(255,255,255,.08)" }} onClick={() => openIssue()}><NotebookPen size={16} /> Issue book</button></> : null} />

    {overdue.length ? <div className="msgbar err" style={{ alignItems: "flex-start" }}><TriangleAlert size={18} /><span><b>Overdue ({overdue.length}):</b>{overdue.map((i: any) => <span key={i.id} style={{ display: "block" }}>{bookName(i.book_id)} — {stuName(i.student_id) ? <Link className="linkname" href={`/students/${i.student_id}`}>{stuName(i.student_id)}</Link> : ""}</span>)}</span></div> : null}

    <div className="sec-head"><span className="sec-ico"><BookOpen size={19} /></span><h2 style={{ margin: 0 }}>Catalogue</h2><span className="sp" />
      <span className="search-wrap" style={{ maxWidth: 240 }}><Search size={15} /><input className="inp" placeholder="Search title/author…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search books" /></span>
      <span className="badge">{open.length} out</span></div>

    {!d.books.length ? <EmptyState icon={BookOpen} title="No books yet" text="Add the first book to the catalogue — copies available track themselves." actionLabel={canWrite ? "Add book" : undefined} onAction={openBook} />
      : !filtered.length ? <EmptyState icon={Search} title="No book matches" text="Try another title or author." actionLabel="Clear search" onAction={() => setQ("")} />
      : <div className="grid g3">
        {filtered.map((b: any, i: number) => { const av = availOf(b); return (
          <div key={b.id} className="entity-card ui-in" style={{ animationDelay: `${Math.min(i * 45, 400)}ms` }}>
            <span className="ec-avatar" style={{ width: 46, height: 46, fontSize: 19, background: "linear-gradient(135deg,#0b5750,#06302b)", borderRadius: 13 }}><BookMarked size={22} /></span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="ec-title">{b.title}</span>
              <span className="ec-meta">{b.author || "Unknown author"}</span>
              <span className="ec-badges"><span className={`badge num ${av === 0 ? "bad" : av <= 1 ? "warn" : "ok"}`}>{av} of {b.copies} available</span></span>
            </span>
            <IconAction onClick={() => setDrawerBook(b)} label={`Details “${b.title}”`} icon={Eye} />{canWrite && av > 0 ? <IconAction onClick={() => openIssue(b.id)} label={`Issue “${b.title}”`} icon={NotebookPen} /> : null}
          </div>); })}
      </div>}

    <div className="sec-head"><span className="sec-ico gold"><NotebookPen size={19} /></span><h2 style={{ margin: 0 }}>Open issues</h2></div>
    {!open.length ? <EmptyState icon={NotebookPen} title="Nothing out right now" text="Issued books appear here until returned." />
      : <div className="card" style={{ padding: 6 }}>{open.map((i: any) => { const od = (Date.now() - new Date(i.issued_at).getTime()) > 14 * 864e5; return (
        <div key={i.id} className="row-item">
          <span className="row" style={{ gap: 9, minWidth: 0 }}><Avatar name={stuName(i.student_id) || "?"} size={36} /><span><b>{bookName(i.book_id)}</b> <span className="muted small">→</span> {stuName(i.student_id) ? <Link className="linkname" href={`/students/${i.student_id}`}>{stuName(i.student_id)}</Link> : "Student"} <span className={`badge num ${od ? "bad" : ""}`}>{String(i.issued_at).slice(0, 10)}{od ? " · overdue" : ""}</span></span></span>
          {canWrite ? <button className="btn small" onClick={() => ret(i.id)}><CheckCheck size={14} /> Return</button> : null}
        </div>); })}</div>}

    {canWrite ? <FAB onClick={openBook} label="Add book" icon={SquarePlus} /> : null}

    <Modal open={bookOpen} onClose={() => setBookOpen(false)} title="Add book" sub="Copies available update automatically as books go out and come back." icon={SquarePlus} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setBookOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={addBook} disabled={busy}><SquarePlus size={17} />{busy ? "Adding…" : "Add book"}</button></>}>
      {berr ? <div className="msgbar err"><CircleAlert size={17} /><span>{berr}</span></div> : null}
      <form onSubmit={addBook}>
        <Field label="Title" icon={BookOpen} required><input className="inp" required autoFocus value={bf.title} onChange={(e) => setBf({ ...bf, title: e.target.value })} placeholder="e.g. Physics XI — Punjab Board" /></Field>
        <div className="grid g2" style={{ gap: 12 }}>
          <Field label="Author"><input className="inp" value={bf.author} onChange={(e) => setBf({ ...bf, author: e.target.value })} placeholder="Optional" /></Field>
          <Field label="Copies" icon={BookMarked}><input className="inp" type="number" min="0" value={bf.copies} onChange={(e) => setBf({ ...bf, copies: e.target.value })} /></Field>
        </div>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>

    <Modal open={issueOpen} onClose={() => setIssueOpen(false)} title="Issue book" sub="Due back in 14 days — overdue flags in red." icon={NotebookPen} locked={busy}
      footer={<><button className="btn ghost" onClick={() => setIssueOpen(false)} disabled={busy}>Cancel</button><span style={{ flex: 1 }} /><button className="btn gold" onClick={issue} disabled={busy}><NotebookPen size={17} />{busy ? "Issuing…" : "Issue book"}</button></>}>
      {ierr ? <div className="msgbar err"><CircleAlert size={17} /><span>{ierr}</span></div> : null}
      <form onSubmit={issue}>
        <Field label="Book" icon={BookMarked} required><select className="inp" required value={sel.book_id} onChange={(e) => setSel({ ...sel, book_id: e.target.value })}><option value="">Choose…</option>{d.books.map((b: any) => <option key={b.id} value={b.id}>{b.title} ({availOf(b)} available)</option>)}</select></Field>
        <Field label="Student" required hint={sel.student_id ? `Issuing to ${stuName(sel.student_id)}` : undefined}><select className="inp" required value={sel.student_id} onChange={(e) => setSel({ ...sel, student_id: e.target.value })}><option value="">Choose…</option>{d.students.map((s: any) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></Field>
        <button type="submit" style={{ display: "none" }} aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  
    <Drawer open={!!drawerBook} onClose={() => setDrawerBook(null)} title={drawerBook?.title || ""} sub={drawerBook ? `${drawerBook.author || "Unknown author"}` : undefined} icon={BookOpen}
      footer={<>{drawerBook && canWrite ? <button className="btn gold" onClick={() => { setDrawerBook(null); openIssue(drawerBook.id); }}><NotebookPen size={15} /> Issue this book</button> : null}<span style={{ flex: 1 }} /><button className="btn ghost" onClick={() => setDrawerBook(null)}>Close</button></>}>
      {drawerBook ? (() => { const outs = (d.issues || []).filter((x: any) => x.book_id === drawerBook.id && !x.returned_at); const av2 = Math.max(0, Number(drawerBook.copies) - outs.length); return <div>
        <div className="grid g3">
          <div><div className="small muted">Copies</div><b className="num">{drawerBook.copies}</b></div>
          <div><div className="small muted">Available</div><b className="num">{av2}</b></div>
          <div><div className="small muted">Out now</div><b className="num">{outs.length}</b></div>
        </div>
        <div className="card-title" style={{ marginTop: 16 }}><NotebookPen size={17} /> Currently out</div>
        {outs.length ? outs.map((x: any) => { const od = (Date.now() - new Date(x.issued_at).getTime()) > 14 * 864e5; const stu = d.students.find((s: any) => s.id === x.student_id); return (
          <div key={x.id} className="row-item"><span className="small"><b>{stu ? <Link className="linkname" href={`/students/${stu.id}`}>{stu.full_name}</Link> : "Student"}</b> <span className="muted num">since {String(x.issued_at).slice(0, 10)}</span> {od ? <span className="badge bad">overdue</span> : <span className="badge num">{Math.max(0, 14 - Math.floor((Date.now() - new Date(x.issued_at).getTime()) / 864e5))}d left</span>}</span>{canWrite ? <button className="btn small" onClick={() => ret(x.id)}><CheckCheck size={14} /> Return</button> : null}</div>); })
          : <p className="muted small">Every copy is on the shelf.</p>}
      </div>; })() : null}
    </Drawer>
</Shell></Gate>;
}
