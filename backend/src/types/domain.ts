export type StaffRole = 'super_admin' | 'admin' | 'counsellor' | 'staff';

export type LanguageCode = 'en' | 'ta' | 'tanglish';

export type LeadStatus =
  | 'new_lead'
  | 'contacted'
  | 'interested'
  | 'visit_scheduled'
  | 'application_started'
  | 'admitted'
  | 'not_interested';

export type LeadPriority = 'normal' | 'high' | 'urgent';

export type EnquirySource =
  | 'website_form'
  | 'ai_chat'
  | 'campus_visit'
  | 'whatsapp'
  | 'contact_form'
  | 'manual_admin';

export type GradeOption =
  | 'LKG'
  | 'UKG'
  | 'Class 1'
  | 'Class 2'
  | 'Class 3'
  | 'Class 4'
  | 'Class 5'
  | 'Undecided';

export type KnowledgeCategory =
  | 'school_profile'
  | 'classes'
  | 'admissions'
  | 'fees'
  | 'documents'
  | 'timings'
  | 'facilities'
  | 'transport'
  | 'contact'
  | 'academic_year'
  | 'faqs';

export type KnowledgeSourceType = 'directory_reported' | 'demo_only' | 'admin_verified';

export type VerificationStatus = 'unverified' | 'pending_approval' | 'verified' | 'archived';

export type IntegrationProvider =
  | 'supabase'
  | 'openai'
  | 'n8n'
  | 'whatsapp'
  | 'google_calendar';

export type IntegrationStatus =
  | 'not_configured'
  | 'configured'
  | 'connection_failed'
  | 'disabled';

export interface StaffProfile {
  id: string;
  tenant_id: string;
  email: string;
  full_name: string;
  role: StaffRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export type FactStatus =
  | 'verified'
  | 'directory_reported'
  | 'unverified'
  | 'needs_confirmation';

export interface DirectoryFactItem {
  key: string;
  label: string;
  value: string;
  status: FactStatus;
  source: string;
}

export interface ClassConfigItem {
  grade: string;
  label: string;
  age_range: string;
  seats_status: string;
  source: 'directory_demo' | 'admin_verified';
  description?: string;
}

export interface SchoolSettings {
  id: string;
  tenant_id: string;
  school_name: string;
  directory_school_code: string;
  school_category: string;
  address: string;
  timezone: string;
  official_phone: string | null;
  official_phone_verified: boolean;
  official_email: string | null;
  official_email_verified: boolean;
  principal_name: string | null;
  principal_verified: boolean;
  academic_year: string | null;
  academic_year_verified: boolean;
  admissions_open: boolean | null;
  admissions_open_verified: boolean;
  school_timings: string | null;
  school_timings_verified: boolean;
  vision: string | null;
  vision_verified: boolean;
  mission: string | null;
  mission_verified: boolean;
  teaching_approach: string | null;
  teaching_approach_verified: boolean;
  history: string | null;
  history_verified: boolean;
  management_info: string | null;
  management_info_verified: boolean;
  classes_config: ClassConfigItem[];
  directory_facts: DirectoryFactItem[];
  visit_slots_config: string[];
  followup_sequence_config: {
    immediate_ack: boolean;
    next_day_hours: number;
    third_day_hours: number;
  };
  ai_model: string;
  ai_temperature: number;
  updated_at: string;
}

export interface KnowledgeRecord {
  id: string;
  tenant_id: string;
  title: string;
  category: KnowledgeCategory;
  content: string;
  source_type: KnowledgeSourceType;
  verification_status: VerificationStatus;
  academic_year: string | null;
  last_verified_at: string | null;
  approved_by: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Lead {
  id: string;
  tenant_id: string;
  parent_name: string;
  phone: string;
  normalized_phone: string;
  email: string | null;
  child_name: string | null;
  child_age: number | null;
  interested_grade: GradeOption;
  academic_year: string | null;
  preferred_language: LanguageCode;
  enquiry_source: EnquirySource;
  preferred_visit_date: string | null;
  parent_question: string | null;
  status: LeadStatus;
  priority: LeadPriority;
  ai_lead_score: number | null;
  assigned_counsellor_id: string | null;
  next_followup_at: string | null;
  duplicate_submission_count: number;
  opted_out: boolean;
  is_demo: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  tenant_id: string;
  lead_id: string | null;
  channel: 'website' | 'whatsapp';
  external_session_id: string | null;
  parent_display_name: string;
  parent_phone: string | null;
  language: LanguageCode;
  ownership: 'ai' | 'human';
  status: 'open' | 'handover_requested' | 'closed';
  unread_count: number;
  assigned_staff_id: string | null;
  internal_notes: string | null;
  is_demo: boolean;
  last_message_at: string;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  tenant_id: string;
  conversation_id: string;
  sender_type: 'parent' | 'ai' | 'staff' | 'system';
  sender_id: string | null;
  content: string;
  language: LanguageCode;
  knowledge_record_ids: string[];
  ai_metadata: Record<string, unknown> | null;
  is_demo: boolean;
  created_at: string;
}

export interface FollowupTask {
  id: string;
  tenant_id: string;
  lead_id: string;
  assigned_counsellor_id: string | null;
  channel: 'phone' | 'whatsapp' | 'email' | 'in_person';
  title: string;
  notes: string | null;
  due_at: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'paused';
  sequence_step: number | null;
  completed_at: string | null;
  cancelled_reason: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CampusVisit {
  id: string;
  tenant_id: string;
  lead_id: string | null;
  parent_name: string;
  normalized_phone: string;
  parent_phone: string;
  interested_grade: string;
  visit_date: string;
  time_slot: string;
  timezone: string;
  status: 'pending' | 'confirmed' | 'rescheduled' | 'cancelled' | 'completed';
  assigned_staff_id: string | null;
  external_calendar_event_id: string | null;
  notes: string | null;
  is_demo: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadActivity {
  id: string;
  tenant_id: string;
  lead_id: string;
  actor_id: string | null;
  actor_type: 'system' | 'ai' | 'staff' | 'parent';
  activity_type: string;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface NotificationLog {
  id: string;
  tenant_id: string;
  lead_id: string | null;
  channel: 'whatsapp' | 'email' | 'n8n_webhook' | 'in_app' | 'google_calendar';
  event_type: string;
  recipient: string | null;
  status: 'simulated_demo' | 'queued' | 'sent' | 'suppressed' | 'failed' | 'disabled';
  idempotency_key: string | null;
  payload: Record<string, unknown>;
  error_message: string | null;
  created_at: string;
}

export interface ConsentRecord {
  id: string;
  tenant_id: string;
  lead_id: string | null;
  normalized_phone: string;
  channel: 'whatsapp' | 'phone' | 'email' | 'all';
  consented: boolean;
  source: string;
  recorded_at: string;
  withdrawn_at: string | null;
  created_at: string;
}

export interface IntegrationStatusRecord {
  provider: IntegrationProvider;
  status: IntegrationStatus;
  enabled: boolean;
  mode_note: string;
  last_checked_at: string | null;
  last_error: string | null;
}

export interface AuditLog {
  id: string;
  tenant_id: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_role: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  before_state: Record<string, unknown> | null;
  after_state: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export interface AiMetrics {
  total_requests: number;
  total_tokens_used: number;
  failed_requests: number;
  last_error: string | null;
  mode: 'demo_simulation' | 'openai_live';
}
