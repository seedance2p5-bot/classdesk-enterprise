# HANDOVER for Abdullah

## Live now
- Preview (this chat): use the LIVE PREVIEW panel — log in with TEST accounts below.
- Vercel project created: `classdesk-enterprise` with Supabase env vars. To make public URL: Vercel dashboard → connect GitHub (Login Connection) → Import `seedance2p5-bot/classdesk-enterprise` → deploy branch `arena/234f0e22-classdesk-enterprise` (or merge the PR to main and deploy main). 1-time, 2 minutes.

## TEST logins — password for all: Test@1234
- abdullah@classdesk.test (Super Admin — change password after first login)
- dgm@classdesk.test (DGM view-only, 5% share)
- principal@classdesk.test · hr@classdesk.test · hod@classdesk.test
- accountant@classdesk.test · exam@classdesk.test · reception@classdesk.test
- teacher@classdesk.test · library@classdesk.test · transport@classdesk.test
- solo@classdesk.test (solo teacher, own students)
- teacher2@classdesk.test (second org — isolation test)
Parent demo link: `/p/sample-parent-ali` (Ali Hamza, SAMPLE)

## Try in 5 minutes
1. Login as teacher → Attendance → All present → Save.
2. Students → Ali Hamza → heart tabs (calendar, tests, fees, diary, WhatsApp).
3. Fees → take Rs 500 partial → print receipt.
4. WhatsApp → choose Absent template → Send (opens wa.me exact number).
5. Login as Abdullah → top bar switch into SAMPLE Sunrise Academy + Exam Controller view → Back button. Nobody sees this.
6. Login as DGM → only clients/collection/share, no edits.
7. Login as principal → Audit log shows only below-level entries.

## Restore any version
GitHub tags: v0.1 (plan), v0.2 (core app), v0.3 (audit fixes), v1.0.0 (final). Checkout tag = that code version. Database migrations in supabase/migrations/0001-0004.

## Data safety
Supabase ONLY Classdesk Enterprise adxvrmybjeqmjttonsyu (Mumbai). Repo PRIVATE. Never share service-role key.
