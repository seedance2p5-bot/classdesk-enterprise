export function holidayDates(holidays:{date:string;class_id:string|null}[], classId?:string|null){ return new Set(holidays.filter(h=>!h.class_id || !classId || h.class_id===classId).map(h=>h.date)); }
export function percent(rows:{date:string;status:string}[], holidays:Set<string>){ const kept=rows.filter(r=>!holidays.has(r.date)); if(!kept.length) return 0; const present=kept.filter(r=>r.status==="present"||r.status==="late").length; return Math.round(present/kept.length*100); }
export const STATUSES=["present","absent","late","leave"] as const;
