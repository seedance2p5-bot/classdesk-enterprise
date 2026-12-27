// v3.7.0 permission catalogue + client-side resolver.
// Mirrors DB: module_actions() + has_perm() in migration 0008.
// Resolution (identical precedence in SQL and here):
//   user > department > role; org-specific rows before global templates;
//   a deciding level's DENY wins; grant needs scope_rank(granted) >= requested;
//   expired rows ignored. Super Admin holds ALL (preview via viewRole resolves
//   as that role's grants for the pills).
export type GrantRow = { id?: string; organization_id: string | null; subject_type: string; subject_id: string; module: string; action: string; scope: string; effect: string; expires_at?: string | null };
export type RightRow = { id?: string; organization_id: string | null; subject_type: string; subject_id: string; module: string; actions: string[]; max_scope: string; target_roles: string[] };

export const MODULES: { id: string; label: string; actions: string[] }[] = [
  { id: "students", label: "Students", actions: ["view", "create", "edit", "delete", "export", "print", "approve"] },
  { id: "teachers", label: "Teachers", actions: ["view", "create", "edit", "delete", "export", "print", "approve"] },
  { id: "classes", label: "Classes", actions: ["view", "create", "edit", "delete", "export", "print", "approve"] },
  { id: "attendance", label: "Attendance", actions: ["view", "create", "edit", "delete", "export", "print", "approve"] },
  { id: "tests", label: "Tests & marks", actions: ["view", "create", "edit", "delete", "export", "print", "approve"] },
  { id: "results", label: "Results", actions: ["view", "export", "print", "approve"] },
  { id: "fees", label: "Fees", actions: ["view", "collect", "edit", "discount", "refund", "delete", "export", "print"] },
  { id: "admissions", label: "Admissions", actions: ["view", "create", "edit", "delete", "export", "print", "approve"] },
  { id: "hr", label: "HR", actions: ["view", "create", "edit", "delete", "export", "print", "approve"] },
  { id: "payroll", label: "Payroll", actions: ["view", "create", "edit", "approve", "export", "print"] },
  { id: "library", label: "Library", actions: ["view", "create", "edit", "delete", "export", "print", "approve"] },
  { id: "transport", label: "Transport", actions: ["view", "create", "edit", "delete", "export", "print", "approve"] },
  { id: "whatsapp", label: "WhatsApp", actions: ["view", "create", "edit", "delete", "export"] },
  { id: "notices", label: "Notices", actions: ["view", "create", "edit", "delete"] },
  { id: "timetable", label: "Timetable", actions: ["view", "create", "edit", "delete", "print", "approve"] },
  { id: "diary", label: "Diary", actions: ["view", "create", "edit", "delete", "export", "print"] },
  { id: "reports", label: "Reports", actions: ["view", "export", "print"] },
  { id: "settings", label: "Settings", actions: ["view", "edit"] },
  { id: "audit", label: "Audit log", actions: ["view", "export"] },
  { id: "billing", label: "Org & billing", actions: ["view", "edit"] },
  { id: "permissions", label: "Permissions", actions: ["view", "edit"] },
];
export const MODULE_MAP: Record<string, (typeof MODULES)[number]> = Object.fromEntries(MODULES.map((m) => [m.id, m]));
export const SCOPES = [
  { v: "own", label: "Own only" },
  { v: "campus", label: "Own campus" },
  { v: "org", label: "Whole org" },
  { v: "all", label: "All orgs (Super)" },
];
export const scopeRank = (s: string) => ({ own: 1, campus: 2, org: 3, all: 4 } as Record<string, number>)[s] || 3;
export const scopeLabel = (s: string) => SCOPES.find((x) => x.v === s)?.label || s;

export const ROUTE_MODULE: Record<string, string> = {
  "/students": "students", "/classes": "classes", "/teachers": "teachers", "/attendance": "attendance",
  "/tests": "tests", "/results": "results", "/exam": "tests", "/fees": "fees", "/admissions": "admissions",
  "/hr": "hr", "/library": "library", "/transport": "transport", "/whatsapp": "whatsapp",
  "/announcements": "notices", "/timetable": "timetable", "/reports": "reports", "/settings": "settings",
  "/audit": "audit", "/admin": "billing", "/dgm": "billing", "/permissions": "permissions",
};
export function moduleForPath(p: string | null): string | null {
  if (!p || p === "/") return null;
  const hits = Object.keys(ROUTE_MODULE).filter((k) => p === k || p.startsWith(k + "/"));
  if (!hits.length) return null;
  return ROUTE_MODULE[hits.sort((a, b) => b.length - a.length)[0]];
}

export type Who = { userId?: string | null; role?: string | null; deptId?: string | null; orgId?: string | null };
const alive = (g: GrantRow) => !g.expires_at || new Date(g.expires_at).getTime() > Date.now();
const matchMod = (g: GrantRow, m: string, a: string) => (g.module === m || g.module === "*") && (g.action === a || g.action === "*");

export function resolveCan(grants: GrantRow[], who: Who, module: string, action: string, scope = "org"): boolean {
  if (!who.role) return false;
  if (who.role === "super_admin") return true;
  const levels: { type: string; ok: (g: GrantRow) => boolean }[] = [
    { type: "user", ok: (g) => !!who.userId && g.subject_id === who.userId },
    { type: "department", ok: (g) => !!who.deptId && g.subject_id === who.deptId },
    { type: "role", ok: (g) => g.subject_id === who.role },
  ];
  for (const lvl of levels) {
    for (const orgFilter of [who.orgId || null, null]) {
      const rows = grants.filter((g) => alive(g) && g.subject_type === lvl.type && lvl.ok(g) && matchMod(g, module, action) && (g.organization_id || null) === (orgFilter || null));
      if (!rows.length) continue;
      if (rows.some((g) => g.effect === "deny")) return false;
      return rows.some((g) => g.effect === "grant" && scopeRank(g.scope) >= scopeRank(scope));
    }
  }
  return false;
}

export function resolveGrantable(rights: RightRow[], grants: GrantRow[], who: Who & { isSuper?: boolean }, module: string, action: string, scope: string, targetRole?: string | null): boolean {
  if (who.isSuper || who.role === "super_admin") return true;
  if (!who.role || !who.orgId) return false;
  if (scopeRank(scope) > scopeRank("org")) return false;
  if (!resolveCan(grants, who, module, action, scope)) return false;
  return rights.some((r) => {
    const subjOk = (r.subject_type === "user" && !!who.userId && r.subject_id === who.userId)
      || (r.subject_type === "role" && r.subject_id === who.role)
      || (r.subject_type === "department" && !!who.deptId && r.subject_id === who.deptId);
    if (!subjOk) return false;
    if (!(r.module === module || r.module === "*")) return false;
    if (!(!r.actions?.length || r.actions.includes("*") || r.actions.includes(action))) return false;
    if (scopeRank(r.max_scope) < scopeRank(scope)) return false;
    if (r.organization_id && who.orgId && r.organization_id !== who.orgId) return false;
    if (targetRole && r.target_roles?.length && !r.target_roles.includes(targetRole)) return false;
    return true;
  });
}
