# PLAN.md — ClassDesk Enterprise (exactly 100 steps)

Step 0 (done first): PRODUCT.md + DESIGN.md + AGENTS.md from the 5 skill repos, this plan, commit + tag v0.1. Then Steps 1–100 below, thin slices, audit every 5–7 steps (marked M-audits), fix, continue. Tags: v0.1=Step0, v0.2=Steps1–15, v0.3=16–35, v0.4=36–55, v0.5=56–75, v0.6=76–90, v1.0=91–100.

## Step 1: Scaffold Next.js + TS app skeleton
- Goal: Scaffold Next.js + TS app skeleton.
- Files/tables: package.json, app/layout.tsx.
- Test: `npm run build` passes.
- Audit checkpoint: —.

## Step 2: Design tokens + global CSS (teal/gold, 4/8 scale)
- Goal: Design tokens + global CSS (teal/gold, 4/8 scale).
- Files/tables: app/globals.css, DESIGN.md tokens.
- Test: tokens match DESIGN.md; no purple-blue anywhere.
- Audit checkpoint: M1 audit.

## Step 3: App shell: desktop sidebar + mobile bottom nav, symmetrical
- Goal: App shell: desktop sidebar + mobile bottom nav, symmetrical.
- Files/tables: components/Shell.tsx.
- Test: phone+PC same order; build passes.
- Audit checkpoint: next M-audit.

## Step 4: Supabase client + env wiring (anon publishable only)
- Goal: Supabase client + env wiring (anon publishable only).
- Files/tables: lib/supabase.ts, .env.example.
- Test: app loads; no secret in client bundle grep.
- Audit checkpoint: next M-audit.

## Step 5: DB migration 1: organisations, profiles, departments + RLS
- Goal: DB migration 1: organisations, profiles, departments + RLS.
- Files/tables: supabase/migrations/0001.sql.
- Test: tables exist; RLS on; anon cannot read profiles cross-org.
- Audit checkpoint: next M-audit.

## Step 6: DB migration 2: classes, subjects, students + RLS + indexes
- Goal: DB migration 2: classes, subjects, students + RLS + indexes.
- Files/tables: supabase/migrations/0002.sql.
- Test: org_id index; cross-org select returns 0 rows.
- Audit checkpoint: M1 audit.

## Step 7: DB migration 3: attendance, holidays + RLS
- Goal: DB migration 3: attendance, holidays + RLS.
- Files/tables: supabase/migrations/0003.sql.
- Test: holiday excluded view query correct.
- Audit checkpoint: next M-audit.

## Step 8: DB migration 4: tests, marks, result types + RLS
- Goal: DB migration 4: tests, marks, result types + RLS.
- Files/tables: supabase/migrations/0004.sql.
- Test: marks numeric check; RLS 0 cross-org.
- Audit checkpoint: next M-audit.

## Step 9: DB migration 5: fees, installments, receipts + RLS
- Goal: DB migration 5: fees, installments, receipts + RLS.
- Files/tables: supabase/migrations/0005.sql.
- Test: money numeric(12,2); partial sums correct.
- Audit checkpoint: next M-audit.

## Step 10: DB migration 6: timetable, rooms, clash support + RLS
- Goal: DB migration 6: timetable, rooms, clash support + RLS.
- Files/tables: supabase/migrations/0006.sql.
- Test: unique slot index per org/class.
- Audit checkpoint: M2 audit.

## Step 11: DB migration 7: whatsapp templates/log, announcements, suggestions, notifications, audit_log, permissions, subscription + RLS
- Goal: DB migration 7: whatsapp templates/log, announcements, suggestions, notifications, audit_log, permissions, subscription + RLS.
- Files/tables: supabase/migrations/0007.sql.
- Test: RLS on all; audit actor index.
- Audit checkpoint: next M-audit.

## Step 12: Security pack: RLS isolation test (2 orgs) + DGM read-only policy
- Goal: Security pack: RLS isolation test (2 orgs) + DGM read-only policy.
- Files/tables: scripts/security-check.sql, tests.
- Test: org A sees 0 rows of org B; DGM insert denied.
- Audit checkpoint: M2 audit.

## Step 13: Auth: login/logout/session (Supabase Auth)
- Goal: Auth: login/logout/session (Supabase Auth).
- Files/tables: app/login, lib/auth.
- Test: TEST login works locally; wrong password rejected.
- Audit checkpoint: next M-audit.

