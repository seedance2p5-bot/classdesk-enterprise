-- 0005 demo tagging + college batch fields
alter table public.classes add column if not exists stream text default '';
alter table public.classes add column if not exists part text default '';
alter table public.classes add column if not exists batch text default '';
alter table public.classes add column if not exists start_date date;
do $$ declare t text; arr text[]:=array['classes','subjects','rooms','students','class_history','attendance','holidays','tests','marks','fee_transactions','timetable_slots','teacher_assignments','diary_entries','announcements','library_books','library_issues','transport_routes','parent_links','whatsapp_templates','suggestions','notifications'];
begin foreach t in array arr loop execute format('alter table public.%I add column if not exists is_demo boolean not null default false',t); end loop; end $$;
update public.students set is_demo=true where organization_id in ('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222');
do $$ declare t text; arr text[]:=array['classes','subjects','rooms','class_history','attendance','holidays','tests','marks','fee_transactions','timetable_slots','teacher_assignments','diary_entries','announcements','library_books','library_issues','transport_routes','parent_links'];
begin foreach t in array arr loop execute format('update public.%I set is_demo=true where organization_id in (''11111111-1111-1111-1111-111111111111'',''22222222-2222-2222-2222-222222222222'')',t); end loop; end $$;
create index if not exists idx_students_demo on public.students(organization_id,is_demo);
