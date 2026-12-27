-- ClassDesk Enterprise 0001 core: orgs, profiles, departments, permissions, subscription payments, audit
create extension if not exists pgcrypto;
create table if not exists public.organizations(
 id uuid primary key default gen_random_uuid(), name text not null,
 org_type text not null default 'tuition_centre' check(org_type in ('tuition_centre','academy','school','college','solo')),
 city text default '', phone text default '', whatsapp text default '',
 trial_end date, paid_until date, status text not null default 'trial' check(status in ('trial','paid','expired','disabled')),
 fee_reminders_on boolean not null default true, receipt_footer text default '', logo_text text default '',
 created_at timestamptz not null default now());
create table if not exists public.departments(id uuid primary key default gen_random_uuid(),organization_id uuid references public.organizations(id) on delete cascade,name text not null,description text default '',created_at timestamptz not null default now(),unique(organization_id,name));
create table if not exists public.profiles(id uuid primary key,email text unique not null,full_name text not null default '',role text not null,level int not null default 50,organization_id uuid references public.organizations(id) on delete set null,department_id uuid references public.departments(id) on delete set null,can_see_audit_below boolean not null default false,dgm_share_pct numeric(6,2) not null default 0,is_test boolean not null default false,is_active boolean not null default true,created_at timestamptz not null default now());
create table if not exists public.permissions(id uuid primary key default gen_random_uuid(),organization_id uuid references public.organizations(id) on delete cascade,profile_id uuid not null references public.profiles(id) on delete cascade,permission text not null,granted boolean not null default true,unique(profile_id,permission));
create table if not exists public.subscription_payments(id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete cascade,amount numeric(12,2) not null default 0,days_delta int not null default 0,note text default '',recorded_by uuid,created_at timestamptz not null default now());
create table if not exists public.audit_log(id uuid primary key default gen_random_uuid(),organization_id uuid references public.organizations(id) on delete cascade,actor_id uuid,actor_name text default '',actor_role text default '',actor_level int default 0,action text not null,entity text default '',detail text default '',created_at timestamptz not null default now());
create index idx_profiles_org on public.profiles(organization_id,role);
create index idx_audit_org_actor on public.audit_log(organization_id,actor_level,created_at desc);
create index idx_subpay_org on public.subscription_payments(organization_id,created_at desc);
create or replace function public.my_org() returns uuid language sql security definer stable as $$ select organization_id from public.profiles where id=auth.uid() $$;
create or replace function public.my_role() returns text language sql security definer stable as $$ select role from public.profiles where id=auth.uid() $$;
create or replace function public.my_level() returns int language sql security definer stable as $$ select coalesce((select level from public.profiles where id=auth.uid()),0) $$;
create or replace function public.is_super() returns boolean language sql security definer stable as $$ select coalesce((select role='super_admin' from public.profiles where id=auth.uid()),false) $$;
create or replace function public.can_write() returns boolean language sql security definer stable as $$ select coalesce((select role<>'sub_super_admin' from public.profiles where id=auth.uid()),false) $$;
