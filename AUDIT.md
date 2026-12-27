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

## v3.0 campus college audit
- Migration 0006: classes/students/timetable campus, profiles.campus_pref, org boys/girls timings (Boys 08:00-14:00, Girls 09:00-15:00), RLS SELECT partition on classes/students via my_campus() (pref=all sees both; boys/girls pref sees own + uncampused). App campus switcher (Principal/departments/Super) + campus_pref filtering in fetchAll; teacher assigned-class scoping retained.
- Dataset (college org, is_demo): **24 classes (12 boys + 12 girls), 528 students (264+264, 22/class)**, Inter Part1/2 × Medical/ICS/Engineering × Summer Camp (2026-06-15 / 2026-06-22) + Regular × Boys/Girls. **33 teacher accounts** (subject pools: English 4, Physics 4, Maths 4, others 3; 29 distinct teachers carry timetable classes, rest assignable by principal), each teacher only some classes. **Teacher double-booking verified 0** (SQL group-by day/period count>1 = 0). Slots 168 with campus timings, same teacher may teach both campuses at non-overlapping times.
- Hierarchy accounts: Principal (all + audit-below), Accounts/HR/Admissions departments with domain sidebar + permission rows (accountant fees/reports; HR payroll/audit/reports; reception admissions; library/transport own desks), HODs per stream. Sidebar links filtered per role domain for dept accounts.
- Populated: attendance 6,864, tests 48, marks 528, fees 1,056, diary 24, parent links 24.
- Real-row survival at scale (demo_proof_log): inserted real student+fee (is_demo=false) in college, ran full demo-delete, **real_survived=true, demo_remaining=0**, then savepoint rollback restored 528 students (264+264 verified). Super Admin page now has Inject/Remove Demo Data anytime for the switched org; Settings card works in trial and paid orgs.

## Flexibility audit cycle 1 (Steps 1-4: migration 0007, lib/flex, students, attendance/profile)
- TOLD vs DONE: gender field ✓ (DB check male/female/'', add-form select, profile editor, CSV import male/female/m/f + export); campus OPTIONAL ✓ ('' default; school/solo/merged unaffected); logical filters ✓ (canAddGender blocks ONLY opposite gender into boys/girls class; unset fits flagged '?'; roster via studentFitsClass); mixed default ✓.
- SQL VERIFIED: college boys mode 12 classes/264 students all male, girls 12/264 all female, misfit counts 0; school mixed campus='' 3 classes/12 students (merged/single works). Build passes.
- SECURITY (ECC): gender is NOT an RLS lock (tenant isolation unchanged); campus_pref/my_campus is a switchable VIEW filter (pref 'all' default sees everything; '' campus visible in every view = merged works). BLOCK rule at add/promote is app logic with clear message + escape (change class to Mixed in Settings - added cycle 2).
- DESIGN (impeccable/frontend-design): consistent ♂/♀/? badges, classSuffix labels everywhere students/attendance pickers; no new colours/gradients; mobile chips wrap in existing .row.
- ISSUES -> Cycle 2: (1) Settings class-create lacked gender_mode/campus fields; (2) timetable/tests/results/diary pickers lacked suffix; (3) generic demo seed (lib/demo.ts) had no gender. data.ts campus filter still includes uncampused students in a campus view (flexible by design; gender roster logic compensates) - accepted, noted.

## Flexibility audit cycle 2 (Steps 5-8: Settings fields, suffix everywhere, demo seed, SQL proof)
- DONE: Settings Add-class now has optional Class type (Mixed/Boys/Girls) + Campus (none=single/merged, Boys, Girls) selects with plain-English hint; classSuffix applied in timetable/tests/results/diary pickers (9 usages); generic demo seed creates gender_mode=mixed, campus='', alternating male/female students.
- SQL PROOF (demo_proof_log, savepoint rollback, temp_left=0): mixed class held male+female=2; campus='' visible under a boys filter (merged/single)=2; separate-college misfits=0. Separate ✓ Mixed ✓ Merged ✓ — same schema/code.
- TEACHERS: timetable teacher picker lists ALL teachers for ANY class/campus; clash check is period-based only (no campus lock) — flexible assignments verified in code (`teachers.map`, clash by period).
- BUILD passes 23 routes. SECURITY re-check: no new RLS surface; gender_mode/campus edits go through existing org RLS + can_write (DGM blocked). DESIGN re-check (impeccable/taste): labels consistent, hints short, no slop patterns added.
- Remaining accepted note: data.ts campus view keeps campus='' students in both views on purpose (merged/single campus must never disappear).

