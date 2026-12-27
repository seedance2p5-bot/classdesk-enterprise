-- 0009 (v3.8.0): attendance reason column + reception whatsapp grants (applied live 2026-12-27)
alter table public.attendance add column if not exists reason text;
insert into public.perm_grants (id, organization_id, role, module, action, effect, scope, created_by)
select '11111111-0000-0000-0000-0000000000e001'::uuid, null, 'reception', 'whatsapp', a, 'allow', 'org', 'system'
from unnest(array['view','create','edit']) a
where not exists (select 1 from public.perm_grants g where g.organization_id is null and g.role='reception' and g.module='whatsapp' and g.action=a and g.effect='allow' and g.subject_type='role');