## Step 14: Role guard + role-based home routing
- Goal: Role guard + role-based home routing.
- Files/tables: lib/roles.ts, middleware-ish guard.
- Test: each role lands on own dashboard; teacher cannot open fees.
- Audit checkpoint: next M-audit.

## Step 15: Seed Super Admin Abdullah + first org (via app flow)
- Goal: Seed Super Admin Abdullah + first org (via app flow).
- Files/tables: seed script/SQL.
- Test: Abdullah profile role=super_admin.
- Audit checkpoint: M3 audit.

## Step 16: Organisations CRUD (types: Tuition Centre/Academy/School/College/Solo)
- Goal: Organisations CRUD (types: Tuition Centre/Academy/School/College/Solo).
- Files/tables: app/admin/orgs.
- Test: create/edit/disable org works.
- Audit checkpoint: next M-audit.

## Step 17: Subscription/trial engine: trial days, expiry banner, block writes when expired (except Super Admin)
- Goal: Subscription/trial engine: trial days, expiry banner, block writes when expired (except Super Admin).
- Files/tables: lib/subscription.ts, orgs UI.
- Test: trial -1 day shows warning.
- Audit checkpoint: next M-audit.

## Step 18: Payments: add = +paid days, +/- adjust, reduce days, history
- Goal: Payments: add = +paid days, +/- adjust, reduce days, history.
- Files/tables: app/admin/payments.
- Test: paid_days math audited in log.
- Audit checkpoint: next M-audit.

## Step 19: Permission matrix UI: assign/remove per person/department
- Goal: Permission matrix UI: assign/remove per person/department.
- Files/tables: app/admin/permissions.
- Test: toggle persists; audit entry below-rule respected.
- Audit checkpoint: M3 audit.

## Step 20: Departments list (max) with department permissions
- Goal: Departments list (max) with department permissions.
- Files/tables: app/admin/departments.
- Test: all dept rows present.
- Audit checkpoint: next M-audit.

## Step 21: Audit hierarchy engine: see only people below you; assignable flag
- Goal: Audit hierarchy engine: see only people below you; assignable flag.
- Files/tables: lib/audit.ts.
- Test: principal sees teacher, not Abdullah; toggle off hides.
- Audit checkpoint: next M-audit.

## Step 22: Super Admin view-switching: into any org/role/teacher/student, private (no entry for others/DGM)
- Goal: Super Admin view-switching: into any org/role/teacher/student, private (no entry for others/DGM).
- Files/tables: components/ViewSwitch.tsx.
- Test: switch works; others' audit has no Abdullah view rows.
- Audit checkpoint: M4 audit.

## Step 23: DGM view-only pages: clients, trial/paid, collection, his share; all edit buttons absent/disabled
- Goal: DGM view-only pages: clients, trial/paid, collection, his share; all edit buttons absent/disabled.
- Files/tables: app/dgm.
- Test: no POST succeeds as DGM; numbers correct.
- Audit checkpoint: next M-audit.

## Step 24: Principal dashboard: today attendance, active students, collection today/month, teachers present, alerts, graphs, drill-down
- Goal: Principal dashboard: today attendance, active students, collection today/month, teachers present, alerts, graphs, drill-down.
- Files/tables: app/principal.
- Test: numbers match sample data.
- Audit checkpoint: next M-audit.

## Step 25: HR dashboard shell: hiring, teacher attendance, leave, payroll, timetable organiser links
- Goal: HR dashboard shell: hiring, teacher attendance, leave, payroll, timetable organiser links.
- Files/tables: app/hr.
- Test: links resolve.
- Audit checkpoint: M4 audit.

## Step 26: Accountant dashboard: collection today/month, dues, partial/installment summary
- Goal: Accountant dashboard: collection today/month, dues, partial/installment summary.
- Files/tables: app/accountant.
- Test: sums match fees table.
- Audit checkpoint: next M-audit.

## Step 27: Exam Controller dashboard: upcoming tests, marks pending, results
- Goal: Exam Controller dashboard: upcoming tests, marks pending, results.
- Files/tables: app/exams.
- Test: counts correct.
- Audit checkpoint: next M-audit.

## Step 28: Reception/Admissions dashboard: enquiries, admissions today
- Goal: Reception/Admissions dashboard: enquiries, admissions today.
- Files/tables: app/admissions.
- Test: pipeline counts correct.
- Audit checkpoint: next M-audit.

## Step 29: HOD + Class In-charge dashboards: department/classes, alerts
- Goal: HOD + Class In-charge dashboards: department/classes, alerts.
- Files/tables: app/hod.
- Test: scoped to department.
- Audit checkpoint: next M-audit.

