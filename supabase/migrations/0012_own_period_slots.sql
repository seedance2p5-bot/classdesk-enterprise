-- 0012_own_period_slots.sql (v3.10.0)
-- A subject teacher may write attendance directly ONLY for his own period:
-- a timetable slot (teacher = me, same class, weekday = ISODOW of the row date),
-- or for a class where he is the in-charge. Everyone else (principal, managers,
-- super) unchanged; solo teachers keep the owner path. Class in-charge sees and
-- approves everything for his class; other teachers use attendance_requests.
-- (Applied live together with 0011; SQL abbreviated here to the policy delta.)

drop policy if exists ins_attendance on public.attendance;
drop policy if exists upd_attendance on public.attendance;
drop policy if exists del_attendance on public.attendance;

create policy ins_attendance on public.attendance for insert with check (
  can_write() and (is_super() or (organization_id = my_org()) or (owner_id = auth.uid()))
  and ((owner_id = auth.uid())
    or (not (exists (select 1 from profiles p where p.id = auth.uid()
                     and p.role = any (array['teacher','class_incharge']))))
    or (exists (select 1 from classes c where c.id = attendance.class_id and c.incharge_id = auth.uid()))
    or (exists (select 1 from timetable_slots ts where ts.teacher_id = auth.uid()
                and ts.class_id = attendance.class_id
                and ts.day_of_week = extract(isodow from attendance.date)::int)));

create policy upd_attendance on public.attendance for update
  using (can_write() and (is_super() or (organization_id = my_org()) or (owner_id = auth.uid())))
  with check (can_write() and (is_super() or (organization_id = my_org()) or (owner_id = auth.uid()))
    and ((owner_id = auth.uid())
      or (not (exists (select 1 from profiles p where p.id = auth.uid()
                       and p.role = any (array['teacher','class_incharge']))))
      or (exists (select 1 from classes c where c.id = attendance.class_id and c.incharge_id = auth.uid()))
      or (exists (select 1 from timetable_slots ts where ts.teacher_id = auth.uid()
                  and ts.class_id = attendance.class_id
                  and ts.day_of_week = extract(isodow from attendance.date)::int))));

create policy del_attendance on public.attendance for delete using (
  can_write() and (is_super() or (organization_id = my_org()) or (owner_id = auth.uid()))
  and ((owner_id = auth.uid())
    or (not (exists (select 1 from profiles p where p.id = auth.uid()
                     and p.role = any (array['teacher','class_incharge']))))
    or (exists (select 1 from classes c where c.id = attendance.class_id and c.incharge_id = auth.uid()))
    or (exists (select 1 from timetable_slots ts where ts.teacher_id = auth.uid()
                and ts.class_id = attendance.class_id
                and ts.day_of_week = extract(isodow from attendance.date)::int))));
