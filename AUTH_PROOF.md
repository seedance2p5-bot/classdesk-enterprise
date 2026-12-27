# Auth proof — v3.2

Real `signInWithPassword` calls against production Supabase Auth (`adxvrmybjeqmjttonsyu`) executed server-side (pg_net from the project DB, production anon key — the same code path the browser uses). Password for every account: `Test@1234`. Pre-ship run: 56/56 HTTP 200 (first parallel burst hit GoTrue rate limits on 26 — all 26 then passed on throttled retry; 0 credential failures). **Post-deploy re-run (v3.2.0, dpl_4Cd91Zu76dYUaVZSPS41yXNQ2oMi READY, same production link): 56/56 HTTP 200** — evidence rows marked `detail='post-deploy v3.2 retest'` in auth_test_results (11 first-pass 429s all passed on throttled retry; 0 credential failures). Raw evidence table: `public.auth_test_results` (RLS-locked). Regression guard: `scripts/auth-smoke.mjs`.

| # | Email | Role | Landing | Result |
|---|---|---|---|---|
| 1 | abdullah@classdesk.test | super_admin | / Dashboard + Super Admin page | PASS (HTTP 200, token issued) |
| 2 | dgm@classdesk.test | sub_super_admin | /dgm DGM home | PASS (HTTP 200, token issued) |
| 3 | principal@classdesk.test | principal | / Today Board (school) | PASS (HTTP 200, token issued) |
| 4 | principal.college@classdesk.test | principal | / Today Board (college) | PASS (HTTP 200, token issued) |
| 5 | solo@classdesk.test | solo_teacher | / own students | PASS (HTTP 200, token issued) |
| 6 | t.biology@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 7 | t.biology2@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 8 | t.biology3@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 9 | t.chemistry@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 10 | t.chemistry2@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 11 | t.chemistry3@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 12 | t.computer@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 13 | t.computer2@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 14 | t.computer3@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 15 | t.english@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 16 | t.english2@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 17 | t.english3@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 18 | t.english4@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 19 | t.islamiyat@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 20 | t.islamiyat2@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 21 | t.islamiyat3@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 22 | t.maths@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 23 | t.maths2@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 24 | t.maths3@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 25 | t.maths4@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 26 | t.pakstudies@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 27 | t.pakstudies2@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 28 | t.pakstudies3@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 29 | t.physics@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 30 | t.physics2@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 31 | t.physics3@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 32 | t.physics4@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 33 | t.statistics@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 34 | t.statistics2@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 35 | t.statistics3@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 36 | t.urdu@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 37 | t.urdu2@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 38 | t.urdu3@classdesk.test | teacher | / today lectures, own classes only | PASS (HTTP 200, token issued) |
| 39 | teacher@classdesk.test | teacher | / today lectures (school) | PASS (HTTP 200, token issued) |
| 40 | teacher2@classdesk.test | teacher | / today lectures (org 2 isolation) | PASS (HTTP 200, token issued) |
| 41 | hr@classdesk.test | hr (school) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 42 | hr.college@classdesk.test | hr (college) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 43 | accountant@classdesk.test | accountant (school) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 44 | accountant.college@classdesk.test | accountant (college) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 45 | exam@classdesk.test | exam_controller (school) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 46 | exam.college@classdesk.test | exam_controller (college) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 47 | reception@classdesk.test | reception (school) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 48 | reception.college@classdesk.test | reception (college) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 49 | hod@classdesk.test | hod (school) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 50 | hod.medical@classdesk.test | hod Medical | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 51 | hod.ics@classdesk.test | hod ICS | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 52 | hod.eng@classdesk.test | hod Engineering | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 53 | library@classdesk.test | library (school) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 54 | library.college@classdesk.test | library (college) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 55 | transport@classdesk.test | transport (school) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |
| 56 | transport.college@classdesk.test | transport (college) | / own domain only (sidebar filtered) | PASS (HTTP 200, token issued) |

## Resume-verify runs (2026-12-27, v3.2.1)
- Fresh run on v3.2.0 production: 56/56 HTTP 200 (0 rate-limits), detail='resume-verify'.
- JWT portal checks (sign-in -> GET /rest/v1/profiles with issued token, all HTTP 200, correct role/org): abdullah@=super_admin, dgm@=sub_super_admin, principal.college@=principal/college org, accountant.college@=accountant/college org, t.maths@=teacher/college org, teacher2@=teacher/second org, solo@=solo_teacher.
- Post-deploy v3.2.1 (dpl_BX8eqY8YJtCEYnj1fMr8a2jwGEt2 READY): 56/56 HTTP 200 after throttled retry of 22 first-pass 429s (0 credential failures), detail='post-v321'. Tokens purged after each harvest.

## Post-v3.3.0 run (2026-12-27)
- Production dpl_4QSXvnTaXvNbY7FdsmUJJMZzgsfk READY (merge e9ab8a8). Fresh sign-ins: 56/56 HTTP 200 (13 first-pass 429s passed throttled retry; 0 credential failures), detail='post-v33'. Portal spot-checks: t.maths@=teacher/college org, teacher2@=teacher/second org (JWT->profile HTTP 200). Tokens purged after harvest.

