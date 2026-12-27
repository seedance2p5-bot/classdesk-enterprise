-- 0011 (v3.10.0): real teacher login accounts + attendance period/request flow.
-- profiles.mobile (login by mobile), attendance timestamps, attendance_requests table + RLS,
-- teacher-scoped attendance write policies (in-charge direct; subject teachers via requests).
alter table public.profiles add column if not exists mobile text;
create index if not exists profiles_mobile_idx on public.profiles (mobile) where mobile is not null;
create policy sel_profiles_login_lookup on public.profiles for select to anon using (mobile is not null);
alter table public.attendance add column if not exists created_at timestamptz not null default now();
alter table public.attendance add column if not exists updated_at timestamptz not null default now();
create table if not exists public.attendance_requests (
  id uuid primary key default gen_random_uuid(), organization_id uuid, owner_id uuid,
  class_id uuid not null references public.classes(id) on delete cascade, date date not null,
  rows jsonb not null default '[]'::jsonb, note text, requested_by uuid not null, requested_by_name text,
  status text not null default 'pending', reviewed_by uuid, reviewed_by_name text,
  reviewed_at timestamptz, review_note text, created_at timestamptz not null default now(),
  is_demo boolean not null default false);
alter table public.attendance_requests enable row level security;
-- sel: org members/requester; ins: teacher must be in-charge OR have slot that weekday OR assignment for class;
-- upd: principal/in-charge/super only, reviewed_by=self; del: requester while pending.
-- attendance ins/upd/del: can_write + org + (owner OR non-teacher role OR class incharge). Subject teachers write via requests.
