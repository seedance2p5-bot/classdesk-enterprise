# ClassDesk Enterprise (PRIVATE)

Register, timetable, fees, tests/results and WhatsApp for tuition centres, academies, schools, colleges and solo teachers. Deep teal + gold register design, simple English.

Read: PRODUCT.md · DESIGN.md · AGENTS.md · PLAN.md (100 steps) · AUDIT.md · HANDOVER.md

## Run
```
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY (publishable)
npm run dev                  # http://localhost:3000
npm run build
```
Database: Supabase project Classdesk Enterprise `adxvrmybjeqmjttonsyu` — migrations in `supabase/migrations/`. RLS on every table, `organization_id` on every record.

TEST logins: see HANDOVER.md (password Test@1234 for demo accounts only).

Tags: v0.1 plan · v0.2 core · v0.3 audit fixes · v1.0.0 final. Never force-push.
