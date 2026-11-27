import { z } from 'zod';
import { normalizeAndValidatePhone } from '../services/phone.js';

export const PhoneStringSchema = z
  .string()
  .trim()
  .min(8, 'Phone number is too short.')
  .max(20, 'Phone number is too long.')
  .refine((val) => normalizeAndValidatePhone(val).valid, {
    message:
      'Please enter a valid 10-digit Indian mobile number or international number with country code.',
  });

export const GradeEnum = z.enum([
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Undecided',
]);

export const LanguageEnum = z.enum(['en', 'ta', 'tanglish']);

export const LeadStatusEnum = z.enum([
  'new_lead',
  'contacted',
  'interested',
  'visit_scheduled',
  'application_started',
  'admitted',
  'not_interested',
]);

export const LeadPriorityEnum = z.enum(['normal', 'high', 'urgent']);

export const EnquirySourceEnum = z.enum([
  'website_form',
  'ai_chat',
  'campus_visit',
  'whatsapp',
  'contact_form',
  'manual_admin',
]);

export const PublicEnquirySchema = z.object({
  parent_name: z.string().trim().min(2, 'Parent name is required.').max(120),
  phone: PhoneStringSchema,
  email: z.string().trim().email('Invalid email address.').optional().or(z.literal('')),
  child_name: z.string().trim().max(120).optional().or(z.literal('')),
  child_age: z.coerce.number().int().min(2).max(14).optional().nullable(),
  interested_grade: GradeEnum.default('Undecided'),
  academic_year: z.string().trim().max(30).optional().or(z.literal('')),
  preferred_language: LanguageEnum.default('en'),
  enquiry_source: EnquirySourceEnum.default('website_form'),
  preferred_visit_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.')
    .optional()
    .or(z.literal('')),
  parent_question: z.string().trim().max(1000).optional().or(z.literal('')),
  consent_whatsapp: z.boolean().default(false),
  consent_call: z.boolean().default(true),
});

export const AdminLeadCreateSchema = PublicEnquirySchema.extend({
  status: LeadStatusEnum.default('new_lead'),
  priority: LeadPriorityEnum.default('normal'),
  assigned_counsellor_id: z.string().uuid().optional().nullable(),
});

export const AdminLeadUpdateSchema = z.object({
  parent_name: z.string().trim().min(2).max(120).optional(),
  phone: PhoneStringSchema.optional(),
  email: z.string().trim().email().nullable().optional(),
  child_name: z.string().trim().max(120).nullable().optional(),
  child_age: z.coerce.number().int().min(2).max(14).nullable().optional(),
  interested_grade: GradeEnum.optional(),
  academic_year: z.string().trim().max(30).nullable().optional(),
  preferred_language: LanguageEnum.optional(),
  preferred_visit_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  parent_question: z.string().trim().max(1000).nullable().optional(),
  status: LeadStatusEnum.optional(),
  priority: LeadPriorityEnum.optional(),
  assigned_counsellor_id: z.string().uuid().nullable().optional(),
  next_followup_at: z.string().datetime().nullable().optional(),
  opted_out: z.boolean().optional(),
  note: z.string().trim().max(1000).optional(),
});

export const PublicChatRequestSchema = z.object({
  conversation_id: z.string().uuid().optional(),
  session_id: z.string().trim().min(4).max(120).optional(),
  message: z.string().trim().min(1, 'Message cannot be empty.').max(1500),
  language_hint: LanguageEnum.optional(),
  parent_context: z
    .object({
      parent_name: z.string().trim().max(120).optional(),
      phone: z.string().trim().max(25).optional(),
      interested_grade: GradeEnum.optional(),
      child_age: z.coerce.number().int().min(2).max(14).optional(),
    })
    .optional(),
});

export const AIResponseSchema = z.object({
  reply: z.string().min(1).max(2500),
  detected_language: LanguageEnum,
  intent: z.enum([
    'school_info',
    'classes',
    'admissions',
    'fees',
    'documents',
    'timings',
    'visit_booking',
    'human_handover',
    'lead_capture',
    'unknown_info',
    'general_greeting',
  ]),
  answered_from_verified_knowledge: z.boolean(),
  knowledge_record_ids: z.array(z.string()),
  suggested_follow_up_questions: z.array(z.string()).max(2),
  handover_recommended: z.boolean(),
  lead_score_signal: z.number().int().min(0).max(100).optional(),
  extracted_lead_fields: z
    .object({
      parent_name: z.string().optional(),
      phone: z.string().optional(),
      interested_grade: GradeEnum.optional(),
      child_age: z.number().int().min(2).max(14).optional(),
    })
    .optional(),
});

