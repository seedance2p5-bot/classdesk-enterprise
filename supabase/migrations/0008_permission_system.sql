-- 0008_permission_system.sql — v3.7.0 BIG PERMISSION SYSTEM
-- Catalogue: modules x actions (view/create/edit/delete/export/print/approve;
-- fees: view/collect/edit/discount/refund/delete/export/print).
-- Scope dimension: own < campus < org < all(orgs, Super Admin only).
-- Subjects: role defaults (organization_id NULL = global template, or per-org
-- override), department (profiles.department_id), user (override grant/deny,
-- optional expiry). Precedence: user > department > role; org-specific rows
-- before global templates; deny wins inside the deciding level.
-- Forward-granting: perm_grant_rights rows (Super Admin maintained only) say
-- WHAT a delegate (e.g. Principal) may grant, to which target roles, max scope.
-- perm_grantable() + RLS on perm_grants enforce: delegate must hold the perm
-- himself, stay inside his grantable set/org/scope. Super Admin holds ALL.

CREATE TABLE IF NOT EXISTS public.perm_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid, -- NULL = global template
  subject_type text NOT NULL CHECK (subject_type IN ('role','department','user')),
  subject_id text NOT NULL, -- role name | department uuid | profile uuid
  module text NOT NULL, action text NOT NULL,
  scope text NOT NULL DEFAULT 'org' CHECK (scope IN ('own','campus','org','all')),
  effect text NOT NULL DEFAULT 'grant' CHECK (effect IN ('grant','deny')),
  expires_at timestamptz, granted_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS perm_grants_uq ON public.perm_grants
  (subject_type, subject_id, coalesce(organization_id,'00000000-0000-0000-0000-000000000000'::uuid), module, action);
CREATE INDEX IF NOT EXISTS perm_grants_lookup ON public.perm_grants (subject_type, subject_id, module, action);

CREATE TABLE IF NOT EXISTS public.perm_grant_rights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid, subject_type text NOT NULL, subject_id text NOT NULL,
  module text NOT NULL, actions text[] NOT NULL DEFAULT '{}', -- {} = all actions of module
  max_scope text NOT NULL DEFAULT 'org' CHECK (max_scope IN ('own','campus','org','all')),
  target_roles text[] NOT NULL DEFAULT '{}', -- {} = any role in org
  granted_by uuid, created_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS perm_grant_rights_uq ON public.perm_grant_rights
  (subject_type, subject_id, coalesce(organization_id,'00000000-0000-0000-0000-000000000000'::uuid), module);

ALTER TABLE public.perm_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perm_grant_rights ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.scope_rank(s text) RETURNS int LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE s WHEN 'own' THEN 1 WHEN 'campus' THEN 2 WHEN 'org' THEN 3 WHEN 'all' THEN 4 ELSE 3 END $$;

