# Permission System — v3.7.0 (fully variable, never hardcoded)

**Owner:** Super Admin (Abdullah) holds **ALL** permissions and assigns them to everyone.
Changing a grant changes access **live** — in the UI *and* in the database (RLS).
There is no hard-coded role→access table in the app logic (the old DOMAIN nav map
remains only as a coarse first filter; the permission system decides last).

## Catalogue (module × action)
`lib/perms.ts` ↔ SQL `module_actions()` — keep them in sync.

| Module | Actions |
|---|---|
| students, teachers, classes, attendance, tests (marks), admissions, hr, library, transport | view · create · edit · delete · export · print · approve |
| fees | **view · collect · edit · discount · refund · delete · export · print** |
| results | view · export · print · approve |
| payroll | view · create · edit · approve · export · print |
| whatsapp | view · create · edit · delete · export |
| notices | view · create · edit · delete |
| timetable | view · create · edit · delete · print · approve |
| diary | view · create · edit · delete · export · print |
| reports | view · export · print |
| settings, billing, permissions | view · edit |
| audit | view · export |

## Scope dimension
`own (1) < campus (2) < org (3) < all-orgs (4, Super Admin only)`.
A grant satisfies a request when `rank(granted) >= rank(requested)`.
Row-level scoping for `own` uses the app's existing teacher scoping
(assigned/in-charge classes, campus partition) plus RLS org/owner clauses.

## Subjects & precedence (identical in SQL `has_perm()` and app `resolveCan()`)
1. **User** override (grant **or DENY**, optional expiry) — clicked grant→deny→off in the matrix
2. **Department** (`profiles.department_id`)
3. **Role** default — org-specific row first, then the **global template** (`organization_id IS NULL`)

