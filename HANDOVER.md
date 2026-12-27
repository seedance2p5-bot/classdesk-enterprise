# HANDOVER for Abdullah

## Live now
- Preview (this chat): use the LIVE PREVIEW panel — log in with TEST accounts below.
- **Permanent production link: https://classdesk-enterprise.vercel.app** (Vercel project classdesk-enterprise, auto-deploys on every merge to main). First production deployment verified READY.

## TEST logins — password for all: Test@1234
- abdullah@classdesk.test (Super Admin — change password after first login)
- dgm@classdesk.test (DGM view-only, 5% share)
- principal@classdesk.test · hr@classdesk.test · hod@classdesk.test
- accountant@classdesk.test · exam@classdesk.test · reception@classdesk.test
- teacher@classdesk.test · library@classdesk.test · transport@classdesk.test
- solo@classdesk.test (solo teacher, own students)
- teacher2@classdesk.test (second org — isolation test)
College demo logins (password Test@1234): principal.college@ · hod.medical@ · hod.ics@ · hod.eng@ · hr.college@ · accountant.college@ · exam.college@ · reception.college@ · library.college@ · transport.college@ · t.english@ t.urdu@ t.islamiyat@ t.pakstudies@ t.computer@ t.physics@ t.maths@ t.biology@ t.chemistry@ t.statistics@classdesk.test (subject teachers). Demo College v3 (one college, two campuses): Boys campus 08:00-14:00 + Girls campus 09:00-15:00. Inter Part1/2 × Medical/ICS/Engineering × Summer Camp (2026-06-15 / 2026-06-22) + Regular × Boys/Girls = 24 classes, 528 students (264+264). 33 teacher accounts (3-4 per subject: t.english@, t.english2@... t.statistics3@classdesk.test), zero double-booking. Principal/departments: use the Campus switcher in the top bar — it is only a view filter, NOT a lock. v3.1 flexibility: every class can be Mixed, Boys-only or Girls-only and campus can be single/merged (Settings → Add class). Students have ♂/♀ gender; boys/girls class rosters filter logically, mixed shows everyone. Super Admin can Inject/Remove Demo Data on the Super Admin page anytime.
Parent demo links: /p/sample-parent-ali · /p/demo-college-p111 (first college batch first student)

## Try in 5 minutes
1. Login as teacher → Attendance → All present → Save.
2. Students → Ali Hamza → heart tabs (calendar, tests, fees, diary, WhatsApp).
3. Fees → take Rs 500 partial → print receipt.
4. WhatsApp → choose Absent template → Send (opens wa.me exact number).
5. Login as Abdullah → top bar switch into SAMPLE Sunrise Academy + Exam Controller view → Back button. Nobody sees this.
6. Login as DGM → only clients/collection/share, no edits.
7. Login as principal → Audit log shows only below-level entries.

## Restore any version
GitHub tags/releases: v1.0 (Steps 0-100), v2.0 (maximum demo enterprise dataset). Checkout tag = that code version. Database migrations in supabase/migrations/0001-0005. Demo data: Settings → Add/Remove Demo Data (removes only is_demo rows).

## Data safety
Supabase ONLY Classdesk Enterprise adxvrmybjeqmjttonsyu (Mumbai). Repo PRIVATE. Never share service-role key.
