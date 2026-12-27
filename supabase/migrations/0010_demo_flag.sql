-- 0010 (v3.9.1): org is_demo flag so UI shows ONE 'Demo data' pill instead of SAMPLE on every name.
-- Applied live 2026-12-27 together with rename-only cleanup (orgs/students/profiles/classes/books/
-- announcements/tests/diary titles + fee receipt prefixes stripped of SAMPLE/TEST). Counts/IDs unchanged.
alter table public.organizations add column if not exists is_demo boolean not null default false;
update public.organizations set is_demo = true where name in ('City College', 'City School', 'Riverside Academy');