export const CampusVisitBookSchema = z.object({
  parent_name: z.string().trim().min(2, 'Parent name is required.').max(120),
  phone: PhoneStringSchema,
  interested_grade: GradeEnum.default('Undecided'),
  visit_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid date (YYYY-MM-DD).'),
  time_slot: z.string().trim().min(3).max(60),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
  consent_call: z.boolean().default(true),
});

export const CampusVisitUpdateSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'rescheduled', 'cancelled', 'completed']).optional(),
  visit_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  time_slot: z.string().trim().min(3).max(60).optional(),
  assigned_staff_id: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const FollowupCreateSchema = z.object({
  lead_id: z.string().uuid(),
  assigned_counsellor_id: z.string().uuid().nullable().optional(),
  channel: z.enum(['phone', 'whatsapp', 'email', 'in_person']).default('phone'),
  title: z.string().trim().min(2).max(160),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
  due_at: z.string().datetime(),
});

export const FollowupUpdateSchema = z.object({
  status: z.enum(['scheduled', 'completed', 'cancelled', 'paused']).optional(),
  due_at: z.string().datetime().optional(),
  assigned_counsellor_id: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  cancelled_reason: z.string().trim().max(300).nullable().optional(),
});

export const KnowledgeUpsertSchema = z.object({
  title: z.string().trim().min(3).max(160),
  category: z.enum([
    'school_profile',
    'classes',
    'admissions',
    'fees',
    'documents',
    'timings',
    'facilities',
    'transport',
    'contact',
    'academic_year',
    'faqs',
  ]),
  content: z.string().trim().min(5).max(3000),
  source_type: z.enum(['directory_reported', 'demo_only', 'admin_verified']),
  verification_status: z
    .enum(['unverified', 'pending_approval', 'verified', 'archived'])
    .optional(),
  academic_year: z.string().trim().max(30).nullable().optional(),
});

export const SchoolProfileUpdateSchema = z.object({
  official_phone: z.string().trim().max(30).nullable().optional(),
  official_phone_verified: z.boolean().optional(),
  official_email: z.string().trim().email().nullable().or(z.literal('')).optional(),
  official_email_verified: z.boolean().optional(),
  principal_name: z.string().trim().max(120).nullable().optional(),
  principal_verified: z.boolean().optional(),
  academic_year: z.string().trim().max(30).nullable().optional(),
  academic_year_verified: z.boolean().optional(),
  admissions_open: z.boolean().nullable().optional(),
  admissions_open_verified: z.boolean().optional(),
  school_timings: z.string().trim().max(200).nullable().optional(),
  school_timings_verified: z.boolean().optional(),
  vision: z.string().trim().max(1500).nullable().optional(),
  vision_verified: z.boolean().optional(),
  mission: z.string().trim().max(1500).nullable().optional(),
  mission_verified: z.boolean().optional(),
  teaching_approach: z.string().trim().max(1500).nullable().optional(),
  teaching_approach_verified: z.boolean().optional(),
  history: z.string().trim().max(1500).nullable().optional(),
  history_verified: z.boolean().optional(),
  management_info: z.string().trim().max(1500).nullable().optional(),
  management_info_verified: z.boolean().optional(),
  classes_config: z
    .array(
      z.object({
        grade: z.string().min(1).max(30),
        label: z.string().min(1).max(80),
        age_range: z.string().min(1).max(60),
        seats_status: z.string().min(1).max(80),
        source: z.enum(['directory_demo', 'admin_verified']),
        description: z.string().max(300).optional(),
      }),
    )
    .optional(),
  ai_model: z.string().trim().min(2).max(60).optional(),
  ai_temperature: z.coerce.number().min(0).max(1).optional(),
});

export const LoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6).max(128),
});

export const HandoverRequestSchema = z.object({
  conversation_id: z.string().uuid().optional(),
  parent_name: z.string().trim().min(2).max(120),
  phone: PhoneStringSchema,
  reason: z.string().trim().max(500).optional(),
  preferred_language: LanguageEnum.default('en'),
});

export const ConversationMessageSchema = z.object({
  content: z.string().trim().min(1).max(2000),
  is_internal_note: z.boolean().default(false),
});
