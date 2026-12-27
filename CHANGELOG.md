# Changelog

## v1.0 — Steps 0–100 (snapshot tag v1.0.0)
Complete multi-tenant ClassDesk Enterprise: Supabase RLS org isolation, all roles (Super Admin private view-switch, DGM view-only, Principal/HR/Accounts/Exam/Reception/HOD/Library/Transport/Teacher/Solo/Parent), student heart, one-tap attendance + holiday exclusion, tests/results, fees/receipts, timetable clashes, WhatsApp wa.me templates, parent QR link, audit hierarchy, trial/subscription engine, PWA, CSV import/export, backup. SAMPLE seed + TEST users.

## v1.1 — Real-data hardening (pre-v2.0)
- Demo data injectable/removable per organisation (`is_demo` tags); removal deletes only demo rows, real rows untouched (Settings → Demo Data).
- Teacher role-accurate scoping: teachers see only assigned/in-charge classes data in app datasets.
- College batch fields on classes (stream/part/batch/start_date) for v2.0 demo dataset.

## v2.0 — Maximum demo enterprise dataset
Demo College (216 students, 12 batches, 10 subjects/teachers, full attendance/tests/fees/timetable/diary), Demo School, solo-teacher demo, role-accurate teacher scoping, departments+permissions seeded. Production: https://classdesk-enterprise.vercel.app (auto-deploy on main).

## v3.0 — Campus college hierarchy (Phase 3)
One college, two campuses (Boys 08:00-14:00 / Girls 09:00-15:00) as partitions (migration 0006 campus fields + RLS my_campus() + app switcher for Principal/departments). 24 classes, 528 students (264 per campus), 33 teacher accounts (3-4 per subject, incl. Statistics), zero teacher double-booking verified, full timetables/attendance/tests/fees/diary. Department accounts (Accounts/HR/Admissions/Library/Transport) see their domain (+principal grants). Demo inject/remove in trial+paid, Super Admin inject anytime; real-row survival re-proven at scale (demo_proof_log).

## v3.1 — Flexibility correction (Phase 4)
Gender (male/female/not-set) + optional per-class gender_mode (mixed/boys/girls) + optional campus ('' = single/merged). Logic only in lib/flex.ts: boys class shows/adds boys, girls class girls, mixed everyone; unset gender fits anywhere (flagged ?); teacher assignments flexible across any class/campus. Migration 0007; demo Boys+Girls college kept as configuration. SQL savepoint proof: separate, mixed and merged all verified. Permanent audit rule (every 3-4 steps, ECC + all skills) recorded in AGENTS.md/AUDIT.md.