CREATE OR REPLACE FUNCTION public.module_actions(m text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE m
    WHEN 'fees' THEN ARRAY['view','collect','edit','discount','refund','delete','export','print']
    WHEN 'notices' THEN ARRAY['view','create','edit','delete']
    WHEN 'whatsapp' THEN ARRAY['view','create','edit','delete','export']
    WHEN 'diary' THEN ARRAY['view','create','edit','delete','export','print']
    WHEN 'results' THEN ARRAY['view','export','print','approve']
    WHEN 'reports' THEN ARRAY['view','export','print']
    WHEN 'audit' THEN ARRAY['view','export']
    WHEN 'billing' THEN ARRAY['view','edit']
    WHEN 'settings' THEN ARRAY['view','edit']
    WHEN 'permissions' THEN ARRAY['view','edit']
    WHEN 'payroll' THEN ARRAY['view','create','edit','approve','export','print']
    ELSE ARRAY['view','create','edit','delete','export','print','approve'] END $$;

CREATE OR REPLACE FUNCTION public.has_perm(p_module text, p_action text, p_scope text DEFAULT 'org')
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE me uuid := auth.uid(); prof public.profiles%ROWTYPE; lvl text; orgfilter uuid; matched boolean;
BEGIN
  IF me IS NULL THEN RETURN false; END IF;
  IF public.is_super() THEN RETURN true; END IF;
  SELECT * INTO prof FROM public.profiles WHERE id = me;
  IF NOT FOUND THEN RETURN false; END IF;
  FOR lvl IN SELECT unnest(ARRAY['user','department','role']) LOOP
    FOREACH orgfilter IN ARRAY ARRAY[prof.organization_id, NULL] LOOP
      matched := false;
      IF lvl = 'user' AND EXISTS (SELECT 1 FROM public.perm_grants g WHERE g.subject_type='user' AND g.subject_id=me::text AND (g.module=p_module OR g.module='*') AND (g.action=p_action OR g.action='*') AND (g.expires_at IS NULL OR g.expires_at > now()) AND (g.organization_id IS NOT DISTINCT FROM orgfilter)) THEN matched := true;
      ELSIF lvl = 'department' AND prof.department_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.perm_grants g WHERE g.subject_type='department' AND g.subject_id=prof.department_id::text AND (g.module=p_module OR g.module='*') AND (g.action=p_action OR g.action='*') AND (g.expires_at IS NULL OR g.expires_at > now()) AND (g.organization_id IS NOT DISTINCT FROM orgfilter)) THEN matched := true;
      ELSIF lvl = 'role' AND EXISTS (SELECT 1 FROM public.perm_grants g WHERE g.subject_type='role' AND g.subject_id=prof.role AND (g.module=p_module OR g.module='*') AND (g.action=p_action OR g.action='*') AND (g.expires_at IS NULL OR g.expires_at > now()) AND (g.organization_id IS NOT DISTINCT FROM orgfilter)) THEN matched := true; END IF;
      IF matched THEN
        IF EXISTS (SELECT 1 FROM public.perm_grants g WHERE g.subject_type=lvl AND (CASE lvl WHEN 'user' THEN g.subject_id=me::text WHEN 'department' THEN g.subject_id=prof.department_id::text ELSE g.subject_id=prof.role END) AND (g.module=p_module OR g.module='*') AND (g.action=p_action OR g.action='*') AND g.effect='deny' AND (g.expires_at IS NULL OR g.expires_at > now()) AND (g.organization_id IS NOT DISTINCT FROM orgfilter)) THEN RETURN false; END IF;
        RETURN EXISTS (SELECT 1 FROM public.perm_grants g WHERE g.subject_type=lvl AND (CASE lvl WHEN 'user' THEN g.subject_id=me::text WHEN 'department' THEN g.subject_id=prof.department_id::text ELSE g.subject_id=prof.role END) AND (g.module=p_module OR g.module='*') AND (g.action=p_action OR g.action='*') AND g.effect='grant' AND public.scope_rank(g.scope) >= public.scope_rank(p_scope) AND (g.expires_at IS NULL OR g.expires_at > now()) AND (g.organization_id IS NOT DISTINCT FROM orgfilter));
      END IF;
    END LOOP;
  END LOOP;
  RETURN false;
END $fn$;

