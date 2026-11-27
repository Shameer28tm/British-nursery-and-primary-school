-- ============================================================================
-- British School AI — Synthetic Demo Seed Data
-- Uses ONLY verified directory identity + clearly labelled fictional demo data.
-- NO real student or parent personal information is seeded.
-- ============================================================================

INSERT INTO public.profiles (id, email, full_name, role, is_active)
VALUES
  ('00000000-0000-4000-8000-000000000001', 'admin@britishschool-demo.local', 'Demo Admissions Administrator', 'admin', TRUE),
  ('00000000-0000-4000-8000-000000000002', 'counsellor@britishschool-demo.local', 'Demo Admissions Counsellor', 'counsellor', TRUE)
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.school_settings (
  school_name,
  directory_school_code,
  school_category,
  address,
  timezone,
  classes_config
)
VALUES (
  'British Nursery & Primary School',
  '1018',
  'Nursery & Primary School',
  '53/25 Chanthi Street, Edalakudy, Kottar, Nagercoil, Tamil Nadu, India - 629002',
  'Asia/Kolkata',
  '[
    {"grade":"LKG","label":"Lower Kindergarten (LKG)","age_range":"To be confirmed","seats_status":"To be confirmed","source":"directory_demo"},
    {"grade":"UKG","label":"Upper Kindergarten (UKG)","age_range":"To be confirmed","seats_status":"To be confirmed","source":"directory_demo"},
    {"grade":"Class 1","label":"Class 1","age_range":"To be confirmed","seats_status":"To be confirmed","source":"directory_demo"},
    {"grade":"Class 2","label":"Class 2","age_range":"To be confirmed","seats_status":"To be confirmed","source":"directory_demo"},
    {"grade":"Class 3","label":"Class 3","age_range":"To be confirmed","seats_status":"To be confirmed","source":"directory_demo"},
    {"grade":"Class 4","label":"Class 4","age_range":"To be confirmed","seats_status":"To be confirmed","source":"directory_demo"},
    {"grade":"Class 5","label":"Class 5","age_range":"To be confirmed","seats_status":"To be confirmed","source":"directory_demo"}
  ]'::jsonb
)
ON CONFLICT (tenant_id) DO NOTHING;

-- Knowledge base: verified directory facts vs unverified placeholders
INSERT INTO public.school_knowledge (id, title, category, content, source_type, verification_status)
VALUES
  (
    '10000000-0000-4000-8000-000000000001',
    'School Name & Location (Directory-Reported)',
    'school_profile',
    'British Nursery & Primary School (Directory Code: 1018) is listed as a Nursery & Primary School located at 53/25 Chanthi Street, Edalakudy, Kottar, Nagercoil, Tamil Nadu, India - 629002. Note: Directory-reported details are pending formal verification by school management.',
    'directory_reported',
    'verified'
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'Listed Class Levels (Directory Demo)',
    'classes',
    'Initial directory-listed demo classes include LKG, UKG, Class 1, Class 2, Class 3, Class 4, and Class 5. Current seat availability and admission status for each grade must be confirmed by school administration.',
    'directory_reported',
    'verified'
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'Fee Structure (Awaiting School Confirmation)',
    'fees',
    'Fee details are not yet published. Information to be confirmed by school administration.',
    'admin_verified',
    'pending_approval'
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    'Campus Visit Registration Process',
    'admissions',
    'Parents can request a campus visit slot through the online Campus Visit page or via the AI Admissions Assistant. Final appointment confirmation is handled by the school office.',
    'admin_verified',
    'verified'
  )
ON CONFLICT (id) DO NOTHING;

-- Fictional synthetic demo leads (explicitly marked is_demo = TRUE)
INSERT INTO public.leads (
  id, parent_name, phone, normalized_phone, child_name, child_age,
  interested_grade, preferred_language, enquiry_source, parent_question,
  status, priority, ai_lead_score, assigned_counsellor_id, is_demo
)
VALUES
  (
    '20000000-0000-4000-8000-000000000001',
    'DEMO Parent - Karthik Sundar (Synthetic)',
    '+91 90000 00101',
    '+919000000101',
    'DEMO Child A',
    4,
    'LKG',
    'en',
    'ai_chat',
    'Asking if LKG admissions are open and school timings.',
    'interested',
    'high',
    82,
    '00000000-0000-4000-8000-000000000002',
    TRUE
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'DEMO Parent - Meena Natarajan (Synthetic)',
    '+91 90000 00102',
    '+919000000102',
    'DEMO Child B',
    5,
    'UKG',
    'ta',
    'website_form',
    'UKG admission details மற்றும் campus visit நேரம் தேவை.',
    'visit_scheduled',
    'high',
    88,
    '00000000-0000-4000-8000-000000000002',
    TRUE
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    'DEMO Parent - Rajeshwari S (Synthetic)',
    '+91 90000 00103',
    '+919000000103',
    'DEMO Child C',
    7,
    'Class 2',
    'tanglish',
    'whatsapp',
    'Class 2 admission process and fees details venum.',
    'new_lead',
    'normal',
    64,
    NULL,
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.integration_settings (provider, status, enabled, config_metadata)
VALUES
  ('supabase', 'not_configured', FALSE, '{}'::jsonb),
  ('openai', 'not_configured', FALSE, '{}'::jsonb),
  ('n8n', 'not_configured', FALSE, '{}'::jsonb),
  ('whatsapp', 'disabled', FALSE, '{"note":"Disabled until Meta business configuration is verified"}'::jsonb),
  ('google_calendar', 'not_configured', FALSE, '{}'::jsonb)
ON CONFLICT (tenant_id, provider) DO NOTHING;