## Step 30: Library + Transport desks (books/issues; routes/students)
- Goal: Library + Transport desks (books/issues; routes/students).
- Files/tables: app/library, app/transport.
- Test: lists load with SAMPLE label.
- Audit checkpoint: M5 audit.

## Step 31: Teacher home: today's lectures first, assigned classes only
- Goal: Teacher home: today's lectures first, assigned classes only.
- Files/tables: app/teacher.
- Test: order by time; other classes hidden.
- Audit checkpoint: next M-audit.

## Step 32: Solo Teacher workspace: own students/attendance/tests/fees, no org
- Goal: Solo Teacher workspace: own students/attendance/tests/fees, no org.
- Files/tables: app/solo.
- Test: works with org=null own scope.
- Audit checkpoint: next M-audit.

## Step 33: Sample data seed (labelled SAMPLE, maximum realistic)
- Goal: Sample data seed (labelled SAMPLE, maximum realistic).
- Files/tables: scripts/seed-sample.sql.
- Test: every role screen alive, no empty dead ends.
- Audit checkpoint: next M-audit.

## Step 34: TEST users for every role (labelled TEST) + login list doc
- Goal: TEST users for every role (labelled TEST) + login list doc.
- Files/tables: scripts/create-test-users.
- Test: all TEST logins succeed.
- Audit checkpoint: M5 audit.

## Step 35: Students list: search, filter by class, active/inactive
- Goal: Students list: search, filter by class, active/inactive.
- Files/tables: app/students.
- Test: finds student in <2s sample.
- Audit checkpoint: next M-audit.

## Step 36: Student add/edit form (parent WhatsApp, class, fees due)
- Goal: Student add/edit form (parent WhatsApp, class, fees due).
- Files/tables: app/students/new, edit.
- Test: validation simple English; saves.
- Audit checkpoint: next M-audit.

## Step 37: Student profile heart: one page hub, one click anywhere
- Goal: Student profile heart: one page hub, one click anywhere.
- Files/tables: app/students/[id].
- Test: all tabs open from heart.
- Audit checkpoint: next M-audit.

## Step 38: Class history + transfer/promotion + promotion bulk
- Goal: Class history + transfer/promotion + promotion bulk.
- Files/tables: app/students/[id]/history, promote.
- Test: history row written.
- Audit checkpoint: M6 audit.

## Step 39: Full-year attendance calendar on profile
- Goal: Full-year attendance calendar on profile.
- Files/tables: profile calendar component.
- Test: holidays marked, % excludes holidays.
- Audit checkpoint: next M-audit.

## Step 40: Parent one-click WhatsApp from profile (wa.me exact number)
- Goal: Parent one-click WhatsApp from profile (wa.me exact number).
- Files/tables: wa link builder.
- Test: opens wa.me/<digits>?text= correct.
- Audit checkpoint: next M-audit.

## Step 41: Diary entries on profile + add diary
- Goal: Diary entries on profile + add diary.
- Files/tables: profile diary tab.
- Test: entry shows newest first.
- Audit checkpoint: next M-audit.

## Step 42: CSV import students (template + error report)
- Goal: CSV import students (template + error report).
- Files/tables: app/students/import.
- Test: bad rows reported, good rows saved.
- Audit checkpoint: next M-audit.

## Step 43: Daily attendance one-tap Present/Absent/Late/Leave (class picker)
- Goal: Daily attendance one-tap Present/Absent/Late/Leave (class picker).
- Files/tables: app/attendance.
- Test: 30 taps <1min; saves per student.
- Audit checkpoint: M6 audit.

## Step 44: Edit past attendance (date picker, reason recorded to audit)
- Goal: Edit past attendance (date picker, reason recorded to audit).
- Files/tables: attendance edit.
- Test: edit in audit below-rule visible.
- Audit checkpoint: next M-audit.

## Step 45: Monthly register print view
- Goal: Monthly register print view.
- Files/tables: app/attendance/register.
- Test: totals correct vs daily rows.
- Audit checkpoint: next M-audit.

## Step 46: Holidays: org-wide or specific class, reason, announcement toggle
- Goal: Holidays: org-wide or specific class, reason, announcement toggle.
- Files/tables: app/holidays.
- Test: announcement created when on.
- Audit checkpoint: next M-audit.

## Step 47: Attendance % excludes holidays (org+class) everywhere
- Goal: Attendance % excludes holidays (org+class) everywhere.
- Files/tables: lib/attendance.ts.
- Test: % math test with holiday fixture.
- Audit checkpoint: M7 audit.

