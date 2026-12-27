# PRODUCT.md — ClassDesk Enterprise

## What it is
ClassDesk Enterprise is one register book, timetable diary, fee ledger and result-card maker for Pakistani tuition centres, academies, schools and colleges — plus solo teachers who teach anywhere. Deep teal + gold, like a school register cover. Simple English. No clutter.

## Who uses it (roles)
- **Super Admin: Abdullah** — full control. Adds organisations/teachers, assigns/removes permissions, trial days +/-, payment = paid days +/-, reduces days, sees all students/performance, guides schools. Switches into any org/role/teacher/student view **without logout**. His movement is private: not shown to anyone, not in others' audit, not to DGM.
- **Sub Super Admin: DGM — VIEW ONLY.** Sees clients, trial/paid status, collection, his share only. Cannot change anything. Trust-building by design (read-only enforced in UI + DB policy intent).
- **Principal** — today attendance, active students, collection today/month, teachers present, alerts, graphs, drill-down to class/student.
- **HR** — hiring, teacher attendance, leave approve/reject, payroll, timetable organiser.
- **Accountant** — partial / installment / monthly / X-month fees, receipts, reminders on/off.
- **Exam Controller** — tests schedule, marks, result cards.
- **Reception / Admissions** — enquiries, admissions, student records.
- **HOD, Class In-charge** — department/classes, records, results.
- **Library, Transport** — books/issues; routes/students.
- **Org Teacher** — subject specialist, assigned classes only, personal timetable (today's lectures first), clash warnings (teacher/class/room).
- **Solo Teacher** — no organisation: own students, attendance, tests, fees anywhere he teaches.
- **Parent** — no-login student special link / QR card: latest performance only.

## Core jobs (in order)
1. Mark attendance in one tap (Present/Absent/Late/Leave), edit past, monthly register.
2. Find any student instantly (global search) and open the student profile heart.
3. Record tests, enter marks, print/share result cards (single, combined, by type/subject/term; monthly/all-time attendance cards).
4. Take fees in part or installments, give receipt, remind on WhatsApp — or turn reminders off.
5. Message parents on WhatsApp by real number (wa.me), even if unsaved. Text first.
6. Build timetable with clash warnings.
7. Run trial/paid subscription per organisation from Super Admin.
8. See "who changed what" — audit only **below** you, never above. Assignable per person.

## Student profile heart (centre of product)
Class history · full-year attendance calendar · tests/marks/passed · diary · fees · parent WhatsApp in one click · transfer/promotion. One click to anywhere from here.

## Non-negotiables
- Multi-tenant: `organization_id` on every record. RLS isolation in database. One org can never see another (tested).
- Supabase only: project **Classdesk Enterprise `adxvrmybjeqmjttonsyu`**, org "Schools Tuition Teachers", ap-south-1 Mumbai. Never DarziBook/TailorApp (`lwpkhjxxrqslsjyzzeno`).
- GitHub private `seedance2p5-bot/classdesk-enterprise` only. Tags v0.1, v0.2 … restore any version. Never force-push, never public.
- Vercel production deploy at milestones; verify live logins.
- Sample data always labelled `SAMPLE`. Test users always labelled `TEST`.
- Holidays (gazetted): whole org or specific class, reason + announcement; excluded from attendance %.

## Success looks like
A teacher opens phone at 4pm, taps Present for 30 students in under a minute. A principal sees today collection + absent list before calling parents. Abdullah adds a 14-day trial from his house in one tap and switches into that school to check a result card — nobody sees him there.