Rules: first level that has matching rows decides; a DENY inside the deciding
level wins; expired rows are ignored; Super Admin short-circuits to TRUE
(and view-as-role previews resolve with that role's grants).

## Forward-granting (delegation limits)
`perm_grant_rights` — maintained **only by Super Admin** (RLS: super writes only).
A delegate (e.g. Principal) may grant a permission only if **all** hold:
- he **holds it himself** (`has_perm` at the requested scope),
- the module/action is in **his grantable set**, at ≤ his **max scope**,
- the target subject's role is in his **target roles** list,
- the target is inside **his organisation** (never cross-org, never global templates).

Enforced three times: matrix UI locks cells → app `grantable()` → Postgres
`perm_grantable()` inside `perm_grants` INSERT/UPDATE/DELETE policies (42501 on violation).
Seeded: Principal in college (3333…) + school (1111…) may grant every module
**except billing & permissions**, all actions, ≤ org scope, to staff roles.

## Enforcement layers
1. **UI hide/disable** — sidebar/mobile nav, bottom nav, dashboard fee cards,
   student Fees tab + fee-status hero card, Take-fee buttons: all `can(module, action)`.
2. **App route guard** — Shell blocks any route whose module the user lacks
   `view` on, with a “No permission” card (page components never mount/fetch).
3. **Supabase RLS** — `has_perm()` inside policies:
   - `fee_transactions`: SELECT needs fees/view (own|org) · INSERT needs fees/collect ·
     UPDATE needs fees/edit|collect · DELETE needs fees/delete (+super/DGM existing clauses)
   - `marks`: SELECT tests/view · INSERT tests/edit|create · UPDATE tests/edit · DELETE tests/delete
   - `audit_log`: SELECT additionally needs audit/view **and** existing hierarchy rule
     (`my_can_audit()` + actor below me)
   - `perm_grants` / `perm_grant_rights`: as above.

## Seeded role defaults (global templates, 337 rows)
Principal: everything org (billing view/edit, permissions view/edit).
DGM: view-only on all. Accountant: fees view/collect/edit/export/print (NO discount/refund),
reports, students/classes/teachers view, billing view. HR: hr+payroll, teachers manage.
HOD: manage-ish + approve. Exam: tests/results full. Reception: admissions + fees **view**.
Class-incharge & Teacher: own-scope teaching set — **no fees module at all**.
Library/Transport roles: their module + views. Solo teacher: own-scope incl. fees view/collect.

## Matrix UI (`/permissions`)
Super Admin: Global templates or any org × Roles/Departments/Users; org-wide
visibility; “Principal can grant?” column; **granting-rights editor**; effective-access
panel per user. Principal: same matrix clamped to his org + grantable set (locks).
Every save: **Confirm popup with old→new diff** → writes → toast → `audit_log`
entry (`perm_grants_changed` / `perm_grant_rights_changed`, actor, subject, diff).
Bulk set (view-only / full / clear), module search, scope + expiry selectors.

## Live verification (v3.7.0, impersonated JWT claims in Postgres)
- Teacher: `has_perm(fees,view,*)=false`, **0 fee rows visible** (RLS), attendance/marks own = true.
- Accountant: fees view/collect true, discount false, payroll false, 2,213 fee rows.
- Principal→Accountant `fees/discount` grant via RLS: **applied**; accountant then reads true.
- Principal→`billing/edit` grant: **ERROR 42501 (row-level security)** — blocked at DB.
- Cross-org grantable: false. Test rows cleaned up; defaults restored.

## Changing access (examples)
- Teacher must not see fees → already default. To **show** fees to a teacher:
  Super Admin → Permissions → user → fees/view grant (or Principal if fees is grantable to him).
- Remove Accountant discount: revoke the user/role row — access disappears instantly (UI+DB).
- Expire access: set expiry (30/90/365d) when granting.
- New org defaults: edit the **Global template** role rows once; per-org rows override.

---

# v3.8.0 — Navigation per role (show / hide matrix)

Visibility = **role nav plan** (`NAV_PLAN` in `components/Shell.tsx`) **∩** `can(module, "view")`.
A screen shows only if it is in the role's plan **and** the permission system grants view.
Admin can further trim any user/department via `/permissions` (deny wins). Bottom nav =
first 4 plan items (+ Home) filtered the same way; everything else lives in the **More** sheet.

| Role | Sidebar / More shows | Bottom bar |
|---|---|---|
| Super Admin | Dashboard · Organisations · Permissions · Classes · Students · Teachers · Audit · Settings (+ view-switch) | Dashboard, Organisations, Permissions, More |
| Principal | Dashboard · Classes · Students · Teachers · Admissions · HR · Attendance · Timetable · Tests · Results · Fees · Library · Transport · Reports · WhatsApp · Notices · Permissions (limited) · Audit · Settings | Dashboard, Classes, Students, Attendance, More |
| Accountant | Dashboard · Students (view) · Fees · Reports · Notices | Dashboard, Fees, Students, Reports, More |
| Reception / Admissions | Dashboard · Admissions · Students · Classes · Fees (only if granted) · WhatsApp · Notices | Dashboard, Admissions, Students, Classes, More |
| HR | Dashboard · Teachers · HR · Attendance · Notices · Students · Reports | Dashboard, Teachers, HR, Attendance, More |
| Exam controller | Dashboard · Tests · Results · Classes · Students (view) · Timetable · Reports | Dashboard, Tests, Results, Classes, More |
| HOD | Dashboard · Teachers · Classes · Students · Tests · Results · Timetable · Attendance (own dept) | Dashboard, Teachers, Classes, Students, More |
| Class-incharge | Dashboard · Classes · Students · Attendance · Tests · Timetable · Notices | Dashboard, Classes, Attendance, Tests, More |
| Teacher | Dashboard · Classes · Students · Attendance · Timetable · Tests · Notices · WhatsApp — **no Fees, no admin anywhere** | Dashboard, Classes, Attendance, Timetable, More |
| Library | Dashboard · Library · Students (view) · Reports · Notices | Dashboard, Library, Students, Reports, More |
| Transport | Dashboard · Transport · Students (view) · Notices | Dashboard, Transport, Students, Notices, More |
| Solo tutor | Dashboard · Students · Classes · Attendance · Tests · Fees · Timetable · WhatsApp | Dashboard, Students, Attendance, Fees, More |
| DGM (sub-super) | Dashboard · Overview · Organisations · Fees · Reports · Classes · Students (view-only: no edit grants) | Dashboard, Overview, Fees, Reports, More |

Notes:
- **Students opens Classes first** (class cards → class → its students); "All students" is a secondary view.
- **More sheet** is a fixed bottom sheet: fully on-screen, internally scrollable, safe-area aware, backdrop/✕ close.
- **Attendance**: teachers see only assigned/in-charge classes; reason popup (sick/family/transport/unexcused/other);
  month register grid with holidays; WhatsApp-parents shortcut when absentees exist.