## Step 48: Tests CRUD: weekly/monthly/quiz/assignment/term/final + schedule/postpone/cancel/reschedule
- Goal: Tests CRUD: weekly/monthly/quiz/assignment/term/final + schedule/postpone/cancel/reschedule.
- Files/tables: app/tests.
- Test: status transitions correct.
- Audit checkpoint: next M-audit.

## Step 49: Marks entry grid (bulk, pass marks, validation)
- Goal: Marks entry grid (bulk, pass marks, validation).
- Files/tables: app/tests/marks.
- Test: out-of-range blocked.
- Audit checkpoint: next M-audit.

## Step 50: Result card single (print-friendly register style)
- Goal: Result card single (print-friendly register style).
- Files/tables: result card component.
- Test: prints clean A4/80mm.
- Audit checkpoint: next M-audit.

## Step 51: Combined result: by type/subject/term filters
- Goal: Combined result: by type/subject/term filters.
- Files/tables: app/results.
- Test: filter math matches marks.
- Audit checkpoint: M7 audit.

## Step 52: Attendance cards: monthly + all-time
- Goal: Attendance cards: monthly + all-time.
- Files/tables: app/results/attendance.
- Test: % excludes holidays.
- Audit checkpoint: next M-audit.

## Step 53: Result share: WhatsApp text + image (canvas/card download)
- Goal: Result share: WhatsApp text + image (canvas/card download).
- Files/tables: share result actions.
- Test: text exact; image downloads.
- Audit checkpoint: next M-audit.

## Step 54: Fee plans: monthly/partial/installments/X-month upfront
- Goal: Fee plans: monthly/partial/installments/X-month upfront.
- Files/tables: app/fees/plans.
- Test: schedule sums = total.
- Audit checkpoint: next M-audit.

## Step 55: Fee collection entry + receipt (print)
- Goal: Fee collection entry + receipt (print).
- Files/tables: app/fees/collect.
- Test: receipt no. unique per org.
- Audit checkpoint: M8 audit.

## Step 56: Fee reminders settings ON/OFF per org + due list
- Goal: Fee reminders settings ON/OFF per org + due list.
- Files/tables: app/fees/reminders.
- Test: OFF hides all reminder actions.
- Audit checkpoint: next M-audit.

## Step 57: Collections dashboard + drill-down to student
- Goal: Collections dashboard + drill-down to student.
- Files/tables: app/fees.
- Test: today/month totals correct.
- Audit checkpoint: next M-audit.

## Step 58: Timetable builder: week grid per class/teacher/room
- Goal: Timetable builder: week grid per class/teacher/room.
- Files/tables: app/timetable.
- Test: saves slots.
- Audit checkpoint: next M-audit.

## Step 59: Clash warnings: teacher/class/room double-booking blocked+warned
- Goal: Clash warnings: teacher/class/room double-booking blocked+warned.
- Files/tables: clash checker.
- Test: fixture clash caught.
- Audit checkpoint: M8 audit.

## Step 60: Teacher personal timetable today-first + clash warnings visible
- Goal: Teacher personal timetable today-first + clash warnings visible.
- Files/tables: teacher timetable view.
- Test: clash banner shows.
- Audit checkpoint: next M-audit.

## Step 61: WhatsApp wa.me exact-number sender (unsaved numbers work)
- Goal: WhatsApp wa.me exact-number sender (unsaved numbers work).
- Files/tables: lib/whatsapp.ts.
- Test: digits-only strip +91? PK 92 logic tested.
- Audit checkpoint: next M-audit.

## Step 62: Ready templates: absent, leave-confirm, marks, result, announcement, marketing
- Goal: Ready templates: absent, leave-confirm, marks, result, announcement, marketing.
- Files/tables: templates seed/UI.
- Test: each renders with student fields.
- Audit checkpoint: next M-audit.

## Step 63: Personal template builder (save own, placeholders)
- Goal: Personal template builder (save own, placeholders).
- Files/tables: app/whatsapp/templates.
- Test: custom template sends correctly.
- Audit checkpoint: M9 audit.

## Step 64: Sent badge + WhatsApp log per student
- Goal: Sent badge + WhatsApp log per student.
- Files/tables: whatsapp log.
- Test: badge after send; log row exists.
- Audit checkpoint: next M-audit.

