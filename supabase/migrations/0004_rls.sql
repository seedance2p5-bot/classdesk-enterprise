-- 0004 RLS every table
create or replace function public.my_can_audit() returns boolean language sql security definer stable as $$ select coalesce((select can_see_audit_below from public.profiles where id=auth.uid()),false) $$;
do $$ declare t text; org_tables text[]:=array['departments','permissions','classes','subjects','rooms','students','class_history','attendance','holidays','tests','marks','fee_transactions','timetable_slots','teacher_assignments','whatsapp_templates','whatsapp_log','announcements','suggestions','notifications','parent_links','leaves','applicants','library_books','library_issues','transport_routes','transport_students','diary_entries'];
begin
 foreach t in array org_tables loop
  execute format('alter table public.%I enable row level security',t);
  execute format('drop policy if exists sel_%I on public.%I',t,t);
  execute format('create policy sel_%I on public.%I for select using (public.is_super() or organization_id=public.my_org() or owner_id=auth.uid())',t,t);
  execute format('drop policy if exists ins_%I on public.%I',t,t);
  execute format('create policy ins_%I on public.%I for insert with check (public.can_write() and (public.is_super() or organization_id=public.my_org() or owner_id=auth.uid()))',t,t);
  execute format('drop policy if exists upd_%I on public.%I',t,t);
  execute format('create policy upd_%I on public.%I for update using (public.can_write() and (public.is_super() or organization_id=public.my_org() or owner_id=auth.uid())) with check (public.can_write() and (public.is_super() or organization_id=public.my_org() or owner_id=auth.uid()))',t,t);
  execute format('drop policy if exists del_%I on public.%I',t,t);
  execute format('create policy del_%I on public.%I for delete using (public.can_write() and (public.is_super() or organization_id=public.my_org() or owner_id=auth.uid()))',t,t);
 end loop; end $$;
alter table public.organizations enable row level security;
drop policy if exists org_sel on public.organizations; create policy org_sel on public.organizations for select using (public.is_super() or id=public.my_org() or public.my_role()='sub_super_admin');
drop policy if exists org_ins on public.organizations; create policy org_ins on public.organizations for insert with check (public.is_super());
drop policy if exists org_upd on public.organizations; create policy org_upd on public.organizations for update using (public.is_super() or (id=public.my_org() and public.my_level()>=80 and public.can_write())) with check (public.is_super() or (id=public.my_org() and public.my_level()>=80 and public.can_write()));
drop policy if exists org_del on public.organizations; create policy org_del on public.organizations for delete using (public.is_super());
alter table public.profiles enable row level security;
drop policy if exists prof_sel on public.profiles; create policy prof_sel on public.profiles for select using (id=auth.uid() or public.is_super() or organization_id=public.my_org() or public.my_role()='sub_super_admin');
drop policy if exists prof_ins on public.profiles; create policy prof_ins on public.profiles for insert with check (id=auth.uid() or public.is_super() or (public.can_write() and organization_id=public.my_org()));
drop policy if exists prof_upd on public.profiles; create policy prof_upd on public.profiles for update using (id=auth.uid() or public.is_super() or (public.can_write() and organization_id=public.my_org() and public.my_level()>level)) with check (public.is_super() or (public.can_write() and organization_id=public.my_org()) or id=auth.uid());
drop policy if exists prof_del on public.profiles; create policy prof_del on public.profiles for delete using (public.is_super());
alter table public.subscription_payments enable row level security;
drop policy if exists subpay_sel on public.subscription_payments; create policy subpay_sel on public.subscription_payments for select using (public.is_super() or organization_id=public.my_org() or public.my_role()='sub_super_admin');
drop policy if exists subpay_ins on public.subscription_payments; create policy subpay_ins on public.subscription_payments for insert with check (public.is_super());
drop policy if exists subpay_upd on public.subscription_payments; create policy subpay_upd on public.subscription_payments for update using (public.is_super()) with check (public.is_super());
alter table public.audit_log enable row level security;
drop policy if exists audit_sel on public.audit_log; create policy audit_sel on public.audit_log for select using (public.is_super() or (organization_id=public.my_org() and public.my_can_audit() and actor_level<public.my_level()));
drop policy if exists audit_ins on public.audit_log; create policy audit_ins on public.audit_log for insert with check (actor_id=auth.uid() and public.can_write());
-- DGM collection visibility: fee_transactions read for sub_super via extra policy
drop policy if exists fee_sel_dgm on public.fee_transactions; create policy fee_sel_dgm on public.fee_transactions for select using (public.my_role()='sub_super_admin');
-- parent view RPC
create or replace function public.parent_view(tok text) returns jsonb language plpgsql security definer as $$
declare s public.students; l public.parent_links; result jsonb;
begin
 select * into l from public.parent_links where token=tok and enabled=true;
 if not found then return jsonb_build_object('error','Link is off or wrong. Ask the school for a new link.'); end if;
 select * into s from public.students where id=l.student_id;
 result:=jsonb_build_object('student',jsonb_build_object('name',s.full_name,'is_sample',s.is_sample),
  'marks',(select coalesce(jsonb_agg(jsonb_build_object('test',t.title,'type',t.test_type,'date',t.test_date,'marks',m.marks_obtained,'max',t.max_marks,'pass',t.pass_marks) order by t.test_date desc),'[]'::jsonb) from public.marks m join public.tests t on t.id=m.test_id where m.student_id=s.id),
  'attendance',(select coalesce(jsonb_agg(jsonb_build_object('date',a.date,'status',a.status) order by a.date desc),'[]'::jsonb) from (select * from public.attendance where student_id=s.id order by date desc limit 30) a),
  'fees',(select coalesce(jsonb_agg(jsonb_build_object('amount',f.amount,'kind',f.kind,'month',f.month_label,'date',f.created_at) order by f.created_at desc),'[]'::jsonb) from (select * from public.fee_transactions where student_id=s.id order by created_at desc limit 5) f),
  'diary',(select coalesce(jsonb_agg(jsonb_build_object('title',d.title,'body',d.body,'date',d.entry_date) order by d.entry_date desc),'[]'::jsonb) from (select * from public.diary_entries where student_id=s.id order by entry_date desc limit 5) d));
 return result;
end $$;
grant execute on function public.parent_view(text) to anon, authenticated;
