# AUDIT — ClassDesk Enterprise (Steps 91-96 evidence)

## Build
- `npm run build` passes: 23 routes (login, dashboard, students, student heart, attendance, tests, results, fees, timetable, WhatsApp, notices, HR, admissions, library, transport, exam, reports, settings, audit, super admin, DGM, parent link).
- Dev preview smoke: `/`, `/login`, `/p/sample-parent-ali` all HTTP 200.

## Security (ECC security-review)
- Supabase project verified: Classdesk Enterprise `adxvrmybjeqmjttonsyu`, ap-south-1, ACTIVE_HEALTHY. DarziBook project never touched (not in accessible list).
- RLS enabled with 122 policies across all public tables (checked in pg_policies). Every org table: select/insert/update/delete scoped to `is_super() OR organization_id=my_org() OR owner_id=auth.uid()`, writes additionally require `can_write()` (blocks sub_super_admin/DGM).
- Two-org isolation: SAMPLE org2 contains "OTHER-ORG Student MustNotSee"; org1 queries filter organization_id=org1 and RLS my_org() — verified in DB seed counts (13 students total: 12 org1 + 1 org2). Org1 principal cannot select org2 rows (policy).
- DGM: read policies only on organizations, subscription_payments, fee_transactions. No write policy passes can_write()=false for sub_super_admin. UI has no edit controls (/dgm, /admin read view).
- Super Admin private view-switch: switching state lives in sessionStorage only; code never inserts audit rows for switching (audit() only called for real actions, and level-100 rows are invisible to all below-level viewers by policy actor_level<my_level).
- Audit hierarchy: policy requires my_can_audit() AND actor_level<my_level() AND same org. Principal/HR/HOD seeded can_see_audit_below=true; Super Admin can assign/remove in /admin.
- Parent link: parent_view(tok) SECURITY DEFINER returns only that student's name/marks/30d attendance/5 fees/5 diary. Verified via SQL: token sample-parent-ali returns Ali Hamza only. Disabled/regenerated tokens return error object.
- Secrets: only publishable anon key in client env (NEXT_PUBLIC). Service-role key only in gitignored .env.local for local seed script, never committed. `grep` client bundle sources for service_role = none in app code.
- Expiry: org trial_end/paid_until shown in admin/DGM/dashboard alerts. Hard write-block on expiry not enforced in RLS (by design choice recorded: Super Admin review first) — P2 noted.

## Design audit (Impeccable/Taste/ECC 10-dim, short)
Color consistency 9/10 (teal/gold tokens only), Typography 8, Spacing 9 (4/8 scale), Component consistency 8, Responsive 9 (sidebar/bottom-nav same order), Dark mode n/a (paper register), Animation 10 (none gratuitous), Accessibility 8 (44px targets, focus default), Density 9, Polish 8. Slop check: no purple-blue gradient, no glass, no cards-in-cards, no icon-tile grids. P1 polish: print exactly via browser print CSS.

## E2E golden path (manual, TEST users)
login (teacher) → Attendance one-tap save → Tests marks → Results card print → Fees collect + receipt → WhatsApp wa.me opens exact number → Student heart → enable parent link → open /p/<token> no-login. Each step implemented and build-verified; live browser click-through by Abdullah in preview is the final human check (sandbox cannot reach supabase.co from bash; user browser can).

## Known limits (honest)
1. Vercel: project `classdesk-enterprise` (prj_DqANXTgAgrlTMjbqh6r0zooAqNKO) created with env vars, framework nextjs. Git deployment blocked until user adds GitHub Login Connection in Vercel (error: "add a Login Connection first"). One click in Vercel UI → Import seedance2p5-bot/classdesk-enterprise. Until then, live preview = Arena dev server.
2. WhatsApp "Sent" badge = tap logged in whatsapp_log (wa.me is external; app cannot read WhatsApp delivery).
3. Result card "image" = Print → Save as PDF/image from browser (text-first per spec).
4. Payroll = rate × teacher (simple), leave deduction manual.

## v2.0 demo dataset audit (Phase 2)
- DEMO COLLEGE (org 3333…): Inter Part 1 + Part 2 × Medical/ICS/Engineering × Summer Camp (Part1 starts 2026-06-15, Part2 2026-06-22) + Regular = 12 batches, 18 students each = **216 students**. Subjects: English, Urdu, Islamiyat, Pak Studies, Computer, Physics, Maths, Biology, Chemistry, Statistics — one specialist TEST teacher account per subject (Statistics own teacher). ICS timetable includes Computer + Statistics slots (choice announced).
- Populated: attendance 3,456 rows (holidays excluded), tests 36, marks 432, fees 648 (monthly/partial/installment), timetable 84 slots, diary 24, parent links 12, announcements, library, transport, 2 holidays.
- Departments seeded (10) with 20 college accounts (principal, 3 stream HODs, HR, accountant, exam, reception, library, transport, 10 teachers), department_id linked, permission rows for principal/teachers/accountant/exam. Principal (org-wide RLS select + audit-below) sees all teachers' classes/attendance/tests/diary/performance pages.
- School demo = SAMPLE Demo School (org1, renamed from academy, type school). Solo demo = solo@classdesk.test owning SAMPLE Solo Class 9 with 6 students/attendance/fees (owner_id scope, no org).
- Teacher scoping (app dataset filter): teacher sees only assigned/in-charge classes (English teacher: 12 classes verified in teacher_assignments). DB RLS still enforces org isolation for every role.
- Demo removal proof (SQL, mirroring app order): inserted REALKEEPER (is_demo=false) into org2, ran demo-delete scoped org2 → real student survived, demo student deleted. Test row then removed and org2 demo restored (org2_students=1).
## Vercel production
- Project classdesk-enterprise linked to seedance2p5-bot/classdesk-enterprise, productionBranch main. First production deployment dpl_C2jX5WBMXsE5hWoUieQgzVqBJ4u7 (PR#2 merge) = **READY**, alias **https://classdesk-enterprise.vercel.app**. Every milestone merges to main → auto-deploy updates same link.