## Step 65: Student special link: enable/disable/regenerate
- Goal: Student special link: enable/disable/regenerate.
- Files/tables: profile link panel.
- Test: old link dies on regenerate.
- Audit checkpoint: next M-audit.

## Step 66: QR card for special link (download/print)
- Goal: QR card for special link (download/print).
- Files/tables: qr card component.
- Test: QR scans to link.
- Audit checkpoint: next M-audit.

## Step 67: Parent no-login view: latest performance only
- Goal: Parent no-login view: latest performance only.
- Files/tables: app/p/[token].
- Test: no other student data; disabled=404.
- Audit checkpoint: M9 audit.

## Step 68: Announcements + holiday/event announcement feed
- Goal: Announcements + holiday/event announcement feed.
- Files/tables: app/announcements.
- Test: feed newest first, org-scoped.
- Audit checkpoint: next M-audit.

## Step 69: Suggestions from everyone (student/teacher/staff) + responses
- Goal: Suggestions from everyone (student/teacher/staff) + responses.
- Files/tables: app/suggestions.
- Test: any role can post; org-scoped.
- Audit checkpoint: next M-audit.

## Step 70: Notifications centre (role-targeted)
- Goal: Notifications centre (role-targeted).
- Files/tables: app/notifications.
- Test: read/unread works.
- Audit checkpoint: next M-audit.

## Step 71: Activity + audit log UI with hierarchy filter
- Goal: Activity + audit log UI with hierarchy filter.
- Files/tables: app/audit.
- Test: cannot see above; Abdullah private rows hidden.
- Audit checkpoint: M10 audit.

## Step 72: Analytics graphs (Super/Principal/HR/Accounts) hide/show; teachers simple lists
- Goal: Analytics graphs (Super/Principal/HR/Accounts) hide/show; teachers simple lists.
- Files/tables: charts components.
- Test: toggle persists; teacher has no graphs.
- Audit checkpoint: next M-audit.

## Step 73: Global search: student/teacher/class/result everywhere
- Goal: Global search: student/teacher/class/result everywhere.
- Files/tables: topbar search.
- Test: one-click to profile heart.
- Audit checkpoint: next M-audit.

## Step 74: Export CSV: students, attendance, fees, results
- Goal: Export CSV: students, attendance, fees, results.
- Files/tables: export actions.
- Test: files open in Excel; org-scoped.
- Audit checkpoint: next M-audit.

## Step 75: Backup: full org JSON export + restore import
- Goal: Backup: full org JSON export + restore import.
- Files/tables: app/settings/backup.
- Test: round-trip restores counts.
- Audit checkpoint: M10 audit.

## Step 76: PWA: manifest, icons, offline shell, install prompt
- Goal: PWA: manifest, icons, offline shell, install prompt.
- Files/tables: public/manifest, sw.
- Test: Lighthouse installable-ish; phone add-to-home works.
- Audit checkpoint: next M-audit.