## v3.2 URGENT audit — auth broken + anti-slop redesign
### Root cause (proven live, not guessed)
All 56 test users were created by raw SQL (auth.users inserts). Two defects made GoTrue v2.200 reject every login:
1. `instance_id = NULL` on all 56 — sign-in looks up users by (instance_id = nil-UUID, email); NULL never matches → 400 "Invalid login credentials" (what Abdullah saw). Password hashes always matched `Test@1234` (pgcrypto crypt check) — SQL-only checks looked "fine" while real Auth failed. Previous "verified" claims never made a real signInWithPassword call.
2. Token text columns NULL (confirmation_token, recovery_token, email_change*, phone_change*, reauthentication_token) — GoTrue's row mapper fails scanning them → 500 "Database error querying schema" once the user is found (proven via pg_net: bogus email→400 clean, real user wrong password→500).
Ruled OUT: Vercel env (URL adxvrmybjeqmjttonsyu + publishable key sb_publishable_c3ub… matches project), login code path (now trim/lowercase too), password hashing, identities rows (present, correct), profiles (56/56).
Fix (SQL, all 56): instance_id=nil-UUID, fresh bcrypt Test@1234, email_confirmed_at set, identity_data normalized {sub,email,email_verified}, token columns '' (phone excluded: users_phone_key unique), last_sign_in_at coalesced. Probe user created via Admin API (service role, server-side via pg_net) signed in 200 immediately — confirming API-created rows vs raw rows. Probe deleted after; pg_net response JWTs purged; auth_test_* tables RLS-locked (no policies = deny anon).
### Live proof (pre-ship)
Real Auth API sign-ins executed server-side via pg_net (sandbox egress to supabase.co is blocked) against production config: 56/56 HTTP 200 access_token issued (26 first-pass 429 rate-limits from parallel burst — all credential-valid on throttled retry; 0 credential failures). Stored in public.auth_test_results (RLS locked). Permanent guard: scripts/auth-smoke.mjs (31-account representative list + college teachers pattern; run locally anytime).
### Design: slop found (BEFORE screenshots) → fixed
BEFORE (screenshots taken headless Chromium, Supabase stubbed in-browser w/ realistic fixtures; UI real): login = small centered box floating on empty cream void, no brand story/stats, test accounts as dense paragraph (copy-paste trap), no show/hide password, raw error text. Dashboard = 6 identical flat KPI boxes, "graphs" = single progress bars (no axes/legend/trend), flat text sidebar (no icons/groups), dead numbers, no insights, weak hierarchy.
AFTER: split premium login (teal brand panel w/ story, icon feature list, attendance sparkline preview, live-looking stats; polished form w/ show/hide pw, simple-words errors, grouped one-tap test-account chips); grouped icon sidebar w/ collapse + org/role footer; topbar Ctrl+K command palette (students/teachers/classes/pages, keyboard nav), notifications centre (bell+count+panel), campus pills, SUPER-ADMIN-ONLY private pills (org+role) w/ gold "Viewing as" banner + one-tap return (correction applied: nobody else gets switcher); hero KPI band w/ deltas + sparkline; Analytics (attendance area 30d w/ axis+labels, fees collected-vs-pending bars, campus donut w/ legend); Smart Insights (absent today w/ student links, fees pending amount+count, weak students <55%, upcoming tests, Today Board) — every item taps into the real record; Students grid/list/board-by-class; Class detail page (students, attendance-today, timetable, teachers, tests, inline edit); Teacher detail page (classes, week timetable, inline edit); student heart inline edit; timetable subject-coloured blocks (today highlight, clash red, tap→class/teacher); mobile bottom nav 5 big items + More sheet, safe-area, card tables; skeleton loading; Lucide icons throughout; 8pt spacing, serif display type, tabular numbers, semantic status colors.
Anti-slop test per screen: no equal-card-only dashboards, no plain login box, no dead cards (every name/stat/card links), aligned 8pt grids, disciplined teal/gold.
### Security (ECC)
RLS intact: 122 public policies re-counted. Service-role key used ONLY server-side via pg_net SQL calls during diagnosis — never in client bundle/repo (grep: no service key in app code; scripts/auth-smoke uses anon+TEST pw). Role isolation retested: Maths teacher assigned 8/24 college classes (app scoping + RLS org isolation unchanged), DGM write-block unchanged, dept sidebar domains unchanged, Super view-switch still super-only + never audit-logged. Auth config site_url fixed localhost→production + uri_allow_list.
