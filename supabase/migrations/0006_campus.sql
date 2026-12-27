-- 0006 campus partition (same org) + profile campus preference
alter table public.classes add column if not exists campus text default '' check(campus in ('','boys','girls'));
alter table public.students add column if not exists campus text default '' check(campus in ('','boys','girls'));
alter table public.timetable_slots add column if not exists campus text default '';
alter table public.profiles add column if not exists campus_pref text default 'all' check(campus_pref in ('all','boys','girls'));
alter table public.organizations add column if not exists boys_timing text default '08:00-14:00';
alter table public.organizations add column if not exists girls_timing text default '09:00-15:00';
create index if not exists idx_classes_campus on public.classes(organization_id,campus);
create index if not exists idx_students_campus on public.students(organization_id,campus);
create or replace function public.my_campus() returns text language sql security definer stable as $$ select coalesce((select campus_pref from public.profiles where id=auth.uid()),'all') $$;
-- campus-partitioned SELECT for classes/students (other tables stay org-scoped; app also filters)
drop policy if exists sel_classes on public.classes;
create policy sel_classes on public.classes for select using (public.is_super() or owner_id=auth.uid() or (organization_id=public.my_org() and (public.my_campus()='all' or campus='' or campus=public.my_campus())));
drop policy if exists sel_students on public.students;
create policy sel_students on public.students for select using (public.is_super() or owner_id=auth.uid() or (organization_id=public.my_org() and (public.my_campus()='all' or campus='' or campus=public.my_campus())));
