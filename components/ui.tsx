"use client";
// v3.5 space-level UI system: Modal/BottomSheet, Toast, PageHeader(StatHero), EntityCard,
// Field, ChipSelect, EmptyState, Confirm, Skeleton, FAB, Avatar. Presentation only —
// pages keep their own data logic/RLS payloads.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X, Plus, CircleCheck, CircleAlert, Info, ChevronRight } from "lucide-react";

/* ---------------- Toast ---------------- */
type ToastT = { id: number; type: "ok" | "err" | "info"; title: string; msg?: string };
const ToastCtx = createContext<{ success: (t: string, m?: string) => void; error: (t: string, m?: string) => void; info: (t: string, m?: string) => void }>({
  success() {}, error() {}, info() {},
});
export const useToast = () => useContext(ToastCtx);
let toastSeq = 1;
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<ToastT[]>([]);
  const push = useCallback((type: ToastT["type"], title: string, msg?: string) => {
    const id = toastSeq++;
    setList((l) => [...l.slice(-3), { id, type, title, msg }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4500);
  }, []);
  const api = {
    success: (t: string, m?: string) => push("ok", t, m),
    error: (t: string, m?: string) => push("err", t, m),
    info: (t: string, m?: string) => push("info", t, m),
  };
  return <ToastCtx.Provider value={api}>{children}
    <div className="toast-stack noprint" aria-live="polite">
      {list.map((t) => <div key={t.id} className={`toast ${t.type}`}>
        {t.type === "ok" ? <CircleCheck size={20} /> : t.type === "err" ? <CircleAlert size={20} /> : <Info size={20} />}
        <div style={{ flex: 1, minWidth: 0 }}><b>{t.title}</b>{t.msg ? <div className="small" style={{ opacity: .85 }}>{t.msg}</div> : null}</div>
        <button className="toast-x" aria-label="Dismiss" onClick={() => setList((l) => l.filter((x) => x.id !== t.id))}><X size={15} /></button>
      </div>)}
    </div>
  </ToastCtx.Provider>;
}

/* ---------------- Avatar ---------------- */
const AV_GRADS = [
  "linear-gradient(135deg,#0b5750,#06302b)", "linear-gradient(135deg,#c9a227,#8a6d14)",
  "linear-gradient(135deg,#0e6e63,#08463f)", "linear-gradient(135deg,#a9861d,#6e5410)",
  "linear-gradient(135deg,#14532d,#052e16)",
];
export function avatarHue(name: string) { let h = 0; for (const ch of name || "?") h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % AV_GRADS.length; }
export function initials(name: string) { return (name || "?").replace(/^(SAMPLE|TEST)\s+/i, "").split(/\s+/).filter(Boolean).map((w: string) => w[0]).slice(0, 2).join("").toUpperCase() || "?"; }
export function Avatar({ name, size = 46, fontSize }: { name: string; size?: number; fontSize?: number }) {
  return <span className="ec-avatar" style={{ width: size, height: size, fontSize: fontSize || Math.round(size * 0.38), background: AV_GRADS[avatarHue(name)] }}>{initials(name)}</span>;
}

