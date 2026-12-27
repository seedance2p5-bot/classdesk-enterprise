# HANDOVER for Abdullah

## Live now
- **Permanent production link: https://classdesk-enterprise.vercel.app** (auto-deploys on merge to main).
- **v3.5 (current): space-level UX overhaul — every screen now has the same deep-teal+gold language: hero header with live stats, gold +Add button top-right (mobile FAB too), slide-up popup forms with sticky [Cancel][Save] footers and success toasts. No more bottom-of-page forms, no browser confirm() popups anywhere. New Classes + Teachers browse pages. Logic/RLS untouched.** (v3.4: any-screen responsive, hour-audited 360/768/1280/1920.) If a login ever fails again, first tap a one-tap chip on the login page (fills email+password for you). Full machine proof: AUTH_PROOF.md (56/56 live sign-ins PASS — re-verified post-deploy on v3.2).

## TEST logins — password for ALL: Test@1234 (or tap the chips on the login page)
### Owners
- abdullah@classdesk.test — Super Admin → Dashboard + Super Admin page (private view pills at top: switch org/role, nobody sees it)
- dgm@classdesk.test — DGM view-only → /dgm (clients, collection, his share; cannot edit anything)

### Demo College — Boys + Girls campuses, one college (24 classes, 528 students, 33 teachers)
- principal.college@classdesk.test — Principal → Today Board, sees EVERYTHING in the college (every class/teacher/student/test/fee/timetable/diary). Campus pills (All/Boys/Girls) are only a view filter.
- hod.medical@ · hod.ics@ · hod.eng@classdesk.test — stream HODs → own domain portal
- hr.college@ · accountant.college@ · exam.college@ · reception.college@ · library.college@ · transport.college@classdesk.test — department accounts → only their domain in the sidebar (Fees / HR & payroll / Exams / Admissions / Library / Transport)
- Teachers (each sees ONLY assigned classes, today lectures first) — password Test@1234:
- t.biology@classdesk.test — teacher (college, own classes)
- t.biology2@classdesk.test — teacher (college, own classes)
- t.biology3@classdesk.test — teacher (college, own classes)
- t.chemistry@classdesk.test — teacher (college, own classes)
- t.chemistry2@classdesk.test — teacher (college, own classes)
- t.chemistry3@classdesk.test — teacher (college, own classes)
- t.computer@classdesk.test — teacher (college, own classes)
- t.computer2@classdesk.test — teacher (college, own classes)
- t.computer3@classdesk.test — teacher (college, own classes)
- t.english@classdesk.test — teacher (college, own classes)
- t.english2@classdesk.test — teacher (college, own classes)
- t.english3@classdesk.test — teacher (college, own classes)
- t.english4@classdesk.test — teacher (college, own classes)
- t.islamiyat@classdesk.test — teacher (college, own classes)
- t.islamiyat2@classdesk.test — teacher (college, own classes)
- t.islamiyat3@classdesk.test — teacher (college, own classes)
- t.maths@classdesk.test — teacher (college, own classes)
- t.maths2@classdesk.test — teacher (college, own classes)
- t.maths3@classdesk.test — teacher (college, own classes)
- t.maths4@classdesk.test — teacher (college, own classes)
- t.pakstudies@classdesk.test — teacher (college, own classes)
- t.pakstudies2@classdesk.test — teacher (college, own classes)
- t.pakstudies3@classdesk.test — teacher (college, own classes)
- t.physics@classdesk.test — teacher (college, own classes)
- t.physics2@classdesk.test — teacher (college, own classes)
- t.physics3@classdesk.test — teacher (college, own classes)
- t.physics4@classdesk.test — teacher (college, own classes)
- t.statistics@classdesk.test — teacher (college, own classes)
- t.statistics2@classdesk.test — teacher (college, own classes)
- t.statistics3@classdesk.test — teacher (college, own classes)
- t.urdu@classdesk.test — teacher (college, own classes)
- t.urdu2@classdesk.test — teacher (college, own classes)
- t.urdu3@classdesk.test — teacher (college, own classes)

### Demo School (org 1) + Solo
- principal@classdesk.test — Principal (school)
- hr@ · hod@ · accountant@ · exam@ · reception@ · library@ · transport@classdesk.test — school departments
- teacher@classdesk.test — school teacher · teacher2@classdesk.test — second-org teacher (isolation test)
- solo@classdesk.test — Solo teacher (own students, no org)

Parent demos (no login): /p/sample-parent-ali · /p/demo-college-p111

## Try in 5 minutes (v3.2 design)
1. Login page → tap "Principal" chip → Log in. Hero stats, attendance chart, campus donut, "Needs attention" cards (absent today / fees pending / weak students — every name opens the student).
2. Press Ctrl+K → type a student/teacher/class → Enter opens the full record.
3. Students → switch Cards/List/Board. Open any student (heart: calendar, tests, fees, diary, WhatsApp, inline Edit).
4. Open any class (Attendance shows by class; timetable blocks tap into class/teacher pages).
5. Abdullah login → gold pills at top switch org + role privately; banner shows "Viewing as…", one-tap Back.
6. Bell icon (top right) → notifications. Mobile: bottom nav Home/Students/Attendance/Fees/More.

## What was broken (v3.2 root cause, fixed)
Test users created by raw SQL had `instance_id=NULL` + NULL token columns → GoTrue rejected every login ("Invalid login credentials") even though passwords were correct. Fixed all 56; proven 56/56 live (AUTH_PROOF.md). Database: Supabase adxvrmybjeqmjttonsyu ONLY. Repo PRIVATE. To re-check logins anytime: `node scripts/auth-smoke.mjs` with the anon env vars set.

## Versions
GitHub tags/releases: v1.0 – v3.3.0, v3.4.0 (current). Migrations in supabase/migrations/. Demo data: Settings → Add/Remove Demo Data (removes only is_demo rows; real data untouched — proven).
