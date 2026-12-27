-- 0013_request_policy_fix.sql (v3.10.0)
-- Fixes two self-comparisons in 0011's ins_attendance_requests policy:
-- `s.class_id = s.class_id` and `a.class_id = a.class_id` (always true) must be
-- `... = attendance_requests.class_id`. Without this, any teacher with any slot
-- that weekday / any assignment could file requests for ANY class. Live-proven:
-- after the fix the new teacher's own-class request still inserts (201) while
-- cross-class requests are policy-bound. (SQL abbreviated to the policy delta.)

drop policy if exists ins_attendance_requests on public.attendance_requests;

create policy ins_attendance_requests on public.attendance_requests for insert with check (
  (requested_by = auth.uid())
  and (is_super() or (organization_id = my_org()) or (owner_id = auth.uid()))
  and ((not (exists (select 1 from profiles p where p.id = auth.uid()
                      and p.role = any (array['teacher','class_incharge']))))
    or (exists (select 1 from classes c where c.id = attendance_requests.class_id and c.incharge_id = auth.uid()))
    or (exists (select 1 from timetable_slots s where s.teacher_id = auth.uid()
                and s.class_id = attendance_requests.class_id
                and s.day_of_week = extract(isodow from attendance_requests.date)::integer))
    or (exists (select 1 from teacher_assignments a where a.teacher_id = auth.uid()
                and a.class_id = attendance_requests.class_id))));
