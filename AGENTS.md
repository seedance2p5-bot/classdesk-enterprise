# AGENTS.md — How every agent works here

## Fixed facts (never break)
- Supabase ONLY project `adxvrmybjeqmjttonsyu` (Classdesk Enterprise, Mumbai ap-south-1, org Schools Tuition Teachers). NEVER touch DarziBook/Tailors (`lwpkhjxxrqslsjyzzeno`) or any other project.
- GitHub ONLY private `seedance2p5-bot/classdesk-enterprise`. Commit per milestone, push after audited milestone, tag v0.1/v0.2/... Never force-push, never delete history, never make public.
- Vercel deploy production at milestones + end; verify live logins. Never put secrets in chat (TEST accounts excepted) or in git. `.env*` gitignored; service-role key server-only/Vercel env only, never `NEXT_PUBLIC_`.
- Current work branch only; do not switch/create branches unless told.

## Skills applied every step (read, do not install plugins)
- ECC `frontend-design-direction`: purpose/audience/tone/memoriable detail/constraints before UI; states table.
- ECC `design-system`: tokens in DESIGN.md; audit 10 dimensions at milestones.
- ECC `dashboard-builder`: start from operator questions, cut vanity panels, titles+units+thresholds.
- ECC `postgres-patterns`: `text` ids/`timestamptz`/`numeric` money, composite indexes (equality first), RLS on every table.
- ECC `database-migrations`: one migration per schema change, reversible notes, never edit applied migration — add new one.
- ECC `security-review` (in depth): RLS isolation test between two orgs, DGM read-only test, Super Admin private-switch test (others' audit must not contain him), no secret in client, input validation, least privilege.
- ECC `e2e-testing`: Playwright-style journeys per role with TEST users; test target must be verified project + synthetic data only.
- ECC `plan-orchestrate`: PLAN.md is source; each step carries goal/files/test/audit; fail closed if a step cannot be verified.
- Anthropic `frontend-design`: grounded in register/timetable/result-card world; two-pass plan then critique; restraint — boldness in one place.
- Impeccable: PRODUCT.md/DESIGN.md method; critique + audit P0-P3 each milestone; slop detector checklist (no purple-blue gradient, no cards-in-cards, no glass, no tile-over-every-heading).
- Taste Skill: art direction from brief words; plain simple English copy; browser check PC+mobile each milestone; biggest issue first.
- UI-UX Pro Max: education dashboard patterns, max info hierarchy for managers, minimal for teachers.

## Build rules
Thin vertical slices: each step works end-to-end (UI + data + test). Audit every 5–7 steps: build, RLS/security spot-check, browser check; fix before continuing. Simple English in all UI copy. `organization_id` on every record. Audit hierarchy: see only below you. Sample=`SAMPLE`, test users=`TEST` labels everywhere. Commit message: `step N: …` or `milestone vX.Y (steps A-B): …`.

## Report per milestone
Steps done · audit result · commit/tag · live URL · TEST logins (emails + TEST password only).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## PERMANENT AUDIT RULE (Abdullah, Phase 4)
After every 3-4 steps: AUDIT — told vs actually done, issues found, fixes. Apply ECC + ALL repo skills (ui-ux-pro-max, impeccable, anthropics frontend-design, taste-skill) from design, security, and every point of view. Tests alongside continuously. Report audit results each cycle in AUDIT.md + milestone report. FLEXIBILITY RULE: never hard-lock structure — gender/campus/section are OPTIONAL logical fields; boys class, girls class, mixed class, single campus, separate campuses, merged campuses must all work with the same code/data model.