## Post-v3.4.0 run (2026-12-27)
- Production dpl_Hh7X6TxkC8GjnPWzmLYN6Vk97G2d READY (merge a7be27e, PR#11). Fresh sign-ins: 56/56 HTTP 200 (42 first pass + 14 rate-limit 429s passed throttled retry; 0 credential failures), detail='post-v34'. Portal archetypes 7/7 HTTP 200 with correct role/org (abdullah@=super_admin/null, dgm@=sub_super_admin/null, principal.college@=principal/3333, accountant.college@=accountant/3333, t.maths@=teacher/3333, teacher2@=teacher/2222, solo@=solo_teacher/null), detail='post-v34-portal'. Tokens purged after harvest (net._http_response recent rows deleted; proof table dropped).
- Production dpl_91axZuSEoCngvx1Ye9pAR7svUH8f READY/PROMOTED (merge cccf4a7, PR#13, tag+Release v3.5.0). Fresh sign-ins post-v35: 56/56 HTTP 200 (43 first pass + 13 rate-limit 429s passed throttled retry; 0 credential failures). Portal archetypes post-v35-portal: 7/7 HTTP 200 correct role/org (abdullah@=super_admin/null, dgm@=sub_super_admin/null, principal.college@=principal/3333, accountant.college@=accountant/3333, t.maths@=teacher/3333, teacher2@=teacher/2222, solo@=solo_teacher/null). Tokens purged after harvest (net._http_response rows deleted; proof tables dropped).
- Production dpl_3Acb1b1JsEhHWDa8s5J6Cwa6bfzL READY/PROMOTED (merge df88a636, PR#15, tag+Release v3.6.0). Fresh sign-ins post-v36: 56/56 HTTP 200 (43 first pass + 13 rate-limit 429s passed throttled retry; 0 credential failures). Portal archetypes post-v36-portal: 7/7 HTTP 200 correct role/org (abdullah@=super_admin/null, dgm@=sub_super_admin/null, principal.college@=principal/3333, accountant.college@=accountant/3333, t.maths@=teacher/3333, teacher2@=teacher/2222, solo@=solo_teacher/null). Tokens purged after harvest (net._http_response rows deleted; proof tables dropped).
- Production dpl_GAZRgKC8MoQEWaragqaFaQsC9WSf READY/PROMOTED (merge a325fc1, PR#17, tag+Release v3.6.1, commit 57c08b6). Fresh sign-ins post-v361: 56/56 HTTP 200 (30 first pass + 26 rate-limit 429s passed throttled retry at pg_sleep(1.4); 0 credential failures), run keyed auth_proof_361. Portal check: abdullah@classdesk.test sign-in HTTP 200; profile row verified super_admin/level 100/organization_id NULL. Tokens purged after harvest (net._http_response rows deleted; proof table dropped).
- Production dpl_9oxAqNa5AZZ3oWgBjgSC2Sr7qH9w READY/PROMOTED (merge 86bff59, PR#19, tag+Release v3.7.0, commit 759c301). Fresh sign-ins post-v370: 56/56 HTTP 200 (30 first pass + 26 rate-limit 429s passed throttled retry at pg_sleep(1.4); 0 credential failures), run keyed auth_proof_370 (dropped after harvest; net._http_response token rows purged). Permission-system live verification via impersonated JWT claims (see PERMISSIONS.md): teacher has_perm(fees,*)=false + 0 fee rows under RLS; accountant fees view/collect=true, discount=false; Principal forward-grant fees/discount→accountant applied + read back true; Principal billing grant rejected ERROR 42501. Test grant row deleted, defaults intact (337 role grant rows).

## v3.8.0 — post-deploy login proof (2026-12-27)
- Method: pg_net password-grant sign-ins against production Auth for all 56 `@classdesk.test` accounts (batched, throttled retries for 3 rate-limited).
- Result: **56/56 HTTP 200**. Tokens purged from net._http_response; proof table dropped.
- Integrity after cleanup: perm_grants role rows = 340 (337 defaults + 3 reception WhatsApp); attendance.reason column present.

## v3.9.0 — post-deploy login proof (2026-12-27)
- Method: pg_net password-grant sign-ins (batches of 14) for all 56 `@classdesk.test` accounts against production Auth.
- Result: **56/56 HTTP 200** (first pass). Tokens purged; proof table dropped.
- Integrity: perm_grants role rows = 340; students = 577 (dedupe was rename-only); duplicate name groups = 0.

## v3.9.1 — post-deploy login proof (2026-12-27)
- Method: pg_net password-grant sign-ins (batches of 14) for all 56 `@classdesk.test` accounts.
- Result: **56/56 HTTP 200**. Tokens purged; proof table dropped.
- Integrity: perm_grants role rows = 340; students = 577; SAMPLE-prefixed student names = 0; demo orgs flagged = 3.

## v3.10.0 — post-deploy login proof (2026-12-27)
- Method: pg_net password-grant sign-ins (batches of 14, offsets 0/14/28/42) for all 56 `@classdesk.test` accounts against production Auth, after deployment `dpl_9DWm8JyNmeJsmAvR2STxQH1dZrbA` READY/PROMOTED at classdesk-enterprise.vercel.app.
- Result: **56/56 HTTP 200** (14/14 per batch, zero rate-limits). Tokens purged from net._http_response.
- New-teacher proof (same release): principal created a mobile-only teacher via the `create-teacher` Edge Function (HTTP 200, temp password returned) → teacher password-grant login 200 → own-period attendance insert 201 → other-class insert 403 (RLS 42501) → attendance request 201 → anon mobile lookup 200 → in-charge apply 201 → in-charge approval proven under UPDATE RLS (teacher self-approve blocked). Full table in SCENARIOS.md.
- Integrity: perm_grants role rows = 340; students = 577; SAMPLE-prefixed names = 0; demo orgs flagged = 3; attendance_requests cleaned to 0 after proof.
