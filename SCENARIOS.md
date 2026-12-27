# SCENARIOS — real-user flows (v3.10.0)

The six flows below are implemented **and were verified live** against production
(Supabase `adxvrmybjeqmjttonsyu`) on 2026-12-27, on the same production link:
https://classdesk-enterprise.vercel.app

Screenshots (1440 PC + 390 mobile, harness `shot45.mjs`/`shot46.mjs`, files `v45-*`):
teachers list · add-teacher modal · permissions popup · locked teacher attendance ·
request modal · in-charge requests inbox · register · who-marked-what · login form.

---

## 1. Principal adds a teacher (real login) and classes

**Teachers → Add teacher** creates a working account, not just a profile:

- Full name (required)
- Mobile number — the teacher can log in with this number + password
- Email (optional — if blank and mobile is given, login works by mobile alone)
- Password (optional — blank generates one, shown **once** in the result popup with a Copy button)
- First class + subject (optional assignment), and **Class in-charge** checkbox for that class

Implementation: `create-teacher` Edge Function (service-role). Only
Principal / HOD / Super Admin may call it (caller JWT → profile role gate).
It creates the Auth user (email confirmed), the profile (role teacher, mobile
stored normalised `03xx… → 92xx…`), optional `teacher_assignments`, optional
`classes.incharge_id`, and an audit row `teacher_created`.

Classes are added from **Classes → Add class** as before (popup flow unchanged
and working).

## 2. Teacher logs in and marks ONLY his own period

- Login screen accepts **email OR mobile number** + password
  (mobile is resolved to the account email via `profiles.mobile`).
- Attendance class picker shows only his classes (assigned / timetable /
  in-charge). Direct marking is allowed only when:
  - he is the class **in-charge** of the selected class, or
  - he has a **timetable slot for that class on that weekday** ("Your period today" badge), or
  - he is a manager (principal/HOD/etc.) / solo teacher (own students).
- Otherwise the register is **view-only**: P/A/L/Lv buttons disabled, banner
  "Not your period today — marking locked", and a gold **Request to mark this
  class** button (see scenario 3).
- This is enforced twice: the UI lock **and** RLS. The attendance INSERT/UPDATE/DELETE
  policies (migration 0012) require, for teacher roles, in-charge-of-class OR an
  EXISTS timetable slot (teacher = me, same class, `day_of_week = ISODOW(date)`).

## 3. In-charge register + requests (approve / reject)

- The class in-charge (and principal/managers) see, for their class:
  - the month register grid (all periods/subjects), and
  - **"Who marked what"** — student, date, status, reason/note, marked-by name + time
    (backed by `attendance.marked_by`, `created_at`, `reason`).
- A subject teacher who cannot mark directly sends an **attendance request**
  (class, date, message; any P/A/L/Lv taps already made are attached as rows).
  Requests are stored in `attendance_requests` (migration 0011, RLS: requester,
  in-charge, principal/HOD/super can see/review).
- The in-charge (or principal/HOD) gets an **Attendance requests** inbox on the
  Attendance page (pending count badge) plus a bell notification. **Approve & apply**
  writes the rows onto the register and marks the request approved; **Reject**
  notifies the teacher. The requester sees statuses under "My requests".
- A teacher can never approve his own request (RLS `reviewed_by = auth.uid()` +
  in-charge/principal-only UPDATE policy — proven live, see evidence).

## 4. Simple per-teacher permissions (inside the org)

Every teacher card has a **Permissions** button opening simple switches per
module: **Off / View / Edit**. Untouched, sensible teacher defaults apply —
no setup needed:

- Edit: Attendance, Tests & marks, Diary, WhatsApp
- View: Students, Teachers, Classes, Results, Library, Timetable, Notices
- **Off: Fees** (teachers never see fee money by default), Admissions, HR,
  Payroll, Transport, Reports, Settings, Audit, Billing, Permissions

Saving writes user-scoped grants (`subject_type=user`, scope `own`) and takes
effect immediately for that teacher only. **Reset to teacher defaults** clears
them. The full fine-grained matrix (every action/scope/expiry) remains on the
Permissions page.

## 5. Every account: login (email or mobile), change password, sign out

- Login: email **or** mobile number + password (normalises local `03xx…` to
  international `92xx…`; both forms tried).
- Avatar menu (top-right, every role): profile name/email/role, **My profile**,
  Settings, **Change password** (new + repeat, min 8 chars, via
  `supabase.auth.updateUser`), **Log out**. Session ends cleanly on sign-out.

## 6. Principal sees teacher activity on re-login

Teacher actions write audit rows (actor name/role, time, detail) visible to the
principal in **Audit log** (below-hierarchy) and, for requests, to the other
party as a notification:

- `teacher_created` — "Scenario Teacher Maths (…) login created by College Principal"
- `attendance_marked` — class + date + P/A/L/Lv counts (now includes class name)
- `attendance_request_sent / _approved / _rejected` — class, date, requester, reviewer

Attendance rows themselves carry `marked_by` + `created_at/updated_at`, shown in
"Who marked what" for in-charge/principal.

---

## Live end-to-end evidence (2026-12-27, pg_net against production)

Exact flow requested, executed with real tokens (principal → new teacher →
in-charge):

| Step | Call | Result |
|---|---|---|
| Principal sign-in | password grant | 200 |
| Create teacher (mobile-only, class+subject assigned) | `create-teacher` Edge Function | **200** `{id, 923215550101@phone.classdesk.app, temp_password}` |
| Principal adds Sunday period-2 slot for the teacher | REST insert `timetable_slots` | 201 |
| Teacher sign-in (generated email + temp password) | password grant | 200 |
| Teacher marks own-period attendance (Sun, own class) | REST insert `attendance` | **201** |
| Teacher marks **other class** attendance | REST insert `attendance` | **403** RLS `42501` — blocked |
| Teacher sends request (Mon — no slot that weekday, assignment exists) | REST insert `attendance_requests` | **201** |
| Anon mobile lookup (phone-login path) | REST GET `profiles?mobile=eq.…` | 200 returns email |
| In-charge sign-in (Teacher English) | password grant | 200 |
| In-charge applies requested rows | REST upsert `attendance` | 201 |
| Approval under RLS (`SET ROLE authenticated` + JWT claims*) | UPDATE `attendance_requests` | teacher self-approve → **0 rows (blocked)**; in-charge approve → `status=approved, reviewed_by=Teacher English` |
| Principal visibility | audit_log + attendance read | `teacher_created` row by College Principal; register shows 12-27 marked by Scenario Teacher |

\* This project's pg_net build has no `http_patch` (get/post/delete only) and
PostgREST here ignores `X-HTTP-Method-Override` (a principal PATCH probe also
returned 403-as-insert), so the UPDATE policy was exercised directly in SQL
with the caller's JWT claims — the same policy the app's supabase-js PATCH hits.

Edge Function note: the first two deploys (jsr/esm.sh imports) failed to boot
(503 BOOT_ERROR); isolated with a zero-import ping (200) and rewritten with
**zero imports** (raw fetch to Auth Admin + PostgREST). Source:
`supabase/functions/create-teacher/index.ts`.

Cleanup after proof: proof attendance/request/slot rows deleted, pg_net token
responses purged, proof table dropped, ping function deleted. The scenario
teacher profile remains but is `is_test=true, is_active=false`. Class
"Inter Part 1 - Engineering - Regular - Girls" in-charge is now Teacher English
(demo configuration).

Post-deploy regression: all 56 demo logins re-proven (see AUTH_PROOF.md, v3.10.0).