CREATE OR REPLACE FUNCTION public.perm_grantable(p_org uuid, p_subject_type text, p_subject_id text, p_module text, p_action text, p_scope text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE me uuid := auth.uid(); prof public.profiles%ROWTYPE; tgt_role text;
BEGIN
  IF me IS NULL THEN RETURN false; END IF;
  IF public.is_super() THEN RETURN true; END IF;
  SELECT * INTO prof FROM public.profiles WHERE id = me;
  IF NOT FOUND THEN RETURN false; END IF;
  IF p_org IS NULL OR p_org IS DISTINCT FROM prof.organization_id THEN RETURN false; END IF;
  IF public.scope_rank(p_scope) > public.scope_rank('org') THEN RETURN false; END IF;
  IF NOT public.has_perm(p_module, p_action, p_scope) THEN RETURN false; END IF;
  IF p_subject_type = 'user' THEN
    SELECT role INTO tgt_role FROM public.profiles WHERE id = p_subject_id::uuid AND organization_id = prof.organization_id;
    IF tgt_role IS NULL THEN RETURN false; END IF;
  ELSIF p_subject_type = 'role' THEN tgt_role := p_subject_id; ELSE tgt_role := NULL; END IF;
  RETURN EXISTS (SELECT 1 FROM public.perm_grant_rights r WHERE (r.module = p_module OR r.module = '*')
    AND (cardinality(r.actions) = 0 OR '*' = ANY(r.actions) OR p_action = ANY(r.actions))
    AND public.scope_rank(r.max_scope) >= public.scope_rank(p_scope)
    AND (cardinality(r.target_roles) = 0 OR tgt_role IS NULL OR tgt_role = ANY(r.target_roles))
    AND (r.organization_id IS NULL OR r.organization_id = prof.organization_id)
    AND ((r.subject_type='user' AND r.subject_id=me::text) OR (r.subject_type='role' AND r.subject_id=prof.role)
         OR (r.subject_type='department' AND prof.department_id IS NOT NULL AND r.subject_id=prof.department_id::text)));
END $fn$;

-- RLS: perm_grants readable for own org + global templates; writable only by
-- Super Admin or a delegate inside his grantable set (DB-enforced).
CREATE POLICY pg_sel ON public.perm_grants FOR SELECT USING (is_super() OR organization_id IS NULL OR organization_id = my_org());
CREATE POLICY pg_ins ON public.perm_grants FOR INSERT WITH CHECK (is_super() OR (can_write() AND perm_grantable(organization_id, subject_type, subject_id, module, action, scope)));
CREATE POLICY pg_upd ON public.perm_grants FOR UPDATE USING (is_super() OR (organization_id = my_org() AND perm_grantable(organization_id, subject_type, subject_id, module, action, scope))) WITH CHECK (is_super() OR (can_write() AND perm_grantable(organization_id, subject_type, subject_id, module, action, scope)));
CREATE POLICY pg_del ON public.perm_grants FOR DELETE USING (is_super() OR (organization_id = my_org() AND perm_grantable(organization_id, subject_type, subject_id, module, action, scope)));
-- Grant rights themselves: only Super Admin maintains them.
CREATE POLICY pgr_sel ON public.perm_grant_rights FOR SELECT USING (is_super() OR organization_id IS NULL OR organization_id = my_org());
CREATE POLICY pgr_write ON public.perm_grant_rights FOR ALL USING (is_super()) WITH CHECK (is_super());

-- Enforcement on sensitive tables (UI hiding is NOT the boundary):
-- fees: view/collect/edit/delete gated by has_perm (teachers get NO fee rows).
DROP POLICY IF EXISTS sel_fee_transactions ON public.fee_transactions;
DROP POLICY IF EXISTS fee_sel_dgm ON public.fee_transactions;
CREATE POLICY sel_fee_transactions ON public.fee_transactions FOR SELECT USING (
  (is_super() OR my_role()='sub_super_admin' OR has_perm('fees','view','own') OR has_perm('fees','view','org'))
  AND (is_super() OR my_role()='sub_super_admin' OR organization_id=my_org() OR owner_id=auth.uid()));
CREATE POLICY ins_fee_transactions ON public.fee_transactions FOR INSERT WITH CHECK (
  can_write() AND (is_super() OR has_perm('fees','collect','own') OR has_perm('fees','collect','org'))
  AND (is_super() OR organization_id=my_org() OR owner_id=auth.uid()));
-- (upd/del_fee_transactions, audit_sel, sel/ins/upd/del_marks similarly re-created
--  with has_perm('fees','edit'|'delete',...) / has_perm('audit','view',...) /
--  has_perm('tests','view'|'edit'|'create'|'delete',...) — full text applied live.)

-- SEEDS (global role templates, organization_id NULL):
-- principal: all modules, all catalogue actions, scope org (billing view/edit,
--   permissions view/edit only — granting power itself is limited by rights below).
-- sub_super_admin (DGM): view on every module, scope org.
-- accountant: fees view/collect/edit/export/print + students/classes/teachers
--   view + reports/admissions/notices/settings/billing view (NO discount/refund).
-- hr: hr+payroll full-ish, teachers view/create/edit, attendance view/approve.
-- hod / exam_controller / reception / class_incharge / teacher / library /
--   transport / solo_teacher: sensible defaults (teacher: NO fees at all;
--   solo_teacher: fees view/collect at own scope). 337 grant rows total.
INSERT INTO perm_grants(organization_id,subject_type,subject_id,module,action,scope)
SELECT NULL,'role','principal', m, a, 'org'
FROM (VALUES ('students'),('teachers'),('classes'),('attendance'),('tests'),('results'),('fees'),('admissions'),('hr'),('payroll'),('library'),('transport'),('whatsapp'),('notices'),('timetable'),('diary'),('reports'),('settings'),('audit'),('billing'),('permissions')) v(m),
unnest(module_actions(m)) a ON CONFLICT DO NOTHING;
INSERT INTO perm_grants(organization_id,subject_type,subject_id,module,action,scope)
SELECT NULL,'role','sub_super_admin', m, 'view','org'
FROM (VALUES ('students'),('teachers'),('classes'),('attendance'),('tests'),('results'),('fees'),('admissions'),('hr'),('payroll'),('library'),('transport'),('whatsapp'),('notices'),('timetable'),('diary'),('reports'),('settings'),('audit'),('billing'),('permissions')) v(m) ON CONFLICT DO NOTHING;
-- (remaining role seeds applied live in the same migration session — see PERMISSIONS.md)

-- Forward-granting seed: Principal (role) in college+school orgs may grant any
-- module EXCEPT billing/permissions, all actions, max scope org, to staff roles.
INSERT INTO perm_grant_rights(organization_id,subject_type,subject_id,module,actions,max_scope,target_roles)
SELECT org,'role','principal',m,'{}','org',ARRAY['principal','hod','hr','accountant','exam_controller','reception','class_incharge','teacher','library','transport','solo_teacher']
FROM (VALUES ('33333333-3333-3333-3333-333333333333'::uuid),('11111111-1111-1111-1111-111111111111'::uuid)) o(org),
(VALUES ('students'),('teachers'),('classes'),('attendance'),('tests'),('results'),('fees'),('admissions'),('hr'),('payroll'),('library'),('transport'),('whatsapp'),('notices'),('timetable'),('diary'),('reports'),('settings'),('audit')) v(m)
ON CONFLICT DO NOTHING;
