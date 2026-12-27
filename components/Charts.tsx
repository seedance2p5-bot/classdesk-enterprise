"use client";
export function fmtNum(n: number) { if (Math.abs(n) >= 100000) return (n / 100000).toFixed(1).replace(/\.0$/, "") + " L"; if (Math.abs(n) >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k"; return String(Math.round(n)); }

export function AreaChart({ data, color = "#0e6e63", height = 150, unit = "%", label }: { data: { label: string; value: number }[]; color?: string; height?: number; unit?: string; label: string }) {
  if (!data.length) return <p className="muted small">No data yet for this chart.</p>;
  const W = 520, H = height, padL = 34, padR = 10, padT = 12, padB = 22;
  const max = Math.max(...data.map((d) => d.value), 1) * (unit === "%" ? 1.05 : 1.15);
  const min = unit === "%" ? 0 : Math.min(0, ...data.map((d) => d.value));
  const x = (i: number) => padL + (i * (W - padL - padR)) / Math.max(1, data.length - 1);
  const y = (v: number) => padT + (1 - (v - min) / (max - min || 1)) * (H - padT - padB);
  const pts = data.map((d, i) => `${x(i)},${y(d.value)}`).join(" ");
  const area = `${padL},${H - padB} ${pts} ${x(data.length - 1)},${H - padB}`;
  const ticks = [0, 0.5, 1].map((f) => min + f * (max - min));
  return <div>
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label={label} style={{ display: "block" }}>
      {ticks.map((t, i) => <g key={i}><line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#e3eae4" strokeWidth="1" /><text x={padL - 6} y={y(t) + 4} fontSize="10" fill="#5f7169" textAnchor="end">{unit === "%" ? `${Math.round(t)}%` : fmtNum(t)}</text></g>)}
      <polygon points={area} fill={color} opacity="0.14" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {data.map((d, i) => (data.length <= 31 ? <g key={i}><circle cx={x(i)} cy={y(d.value)} r={i === data.length - 1 ? 4 : 2.5} fill={color}><title>{`${d.label}: ${unit === "%" ? Math.round(d.value) + "%" : fmtNum(d.value)}`}</title></circle>{i === data.length - 1 ? <text x={x(i)} y={y(d.value) - 8} fontSize="11" fontWeight="700" fill={color} textAnchor="middle">{unit === "%" ? `${Math.round(d.value)}%` : fmtNum(d.value)}</text> : null}</g> : null))}
      {data.filter((_, i) => i % Math.ceil(data.length / 6) === 0 || i === data.length - 1).map((d, j) => { const i = data.indexOf(d); return <text key={j} x={x(data.length <= 31 ? i : j * Math.ceil(data.length / 6))} y={H - 6} fontSize="10" fill="#5f7169" textAnchor="middle">{d.label}</text>; })}
    </svg>
    <div className="small muted">{label}</div>
  </div>;
}

export function Bars({ rows, max }: { rows: { label: string; a: number; b?: number; aLabel: string; bLabel?: string }[]; max?: number }) {
  const m = max || Math.max(1, ...rows.map((r) => Math.max(r.a, r.b || 0)));
  if (!rows.length) return <p className="muted small">Nothing to chart yet.</p>;
  return <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    {rows.map((r, i) => <div key={i}>
      <div className="between small" style={{ marginBottom: 3 }}><span><b>{r.label}</b></span><span className="muted">{r.aLabel}{r.b !== undefined ? ` · ${r.bLabel}` : ""}</span></div>
      <div className="bar"><i style={{ width: `${Math.min(100, (r.a / m) * 100)}%` }}><title>{r.aLabel}</title></i></div>
      {r.b !== undefined ? <div className="bar warn" style={{ marginTop: 4, height: 6 }}><i style={{ width: `${Math.min(100, (r.b / m) * 100)}%` }}><title>{r.bLabel}</title></i></div> : null}
    </div>)}
  </div>;
}

export function Donut({ parts, size = 140 }: { parts: { label: string; value: number; color: string }[]; size?: number }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  let a = -Math.PI / 2; const segs: string[] = [];
  for (const p of parts) { const sweep = (p.value / total) * Math.PI * 2; const a2 = a + sweep; const r = 52, cx = 70, cy = 70; const large = sweep > Math.PI ? 1 : 0; const p1 = `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`, p2 = `${cx + r * Math.cos(a2)},${cy + r * Math.sin(a2)}`; segs.push(`<path d="M${cx},${cy} L${p1} A${r},${r} 0 ${large} 1 ${p2} Z" fill="${p.color}"><title>${p.label}: ${p.value}</title></path>`); a = a2; }
  return <div className="row" style={{ gap: 16, alignItems: "center" }}>
    <svg viewBox="0 0 140 140" width={size} height={size} role="img" aria-label="Donut chart" dangerouslySetInnerHTML={{ __html: segs.join("") + `<circle cx="70" cy="70" r="34" fill="#fff"/><text x="70" y="67" textAnchor="middle" fontSize="13" fontWeight="800" fill="#12211d">${total.toLocaleString()}</text><text x="70" y="81" textAnchor="middle" fontSize="8.5" fill="#5f7169">total</text>` }} />
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>{parts.map((p, i) => <span key={i} className="small"><span style={{ display: "inline-block", width: 11, height: 11, borderRadius: 3, background: p.color, marginRight: 7 }} /><b>{p.label}</b> · {p.value.toLocaleString()} ({Math.round((p.value / total) * 100)}%)</span>)}</div>
  </div>;
}

export function Sparkline({ data, color = "#c9a227", width = 120, height = 34 }: { data: number[]; color?: string; width?: number; height?: number }) {
  if (data.length < 2) return null;
  const max = Math.max(...data), min = Math.min(...data), range = max - min || 1;
  const pts = data.map((v, i) => `${(i * width) / (data.length - 1)},${height - 3 - ((v - min) / range) * (height - 8)}`).join(" ");
  return <svg width={width} height={height} aria-hidden="true" style={{ display: "block" }}><polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}
