# Changelog

## v1.0 — Steps 0–100 (snapshot tag v1.0.0)
Complete multi-tenant ClassDesk Enterprise: Supabase RLS org isolation, all roles (Super Admin private view-switch, DGM view-only, Principal/HR/Accounts/Exam/Reception/HOD/Library/Transport/Teacher/Solo/Parent), student heart, one-tap attendance + holiday exclusion, tests/results, fees/receipts, timetable clashes, WhatsApp wa.me templates, parent QR link, audit hierarchy, trial/subscription engine, PWA, CSV import/export, backup. SAMPLE seed + TEST users.

## v1.1 — Real-data hardening (pre-v2.0)
- Demo data injectable/removable per organisation (`is_demo` tags); removal deletes only demo rows, real rows untouched (Settings → Demo Data).
- Teacher role-accurate scoping: teachers see only assigned/in-charge classes data in app datasets.
- College batch fields on classes (stream/part/batch/start_date) for v2.0 demo dataset.

## v2.0 — Maximum demo enterprise dataset
Demo College (216 students, 12 batches, 10 subjects/teachers, full attendance/tests/fees/timetable/diary), Demo School, solo-teacher demo, role-accurate teacher scoping, departments+permissions seeded. Production: https://classdesk-enterprise.vercel.app (auto-deploy on main).