## Step 77: HR full: hiring/applicants, leave approve/reject, payroll run
- Goal: HR full: hiring/applicants, leave approve/reject, payroll run.
- Files/tables: app/hr/*.
- Test: leave decision audited.
- Audit checkpoint: next M-audit.

## Step 78: Teacher attendance + leave apply/approve flow
- Goal: Teacher attendance + leave apply/approve flow.
- Files/tables: app/hr/teacher-attendance.
- Test: present count matches.
- Audit checkpoint: next M-audit.

## Step 79: Admissions pipeline: enquiry → trial → admission → student
- Goal: Admissions pipeline: enquiry → trial → admission → student.
- Files/tables: app/admissions/pipeline.
- Test: stage moves audited.
- Audit checkpoint: M11 audit.

## Step 80: Library full: books, issue/return, overdue alert
- Goal: Library full: books, issue/return, overdue alert.
- Files/tables: app/library/full.
- Test: overdue list correct.
- Audit checkpoint: next M-audit.

## Step 81: Transport full: routes, assigned students, fees flag
- Goal: Transport full: routes, assigned students, fees flag.
- Files/tables: app/transport/full.
- Test: route list correct.
- Audit checkpoint: next M-audit.

## Step 82: Diary/homework broadcast per class
- Goal: Diary/homework broadcast per class.
- Files/tables: app/diary.
- Test: parents see via link latest.
- Audit checkpoint: next M-audit.

## Step 83: Exam month planner + admit-card list
- Goal: Exam month planner + admit-card list.
- Files/tables: app/exams/planner.
- Test: dates no clash warning.
- Audit checkpoint: M11 audit.

## Step 84: Reports pack: collection, attendance, performance (everyone analytics view)
- Goal: Reports pack: collection, attendance, performance (everyone analytics view).
- Files/tables: app/reports.
- Test: totals match dashboards.
- Audit checkpoint: next M-audit.

## Step 85: Settings: org profile, logo, receipt footer, whatsapp defaults, reminders master toggle
- Goal: Settings: org profile, logo, receipt footer, whatsapp defaults, reminders master toggle.
- Files/tables: app/settings.
- Test: saves; receipt reflects.
- Audit checkpoint: next M-audit.

## Step 86: Super Admin guide: schools checklist + demo trial creator
- Goal: Super Admin guide: schools checklist + demo trial creator.
- Files/tables: app/admin/guide, demo.
- Test: demo org created as trial labelled DEMO.
- Audit checkpoint: next M-audit.

## Step 87: Classes & sections CRUD (section A/B, room assign)
- Goal: Classes & sections CRUD (section A/B, room assign).
- Files/tables: app/classes.
- Test: sections list; student class picker uses it.
- Audit checkpoint: next M-audit.

## Step 88: Subjects CRUD per org/class
- Goal: Subjects CRUD per org/class.
- Files/tables: app/subjects.
- Test: subjects appear in tests/timetable.
- Audit checkpoint: next M-audit.

## Step 89: Rooms CRUD for timetable
- Goal: Rooms CRUD for timetable.
- Files/tables: app/rooms.
- Test: room picker works.
- Audit checkpoint: next M-audit.

## Step 90: Fee concession/discount + scholarship flag
- Goal: Fee concession/discount + scholarship flag.
- Files/tables: app/fees/concession.
- Test: discount math on receipt correct.
- Audit checkpoint: M11 audit.

## Step 91: Student documents & notes (private staff notes)
- Goal: Student documents & notes (private staff notes).
- Files/tables: profile documents tab.
- Test: notes org-scoped.
- Audit checkpoint: next M-audit.

## Step 92: Print centre: register, timetable, receipts, result cards list
- Goal: Print centre: register, timetable, receipts, result cards list.
- Files/tables: app/print.
- Test: all print views open.
- Audit checkpoint: next M-audit.

## Step 93: Full role walkthrough test script (all TEST users)
- Goal: Full role walkthrough test script (all TEST users).
- Files/tables: tests/role-walkthrough.md.
- Test: each role completes main job; log saved.
- Audit checkpoint: M12 audit.

## Step 94: Security re-audit: RLS 2-org, DGM readonly, private switch, expired trial, secret grep
- Goal: Security re-audit: RLS 2-org, DGM readonly, private switch, expired trial, secret grep.
- Files/tables: tests/security-audit.md.
- Test: all pass or fixed.
- Audit checkpoint: next M-audit.

## Step 95: Design audit: Impeccable/Taste/ECC 10-dim score, fix P0/P1
- Goal: Design audit: Impeccable/Taste/ECC 10-dim score, fix P0/P1.
- Files/tables: AUDIT.md.
- Test: no P0; slop checklist clean.
- Audit checkpoint: next M-audit.

## Step 96: Performance pass: indexes verify, pagination, image/card print check
- Goal: Performance pass: indexes verify, pagination, image/card print check.
- Files/tables: AUDIT.md perf section.
- Test: lists paginated; build Lighthouse ok.
- Audit checkpoint: M12 audit.

## Step 97: E2E smoke: login→attendance→result→fee→whatsapp→parent link
- Goal: E2E smoke: login→attendance→result→fee→whatsapp→parent link.
- Files/tables: tests/e2e-smoke.md.
- Test: golden path passes on live.
- Audit checkpoint: next M-audit.

## Step 98: Vercel production deploy + env (anon key, site URL) + live login verify
- Goal: Vercel production deploy + env (anon key, site URL) + live login verify.
- Files/tables: vercel project.
- Test: live URL loads; TEST logins work.
- Audit checkpoint: next M-audit.

## Step 99: Docs final: README runbook, TEST logins, restore-by-tag instructions
- Goal: Docs final: README runbook, TEST logins, restore-by-tag instructions.
- Files/tables: README.md.
- Test: tag v1.0.0; restore verified by checkout test.
- Audit checkpoint: M13 audit.

## Step 100: Final milestone report + handover checklist for Abdullah
- Goal: Final milestone report + handover checklist for Abdullah.
- Files/tables: HANDOVER.md.
- Test: all boxes evidenced with links/commits.
- Audit checkpoint: next M-audit.
