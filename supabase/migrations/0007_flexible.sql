-- 0007 FLEXIBILITY: gender + optional gender_mode/campus. Nothing locked:
-- single mixed campus (campus=''), separate boys/girls, or merged all work.
alter table public.students add column if not exists gender text default '' check(gender in ('','male','female'));
alter table public.classes add column if not exists gender_mode text default 'mixed' check(gender_mode in ('mixed','boys','girls'));
create index if not exists idx_students_gender on public.students(organization_id,gender);
-- Demo as CONFIGURATION: boys-campus college classes -> boys mode + male students; girls -> girls/female.
update public.classes set gender_mode=case campus when 'boys' then 'boys' when 'girls' then 'girls' else 'mixed' end
 where organization_id='33333333-3333-3333-3333-333333333333';
update public.students set gender=case campus when 'boys' then 'male' when 'girls' then 'female' else '' end
 where organization_id='33333333-3333-3333-3333-333333333333';
-- School + solo (no campus) stay mixed/optional ('') by default. campus stays OPTIONAL '' = main/merged.
-- RLS note: my_campus() is a VIEW FILTER (profile preference / campus switcher), not a lock.
-- campus='' rows (single or merged campus) are visible under every filter. Gender is never an RLS lock;
-- class gender_mode is app-level LOGIC (roster/add validation) only.
