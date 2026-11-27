-- ============================================================================
-- British School AI — Initial PostgreSQL / Supabase Migration
-- Creates all 14 core tables with tenant-ready design, UUID PKs, FKs,
-- indexes, check constraints, soft deletes, duplicate prevention, and triggers.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Default tenant UUID for British Nursery & Primary School (Directory code 1018)
-- Future multi-school tenants can insert additional tenant_id values.

-- Timestamp auto-update trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. profiles (Admin / Counsellor / Staff profiles linked to auth.users in Supabase)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  auth_user_id UUID UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'counsellor', 'staff')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_tenant_role ON public.profiles (tenant_id, role);

-- 2. school_settings (Admin-editable school profile & configuration)
CREATE TABLE IF NOT EXISTS public.school_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL UNIQUE DEFAULT '10180000-0000-4000-8000-000000001018',
  school_name TEXT NOT NULL DEFAULT 'British Nursery & Primary School',
  directory_school_code TEXT NOT NULL DEFAULT '1018',
  school_category TEXT NOT NULL DEFAULT 'Nursery & Primary School',
  address TEXT NOT NULL DEFAULT '53/25 Chanthi Street, Edalakudy, Kottar, Nagercoil, Tamil Nadu, India - 629002',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  official_phone TEXT,
  official_phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  official_email TEXT,
  official_email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  principal_name TEXT,
  principal_verified BOOLEAN NOT NULL DEFAULT FALSE,
  academic_year TEXT,
  academic_year_verified BOOLEAN NOT NULL DEFAULT FALSE,
  admissions_open BOOLEAN,
  admissions_open_verified BOOLEAN NOT NULL DEFAULT FALSE,
  school_timings TEXT,
  school_timings_verified BOOLEAN NOT NULL DEFAULT FALSE,
  vision TEXT,
  vision_verified BOOLEAN NOT NULL DEFAULT FALSE,
  mission TEXT,
  mission_verified BOOLEAN NOT NULL DEFAULT FALSE,
  teaching_approach TEXT,
  teaching_approach_verified BOOLEAN NOT NULL DEFAULT FALSE,
  history TEXT,
  history_verified BOOLEAN NOT NULL DEFAULT FALSE,
  management_info TEXT,
  management_info_verified BOOLEAN NOT NULL DEFAULT FALSE,
  classes_config JSONB NOT NULL DEFAULT '[]'::jsonb,
  visit_slots_config JSONB NOT NULL DEFAULT '["09:30 AM - 10:15 AM", "10:30 AM - 11:15 AM", "11:30 AM - 12:15 PM", "02:30 PM - 03:15 PM"]'::jsonb,
  followup_sequence_config JSONB NOT NULL DEFAULT '{"immediate_ack": true, "next_day_hours": 24, "third_day_hours": 72}'::jsonb,
  ai_model TEXT NOT NULL DEFAULT 'gpt-4o-mini',
  ai_temperature NUMERIC(3,2) NOT NULL DEFAULT 0.20 CHECK (ai_temperature >= 0 AND ai_temperature <= 1),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. school_knowledge (Verified vs unverified knowledge base records)
CREATE TABLE IF NOT EXISTS public.school_knowledge (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'school_profile', 'classes', 'admissions', 'fees', 'documents',
    'timings', 'facilities', 'transport', 'contact', 'academic_year', 'faqs'
  )),
  content TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('directory_reported', 'demo_only', 'admin_verified')),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN (
    'unverified', 'pending_approval', 'verified', 'archived'
  )),
  academic_year TEXT,
  last_verified_at TIMESTAMPTZ,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_school_knowledge_lookup
  ON public.school_knowledge (tenant_id, category, verification_status)
  WHERE deleted_at IS NULL;

-- 4. leads (Parent admission enquiries & qualification CRM)
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  parent_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  normalized_phone TEXT NOT NULL,
  email TEXT,
  child_name TEXT,
  child_age INTEGER CHECK (child_age IS NULL OR (child_age >= 2 AND child_age <= 14)),
  interested_grade TEXT NOT NULL CHECK (interested_grade IN (
    'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Undecided'
  )),
  academic_year TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'ta', 'tanglish')),
  enquiry_source TEXT NOT NULL DEFAULT 'website_form' CHECK (enquiry_source IN (
    'website_form', 'ai_chat', 'campus_visit', 'whatsapp', 'contact_form', 'manual_admin'
  )),
  preferred_visit_date DATE,
  parent_question TEXT,
  status TEXT NOT NULL DEFAULT 'new_lead' CHECK (status IN (
    'new_lead', 'contacted', 'interested', 'visit_scheduled',
    'application_started', 'admitted', 'not_interested'
  )),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'high', 'urgent')),
  ai_lead_score INTEGER CHECK (ai_lead_score IS NULL OR (ai_lead_score >= 0 AND ai_lead_score <= 100)),
  assigned_counsellor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  next_followup_at TIMESTAMPTZ,
  duplicate_submission_count INTEGER NOT NULL DEFAULT 0,
  opted_out BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Duplicate prevention on active leads per tenant + normalized phone
