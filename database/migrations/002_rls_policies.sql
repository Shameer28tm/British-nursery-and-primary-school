-- ============================================================================
-- British School AI — Row Level Security (RLS) & Role Authorization Policies
-- Ensures public/anon users CANNOT read parent leads, conversations, messages,
-- audit logs, or privileged settings. Backend service role handles controlled
-- public submissions and verified knowledge retrieval.
-- ============================================================================

-- Helper functions for authenticated staff role checks
CREATE OR REPLACE FUNCTION public.current_staff_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.profiles
  WHERE auth_user_id = auth.uid()
    AND is_active = TRUE
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_staff_tenant_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tenant_id
  FROM public.profiles
  WHERE auth_user_id = auth.uid()
    AND is_active = TRUE
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_authorized_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE auth_user_id = auth.uid()
      AND is_active = TRUE
      AND role IN ('super_admin', 'admin', 'counsellor', 'staff')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_role()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE auth_user_id = auth.uid()
      AND is_active = TRUE
      AND role IN ('super_admin', 'admin')
  );
$$;

-- Enable RLS across all 14 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_knowledge ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.followup_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campus_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 1. profiles: staff can read their own tenant's profiles; only admin/super_admin can manage
DROP POLICY IF EXISTS profiles_staff_read ON public.profiles;
CREATE POLICY profiles_staff_read ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_authorized_staff() AND tenant_id = public.current_staff_tenant_id());

DROP POLICY IF EXISTS profiles_admin_write ON public.profiles;
CREATE POLICY profiles_admin_write ON public.profiles
  FOR ALL
  TO authenticated
  USING (public.is_admin_role() AND tenant_id = public.current_staff_tenant_id())
  WITH CHECK (public.is_admin_role() AND tenant_id = public.current_staff_tenant_id());

-- 2. school_settings: public read via backend/anon allowed only for non-sensitive fields,
-- staff read all in tenant, admin write
DROP POLICY IF EXISTS school_settings_staff_read ON public.school_settings;
CREATE POLICY school_settings_staff_read ON public.school_settings
  FOR SELECT
  TO authenticated
  USING (public.is_authorized_staff() AND tenant_id = public.current_staff_tenant_id());

DROP POLICY IF EXISTS school_settings_admin_write ON public.school_settings;
CREATE POLICY school_settings_admin_write ON public.school_settings
  FOR ALL
  TO authenticated
  USING (public.is_admin_role() AND tenant_id = public.current_staff_tenant_id())
  WITH CHECK (public.is_admin_role() AND tenant_id = public.current_staff_tenant_id());

-- 3. school_knowledge: only verified non-deleted entries are readable publicly; staff read/write within tenant
DROP POLICY IF EXISTS school_knowledge_public_verified_read ON public.school_knowledge;
CREATE POLICY school_knowledge_public_verified_read ON public.school_knowledge
  FOR SELECT
  TO anon
  USING (verification_status = 'verified' AND deleted_at IS NULL);

DROP POLICY IF EXISTS school_knowledge_staff_read ON public.school_knowledge;
CREATE POLICY school_knowledge_staff_read ON public.school_knowledge
  FOR SELECT
  TO authenticated
  USING (public.is_authorized_staff() AND tenant_id = public.current_staff_tenant_id());

DROP POLICY IF EXISTS school_knowledge_admin_write ON public.school_knowledge;
CREATE POLICY school_knowledge_admin_write ON public.school_knowledge
  FOR ALL
  TO authenticated
  USING (public.is_admin_role() AND tenant_id = public.current_staff_tenant_id())
  WITH CHECK (public.is_admin_role() AND tenant_id = public.current_staff_tenant_id());

-- 4-12. Sensitive CRM, Conversation, Visit, Follow-up, Consent & Notification tables:
-- NEVER readable by anon. Strictly authorized staff in matching tenant.
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'leads', 'conversations', 'messages', 'followup_tasks',
    'campus_visits', 'staff_assignments', 'lead_activity',
    'notification_logs', 'consent_records'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I_staff_all ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY %I_staff_all ON public.%I FOR ALL TO authenticated USING (public.is_authorized_staff() AND tenant_id = public.current_staff_tenant_id()) WITH CHECK (public.is_authorized_staff() AND tenant_id = public.current_staff_tenant_id());',
      tbl, tbl
    );
  END LOOP;
END;
$$;

-- 13. integration_settings: admin only
DROP POLICY IF EXISTS integration_settings_admin_all ON public.integration_settings;
CREATE POLICY integration_settings_admin_all ON public.integration_settings
  FOR ALL
  TO authenticated
  USING (public.is_admin_role() AND tenant_id = public.current_staff_tenant_id())
  WITH CHECK (public.is_admin_role() AND tenant_id = public.current_staff_tenant_id());

-- 14. audit_logs: admin read-only; inserts performed by backend service role
DROP POLICY IF EXISTS audit_logs_admin_read ON public.audit_logs;
CREATE POLICY audit_logs_admin_read ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin_role() AND tenant_id = public.current_staff_tenant_id());