/* ---------------- Modal / BottomSheet ---------------- */
export function Modal({ open, onClose, title, sub, icon: Icon, children, footer, wide, locked }: {
  open: boolean; onClose: () => void; title: string; sub?: string; icon?: any;
  children: React.ReactNode; footer?: React.ReactNode; wide?: boolean; locked?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    const h = (e: KeyboardEvent) => { if (e.key === "Escape" && !locked) onClose(); };
    window.addEventListener("keydown", h);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", h); };
  }, [open, onClose, locked]);
  if (!open) return null;
  return <div className="modal-backdrop noprint" onClick={() => { if (!locked) onClose(); }}>
    <div className={`modal-box${wide ? " wide" : ""}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
      <div className="modal-grip" aria-hidden="true" />
      <div className="modal-head">
        {Icon ? <span className="sec-ico gold modal-head-ico"><Icon size={19} /></span> : null}
        <div style={{ flex: 1, minWidth: 0 }}><div className="modal-title">{title}</div>{sub ? <div className="small muted">{sub}</div> : null}</div>
        <button className="iconbtn modal-x" aria-label="Close" onClick={() => { if (!locked) onClose(); }}><X size={19} /></button>
      </div>
      <div className="modal-body">{children}</div>
      {footer ? <div className="modal-foot">{footer}</div> : null}
    </div>
  </div>;
}

/* ---------------- Confirm (replaces confirm()) ---------------- */
export function Confirm({ open, onClose, onConfirm, title, body, confirmLabel = "Yes, do it", busy, danger = true }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; body?: string; confirmLabel?: string; busy?: boolean; danger?: boolean;
}) {
  return <Modal open={open} onClose={onClose} title={title} icon={CircleAlert} locked={busy}
    footer={<>
      <button className="btn ghost" onClick={onClose} disabled={busy}>Cancel</button>
      <span style={{ flex: 1 }} />
      <button className={danger ? "btn danger" : "btn"} onClick={onConfirm} disabled={busy}>{busy ? "Working…" : confirmLabel}</button>
    </>}>
    {body ? <p style={{ margin: 0 }}>{body}</p> : null}
  </Modal>;
}

/* ---------------- Field ---------------- */
export function Field({ label, icon: Icon, hint, error, required, children }: {
  label: string; icon?: any; hint?: string; error?: string; required?: boolean; children: React.ReactNode;
}) {
  return <div className="field">
    <label className="field-label">{Icon ? <Icon size={15} /> : null}<span>{label}{required ? <span className="field-req"> *</span> : null}</span></label>
    {children}
    {error ? <div className="field-err">{error}</div> : hint ? <div className="field-hint">{hint}</div> : null}
  </div>;
}
export const inpCls = "inp";

/* ---------------- ChipSelect (segmented chips) ---------------- */
export function ChipSelect({ value, onChange, options, ariaLabel }: {
  value: string; onChange: (v: string) => void; options: { value: string; label: string; icon?: any }[]; ariaLabel?: string;
}) {
  return <div className="chip-select" role="radiogroup" aria-label={ariaLabel || "Choose"}>
    {options.map((o) => { const Ic = o.icon; return <button key={o.value} type="button" role="radio" aria-checked={value === o.value}
      className={`chip-opt${value === o.value ? " on" : ""}`} onClick={() => onChange(o.value)}>{Ic ? <Ic size={15} /> : null}{o.label}</button>; })}
  </div>;
}

/* ---------------- PageHeader (hero band with live stat chips) ---------------- */
export function PageHeader({ icon: Icon, title, sub, stats, actions }: {
  icon: any; title: string; sub?: string;
  stats?: { icon?: any; label: string; value: React.ReactNode; sub?: string }[]; actions?: React.ReactNode;
}) {
  return <div className="page-hero ui-in">
    <div className="ph-top">
      <span className="ph-icon"><Icon size={24} /></span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="ph-title">{title}</div>
        {sub ? <p className="ph-sub">{sub}</p> : null}
      </div>
      {actions ? <div className="ph-actions">{actions}</div> : null}
    </div>
    {stats && stats.length ? <div className="ph-stats">{stats.map((s, i) => { const Ic = s.icon; return <div key={i} className="ph-stat">
      <span className="ph-stat-label">{Ic ? <Ic size={13} /> : null}{s.label}</span>
      <span className="ph-stat-value num">{s.value}</span>
      {s.sub ? <span className="ph-stat-sub">{s.sub}</span> : null}
    </div>; })}</div> : null}
  </div>;
}

/* ---------------- Add button + FAB ---------------- */
export function AddBtn({ onClick, children, icon: Icon = Plus }: { onClick: () => void; children: React.ReactNode; icon?: any }) {
  return <button className="btn gold add-btn noprint" onClick={onClick}><Icon size={18} />{children}</button>;
}
export function FAB({ onClick, label, icon: Icon = Plus }: { onClick: () => void; label: string; icon?: any }) {
  return <button className="fab noprint" onClick={onClick} aria-label={label}><Icon size={24} /><span>{label}</span></button>;
}

/* ---------------- EntityCard ---------------- */
export function EntityCard({ href, name, title, meta, badges, stats, status, actions, index }: {
  href?: string; name: string; title: React.ReactNode; meta?: React.ReactNode; badges?: React.ReactNode;
  stats?: { label: string; value: React.ReactNode; tone?: string }[];
  status?: { label: string; tone?: string }; actions?: React.ReactNode; index?: number;
}) {
  const body = <>
    <Avatar name={name} />
    <span style={{ flex: 1, minWidth: 0 }}>
      <span className="ec-title">{title}</span>
      {meta ? <span className="ec-meta">{meta}</span> : null}
      {badges ? <span className="ec-badges">{badges}</span> : null}
      {stats && stats.length ? <span className="ec-stats">{stats.map((s, i) => <span key={i} className="ec-stat"><span className="ec-stat-v num" style={s.tone === "warn" ? { color: "var(--warn)" } : s.tone === "bad" ? { color: "var(--bad)" } : undefined}>{s.value}</span><span className="ec-stat-l">{s.label}</span></span>)}</span> : null}
    </span>
    <span className="ec-side">
      {status ? <span className={`badge ${status.tone || ""}`}>{status.label}</span> : null}
      {actions ? <span className="ec-actions" onClick={(e) => e.stopPropagation()}>{actions}</span> : null}
      {href ? <ChevronRight size={18} className="ec-chev" /> : null}
    </span>
  </>;
  const style = { animationDelay: `${Math.min((index || 0) * 45, 400)}ms` } as React.CSSProperties;
  return href
    ? <Link href={href} className="entity-card ui-in" style={{ ...style, color: "var(--ink)" }}>{body}</Link>
    : <div className="entity-card ui-in" style={style}>{body}</div>;
}

/* ---------------- EmptyState ---------------- */
export function EmptyState({ icon: Icon, title, text, actionLabel, onAction }: {
  icon: any; title: string; text?: string; actionLabel?: string; onAction?: () => void;
}) {
  return <div className="empty ui-in">
    <span className="e-ico"><Icon size={26} /></span>
    <b>{title}</b>
    {text ? <p style={{ margin: "4px 0 0" }}>{text}</p> : null}
    {actionLabel && onAction ? <button className="btn gold" style={{ marginTop: 14 }} onClick={onAction}><Plus size={17} />{actionLabel}</button> : null}
  </div>;
}

/* ---------------- Skeleton ---------------- */
export function SkeletonCards({ count = 6 }: { count?: number }) {
  return <div className="grid g3" aria-hidden="true">{Array.from({ length: count }).map((_, i) =>
    <div key={i} className="skel-card"><div className="skel-circ" /><div style={{ flex: 1 }}><div className="skel-line" style={{ width: "62%" }} /><div className="skel-line" style={{ width: "84%", height: 10 }} /><div className="skel-line" style={{ width: "40%", height: 10 }} /></div></div>)}</div>;
}
export function SkeletonHero() { return <div className="skel-hero" aria-hidden="true"><div className="skel-line light" style={{ width: 200, height: 20 }} /><div className="skel-line light" style={{ width: 300, height: 12 }} /></div>; }

/* ---------------- Sticky toolbar (search + filters under header) ---------------- */
export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="toolbar-sticky noprint">{children}</div>;
}

/* ---------------- Quick action icon button ---------------- */
export function IconAction({ href, onClick, label, icon: Icon, external }: {
  href?: string; onClick?: () => void; label: string; icon: any; external?: boolean;
}) {
  const inner = <Icon size={17} />;
  const cls = "iconbtn ec-btn";
  if (href) return external
    ? <a className={cls} href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}>{inner}</a>
    : <Link className={cls} href={href} aria-label={label} title={label}>{inner}</Link>;
  return <button className={cls} onClick={onClick} aria-label={label} title={label}>{inner}</button>;
}
export const useNow = () => { const r = useRef(Date.now()); return r.current; };

/* ---------------- Tabs (v3.6 depth) ---------------- */
export function Tabs({ tabs, value, onChange }: {
  tabs: { key: string; label: string; icon?: any; count?: number | null }[];
  value: string; onChange: (k: string) => void;
}) {
  return <div className="tabs-bar noprint" role="tablist">
    {tabs.map((t) => { const Ic = t.icon; return (
      <button key={t.key} role="tab" aria-selected={value === t.key} className={`tab-btn${value === t.key ? " on" : ""}`} onClick={() => onChange(t.key)}>
        {Ic ? <Ic size={16} /> : null}<span>{t.label}</span>
        {t.count !== undefined && t.count !== null ? <span className="tab-count num">{t.count}</span> : null}
      </button>); })}
  </div>;
}

/* ---------------- Detail Drawer (v3.6): slide-over record view ---------------- */
export function Drawer({ open, onClose, title, sub, icon: Icon, children, footer }: {
  open: boolean; onClose: () => void; title: string; sub?: string; icon?: any;
  children: React.ReactNode; footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", h); };
  }, [open, onClose]);
  if (!open) return null;
  return <div className="drawer-backdrop noprint" onClick={onClose}>
    <div className="drawer-box ui-in" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
      <div className="drawer-head">
        {Icon ? <span className="sec-ico gold"><Icon size={19} /></span> : null}
        <div style={{ flex: 1, minWidth: 0 }}><div className="drawer-title">{title}</div>{sub ? <div className="small muted">{sub}</div> : null}</div>
        <button className="iconbtn" aria-label="Close details" onClick={onClose}><X size={19} /></button>
      </div>
      <div className="drawer-body">{children}</div>
      {footer ? <div className="drawer-foot">{footer}</div> : null}
    </div>
  </div>;
}

/* ---------------- Bulk action bar (v3.6) ---------------- */
export function BulkBar({ count, noun = "selected", onClear, children }: {
  count: number; noun?: string; onClear: () => void; children: React.ReactNode;
}) {
  if (!count) return null;
  return <div className="bulk-bar noprint ui-in" role="toolbar" aria-label="Bulk actions">
    <span className="bulk-count"><b className="num">{count}</b> {noun}</span>
    <span className="bulk-actions">{children}</span>
    <button className="btn small ghost bulk-x" onClick={onClear} aria-label="Clear selection"><X size={15} /></button>
  </div>;
}

/* ---------------- Smart insight card (v3.6, reused) ---------------- */
export function InsightCard({ icon: Icon, tone = "teal", title, badge, badgeTone, children, footer, index = 0 }: {
  icon: any; tone?: "red" | "amber" | "gold" | "teal" | "green";
  title: string; badge?: React.ReactNode; badgeTone?: string;
  children: React.ReactNode; footer?: React.ReactNode; index?: number;
}) {
  return <div className="card lift insight ui-in" style={{ animationDelay: `${index * 50}ms` }}>
    <span className={`i-icon ${tone}`}><Icon size={21} /></span>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div className="between"><b>{title}</b>{badge ? <span className={`badge ${badgeTone || ""}`}>{badge}</span> : null}</div>
      {children}
      {footer ? <div className="row" style={{ marginTop: 8, flexWrap: "wrap" }}>{footer}</div> : null}
    </div>
  </div>;
}