CREATE UNIQUE INDEX IF NOT EXISTS uq_leads_tenant_normalized_phone
  ON public.leads (tenant_id, normalized_phone)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_leads_status_priority
  ON public.leads (tenant_id, status, priority, created_at DESC)
  WHERE deleted_at IS NULL;

-- 5. conversations (Website AI chat & WhatsApp conversations)
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  channel TEXT NOT NULL DEFAULT 'website' CHECK (channel IN ('website', 'whatsapp')),
  external_session_id TEXT,
  parent_display_name TEXT NOT NULL DEFAULT 'Prospective Parent',
  parent_phone TEXT,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta', 'tanglish')),
  ownership TEXT NOT NULL DEFAULT 'ai' CHECK (ownership IN ('ai', 'human')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'handover_requested', 'closed')),
  unread_count INTEGER NOT NULL DEFAULT 0,
  assigned_staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  internal_notes TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_inbox
  ON public.conversations (tenant_id, status, last_message_at DESC)
  WHERE deleted_at IS NULL;

-- 6. messages (UTC timestamps, rendered in Asia/Kolkata in UI)
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('parent', 'ai', 'staff', 'system')),
  sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta', 'tanglish')),
  knowledge_record_ids UUID[] NOT NULL DEFAULT '{}',
  ai_metadata JSONB,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created
  ON public.messages (conversation_id, created_at ASC);

-- 7. followup_tasks
CREATE TABLE IF NOT EXISTS public.followup_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  assigned_counsellor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  channel TEXT NOT NULL DEFAULT 'phone' CHECK (channel IN ('phone', 'whatsapp', 'email', 'in_person')),
  title TEXT NOT NULL,
  notes TEXT,
  due_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'paused')),
  sequence_step INTEGER,
  completed_at TIMESTAMPTZ,
  cancelled_reason TEXT,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_followup_tasks_due
  ON public.followup_tasks (tenant_id, status, due_at ASC)
  WHERE deleted_at IS NULL;

-- 8. campus_visits
CREATE TABLE IF NOT EXISTS public.campus_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  parent_name TEXT NOT NULL,
  normalized_phone TEXT NOT NULL,
  parent_phone TEXT NOT NULL,
  interested_grade TEXT NOT NULL,
  visit_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rescheduled', 'cancelled', 'completed')),
  assigned_staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  external_calendar_event_id TEXT,
  notes TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent duplicate active bookings for the same slot in the same tenant
CREATE UNIQUE INDEX IF NOT EXISTS uq_campus_visits_slot
  ON public.campus_visits (tenant_id, visit_date, time_slot)
  WHERE status IN ('pending', 'confirmed', 'rescheduled') AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_campus_visits_date
  ON public.campus_visits (tenant_id, visit_date ASC)
  WHERE deleted_at IS NULL;

-- 9. staff_assignments
CREATE TABLE IF NOT EXISTS public.staff_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_assignments_lead ON public.staff_assignments (lead_id, created_at DESC);

-- 10. lead_activity
CREATE TABLE IF NOT EXISTS public.lead_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('system', 'ai', 'staff', 'parent')),
  activity_type TEXT NOT NULL CHECK (activity_type IN (
    'created', 'duplicate_enquiry', 'status_change', 'priority_change',
    'assigned', 'note_added', 'followup_scheduled', 'followup_completed',
    'visit_booked', 'visit_updated', 'handover_requested', 'consent_updated'
  )),
  summary TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lead_activity_lead ON public.lead_activity (lead_id, created_at DESC);

-- 11. notification_logs
CREATE TABLE IF NOT EXISTS public.notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email', 'n8n_webhook', 'in_app', 'google_calendar')),
  event_type TEXT NOT NULL,
  recipient TEXT,
  status TEXT NOT NULL CHECK (status IN ('simulated_demo', 'queued', 'sent', 'suppressed', 'failed', 'disabled')),
  idempotency_key TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_notification_logs_idempotency
  ON public.notification_logs (tenant_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 12. consent_records
CREATE TABLE IF NOT EXISTS public.consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE,
  normalized_phone TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'phone', 'email', 'all')),
  consented BOOLEAN NOT NULL,
  source TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  withdrawn_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consent_records_phone ON public.consent_records (tenant_id, normalized_phone, channel);

-- 13. integration_settings (Stores non-secret integration configuration & status)
CREATE TABLE IF NOT EXISTS public.integration_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  provider TEXT NOT NULL CHECK (provider IN ('supabase', 'openai', 'n8n', 'whatsapp', 'google_calendar')),
  status TEXT NOT NULL DEFAULT 'not_configured' CHECK (status IN ('not_configured', 'configured', 'connection_failed', 'disabled')),
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  config_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_checked_at TIMESTAMPTZ,
  last_error TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, provider)
);

-- 14. audit_logs (Immutable security & administrative audit trail)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '10180000-0000-4000-8000-000000001018',
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  before_state JSONB,
  after_state JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_created ON public.audit_logs (tenant_id, created_at DESC);

-- Attach updated_at triggers
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles', 'school_settings', 'school_knowledge', 'leads',
    'conversations', 'followup_tasks', 'campus_visits', 'integration_settings'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END;
$$;
