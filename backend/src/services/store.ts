import crypto from 'node:crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AppConfig } from '../config/env.js';
import {
  AuditLog,
  CampusVisit,
  ConsentRecord,
  Conversation,
  EnquirySource,
  FollowupTask,
  GradeOption,
  KnowledgeCategory,
  KnowledgeRecord,
  LanguageCode,
  Lead,
  LeadActivity,
  LeadPriority,
  LeadStatus,
  Message,
  NotificationLog,
  SchoolSettings,
  StaffProfile,
} from '../types/domain.js';
import { createInitialDemoState, DEFAULT_TENANT_ID, DemoStoreState } from './demoSeedData.js';
import { ConfigurationError, ConflictError, NotFoundError } from './errors.js';
import { normalizeAndValidatePhone } from './phone.js';

export interface LeadUpsertInput {
  parent_name: string;
  phone: string;
  email?: string | null;
  child_name?: string | null;
  child_age?: number | null;
  interested_grade: GradeOption;
  academic_year?: string | null;
  preferred_language: LanguageCode;
  enquiry_source: EnquirySource;
  preferred_visit_date?: string | null;
  parent_question?: string | null;
  status?: LeadStatus;
  priority?: LeadPriority;
  assigned_counsellor_id?: string | null;
  ai_lead_score?: number | null;
  consent_whatsapp?: boolean;
  consent_call?: boolean;
}

export interface LeadUpsertResult {
  lead: Lead;
  isDuplicate: boolean;
}

export interface LeadDetailResult {
  lead: Lead;
  activities: LeadActivity[];
  followups: FollowupTask[];
  visits: CampusVisit[];
  conversations: Conversation[];
  messages: Message[];
  consents: ConsentRecord[];
}

export interface DashboardAnalytics {
  summary: {
    total_enquiries: number;
    todays_enquiries: number;
    new_leads: number;
    interested_parents: number;
    high_priority_leads: number;
    followups_due: number;
    campus_visits: number;
    applications_started: number;
    confirmed_admissions: number;
    admission_rate_percent: number;
    denominator_note: string;
  };
  enquiry_trend: Array<{ date: string; count: number }>;
  lead_sources: Array<{ source: string; count: number }>;
  grade_distribution: Array<{ grade: string; count: number }>;
  pipeline_stages: Array<{ status: LeadStatus; label: string; count: number }>;
  language_breakdown: Array<{ language: string; count: number }>;
  upcoming_visits: CampusVisit[];
  recent_activities: LeadActivity[];
  due_followups: FollowupTask[];
}

export interface DataStore {
  readonly mode: 'demo' | 'supabase';
  checkHealth(): Promise<{ ok: boolean; mode: 'demo' | 'supabase'; detail: string }>;
  getSchoolSettings(): Promise<SchoolSettings>;
  updateSchoolSettings(
    patch: Partial<SchoolSettings>,
    actor: StaffProfile,
  ): Promise<SchoolSettings>;
  listKnowledge(includeUnverified?: boolean): Promise<KnowledgeRecord[]>;
  searchVerifiedKnowledge(query: string, category?: KnowledgeCategory): Promise<KnowledgeRecord[]>;
  createKnowledge(
    input: Omit<
      KnowledgeRecord,
      'id' | 'tenant_id' | 'created_at' | 'updated_at' | 'deleted_at' | 'last_verified_at' | 'approved_by'
    >,
    actor: StaffProfile,
  ): Promise<KnowledgeRecord>;
  updateKnowledge(
    id: string,
    patch: Partial<KnowledgeRecord>,
    actor: StaffProfile,
  ): Promise<KnowledgeRecord>;
  approveKnowledge(id: string, actor: StaffProfile): Promise<KnowledgeRecord>;
  archiveKnowledge(id: string, actor: StaffProfile): Promise<KnowledgeRecord>;
  listLeads(filters?: {
    search?: string;
    status?: LeadStatus;
    priority?: LeadPriority;
    grade?: string;
    source?: string;
  }): Promise<Lead[]>;
  getLeadById(id: string): Promise<LeadDetailResult>;
  getLeadByNormalizedPhone(normalizedPhone: string): Promise<Lead | null>;
  upsertLead(input: LeadUpsertInput, actor?: StaffProfile | null): Promise<LeadUpsertResult>;
  updateLead(
    id: string,
    patch: Partial<Lead> & { note?: string },
    actor: StaffProfile,
  ): Promise<Lead>;
  softDeleteLead(id: string, actor: StaffProfile): Promise<void>;
  listConversations(filters?: { search?: string; channel?: string; status?: string }): Promise<Conversation[]>;
  getConversationDetail(id: string): Promise<{ conversation: Conversation; messages: Message[] }>;
  findOrCreateConversation(params: {
    conversation_id?: string;
    session_id?: string;
    channel: 'website' | 'whatsapp';
    parent_display_name?: string;
    parent_phone?: string | null;
    lead_id?: string | null;
    language: LanguageCode;
  }): Promise<Conversation>;
  appendMessage(params: {
    conversation_id: string;
    sender_type: 'parent' | 'ai' | 'staff' | 'system';
    sender_id?: string | null;
    content: string;
    language: LanguageCode;
    knowledge_record_ids?: string[];
    ai_metadata?: Record<string, unknown> | null;
  }): Promise<Message>;
  updateConversation(
    id: string,
    patch: Partial<Pick<Conversation, 'ownership' | 'status' | 'assigned_staff_id' | 'internal_notes' | 'unread_count' | 'lead_id' | 'parent_display_name' | 'parent_phone'>>,
    actor?: StaffProfile | null,
  ): Promise<Conversation>;
  listFollowups(filters?: { status?: string; lead_id?: string }): Promise<FollowupTask[]>;
  createFollowup(
    input: {
      lead_id: string;
      assigned_counsellor_id?: string | null;
      channel: FollowupTask['channel'];
      title: string;
      notes?: string | null;
      due_at: string;
      sequence_step?: number | null;
    },
    actor?: StaffProfile | null,
  ): Promise<FollowupTask>;
  updateFollowup(
    id: string,
    patch: Partial<FollowupTask>,
    actor: StaffProfile,
  ): Promise<FollowupTask>;
  pauseActiveFollowupsForLead(leadId: string, reason: string): Promise<number>;
  listVisits(filters?: { status?: string; date?: string }): Promise<CampusVisit[]>;
  getAvailableSlots(date: string): Promise<Array<{ time_slot: string; available: boolean }>>;
  bookVisit(
    input: {
      parent_name: string;
      phone: string;
      interested_grade: string;
      visit_date: string;
      time_slot: string;
      notes?: string | null;
      external_calendar_event_id?: string | null;
      lead_id?: string | null;
    },
    actor?: StaffProfile | null,
  ): Promise<CampusVisit>;
  updateVisit(
    id: string,
    patch: Partial<CampusVisit>,
    actor: StaffProfile,
  ): Promise<CampusVisit>;
  listProfiles(): Promise<StaffProfile[]>;
  findProfileByEmail(email: string): Promise<StaffProfile | null>;
  listNotifications(): Promise<NotificationLog[]>;
  logNotification(entry: Omit<NotificationLog, 'id' | 'tenant_id' | 'created_at'>): Promise<NotificationLog>;
  listConsents(normalizedPhone?: string): Promise<ConsentRecord[]>;
  isSuppressed(normalizedPhone: string): Promise<boolean>;
  listAuditLogs(): Promise<AuditLog[]>;
  appendAuditLog(entry: Omit<AuditLog, 'id' | 'tenant_id' | 'created_at'>): Promise<AuditLog>;
  getDashboardAnalytics(): Promise<DashboardAnalytics>;
  resetDemoData(actor: StaffProfile): Promise<void>;
}

const PIPELINE_LABELS: Array<{ status: LeadStatus; label: string }> = [
  { status: 'new_lead', label: 'New Lead' },
  { status: 'contacted', label: 'Contacted' },
  { status: 'interested', label: 'Interested' },
  { status: 'visit_scheduled', label: 'Visit Scheduled' },
  { status: 'application_started', label: 'Application Started' },
  { status: 'admitted', label: 'Admitted' },
  { status: 'not_interested', label: 'Not Interested' },
];

export class DemoDataStore implements DataStore {
  public readonly mode = 'demo' as const;
  private state: DemoStoreState;

  constructor(private readonly demoAdminEmail: string) {
    this.state = createInitialDemoState(demoAdminEmail);
  }

  async checkHealth() {
    return {
      ok: true,
      mode: 'demo' as const,
      detail: 'Isolated Demo Mode store active (synthetic data only).',
    };
  }

  async getSchoolSettings(): Promise<SchoolSettings> {
    return structuredClone(this.state.schoolSettings);
  }

  async updateSchoolSettings(
    patch: Partial<SchoolSettings>,
    actor: StaffProfile,
  ): Promise<SchoolSettings> {
    const before = structuredClone(this.state.schoolSettings);
    this.state.schoolSettings = {
      ...this.state.schoolSettings,
      ...patch,
      updated_at: new Date().toISOString(),
    };
    await this.appendAuditLog({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: 'school_settings_updated',
      entity_type: 'school_settings',
      entity_id: this.state.schoolSettings.id,
      before_state: { school_name: before.school_name, official_phone: before.official_phone },
      after_state: {
        official_phone: this.state.schoolSettings.official_phone,
        official_email: this.state.schoolSettings.official_email,
        admissions_open: this.state.schoolSettings.admissions_open,
      },
      ip_address: null,
    });
    return structuredClone(this.state.schoolSettings);
  }

  async listKnowledge(includeUnverified = true): Promise<KnowledgeRecord[]> {
    return this.state.knowledge
      .filter((k) => k.deleted_at === null)
      .filter((k) => (includeUnverified ? true : k.verification_status === 'verified'))
      .map((k) => structuredClone(k));
  }

  async searchVerifiedKnowledge(
    query: string,
    category?: KnowledgeCategory,
  ): Promise<KnowledgeRecord[]> {
    const tokens = query
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    return this.state.knowledge
      .filter((k) => k.deleted_at === null && k.verification_status === 'verified')
      .filter((k) => (category ? k.category === category : true))
      .filter((k) => {
        if (tokens.length === 0) return true;
        const hay = `${k.title} ${k.content} ${k.category}`.toLowerCase();
        return tokens.some((tok) => hay.includes(tok));
      })
      .map((k) => structuredClone(k));
  }

  async createKnowledge(
    input: Omit<
      KnowledgeRecord,
      'id' | 'tenant_id' | 'created_at' | 'updated_at' | 'deleted_at' | 'last_verified_at' | 'approved_by'
    >,
    actor: StaffProfile,
  ): Promise<KnowledgeRecord> {
    const now = new Date().toISOString();
    const status = input.verification_status ?? 'unverified';
    const record: KnowledgeRecord = {
      id: crypto.randomUUID(),
      tenant_id: DEFAULT_TENANT_ID,
      title: input.title,
      category: input.category,
      content: input.content,
      source_type: input.source_type,
      verification_status: status,
      academic_year: input.academic_year ?? null,
      last_verified_at: status === 'verified' ? now : null,
      approved_by: status === 'verified' ? actor.id : null,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    this.state.knowledge.unshift(record);
    await this.appendAuditLog({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: 'knowledge_created',
      entity_type: 'school_knowledge',
      entity_id: record.id,
      before_state: null,
      after_state: { title: record.title, verification_status: record.verification_status },
      ip_address: null,
    });
    return structuredClone(record);
  }

  async updateKnowledge(
    id: string,
    patch: Partial<KnowledgeRecord>,
    actor: StaffProfile,
  ): Promise<KnowledgeRecord> {
    const idx = this.state.knowledge.findIndex((k) => k.id === id && k.deleted_at === null);
    if (idx === -1) throw new NotFoundError('Knowledge record not found.');
    const prev = this.state.knowledge[idx];
    const now = new Date().toISOString();
    const updated: KnowledgeRecord = {
      ...prev,
      ...patch,
      updated_at: now,
      last_verified_at:
        patch.verification_status === 'verified' ? now : prev.last_verified_at,
      approved_by: patch.verification_status === 'verified' ? actor.id : prev.approved_by,
    };
    this.state.knowledge[idx] = updated;
    await this.appendAuditLog({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: 'knowledge_updated',
      entity_type: 'school_knowledge',
      entity_id: id,
      before_state: { verification_status: prev.verification_status },
      after_state: { verification_status: updated.verification_status },
      ip_address: null,
    });
    return structuredClone(updated);
  }

  async approveKnowledge(id: string, actor: StaffProfile): Promise<KnowledgeRecord> {
    return this.updateKnowledge(
      id,
      { verification_status: 'verified', source_type: 'admin_verified' },
      actor,
    );
  }

  async archiveKnowledge(id: string, actor: StaffProfile): Promise<KnowledgeRecord> {
    return this.updateKnowledge(id, { verification_status: 'archived' }, actor);
  }

  async listLeads(filters?: {
    search?: string;
    status?: LeadStatus;
    priority?: LeadPriority;
    grade?: string;
    source?: string;
  }): Promise<Lead[]> {
    const search = filters?.search?.trim().toLowerCase();
    return this.state.leads
      .filter((l) => l.deleted_at === null)
      .filter((l) => (filters?.status ? l.status === filters.status : true))
      .filter((l) => (filters?.priority ? l.priority === filters.priority : true))
      .filter((l) => (filters?.grade ? l.interested_grade === filters.grade : true))
      .filter((l) => (filters?.source ? l.enquiry_source === filters.source : true))
      .filter((l) => {
        if (!search) return true;
        return (
          l.parent_name.toLowerCase().includes(search) ||
          l.phone.toLowerCase().includes(search) ||
          l.normalized_phone.toLowerCase().includes(search) ||
          (l.child_name ?? '').toLowerCase().includes(search) ||
          l.interested_grade.toLowerCase().includes(search)
        );
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((l) => structuredClone(l));
  }

  async getLeadById(id: string): Promise<LeadDetailResult> {
    const lead = this.state.leads.find((l) => l.id === id && l.deleted_at === null);
    if (!lead) throw new NotFoundError('Lead not found.');

    const conversations = this.state.conversations.filter(
      (c) => c.lead_id === id && c.deleted_at === null,
    );
    const convIds = new Set(conversations.map((c) => c.id));

    return {
      lead: structuredClone(lead),
      activities: this.state.activities
        .filter((a) => a.lead_id === id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((a) => structuredClone(a)),
      followups: this.state.followups
        .filter((f) => f.lead_id === id && f.deleted_at === null)
        .sort((a, b) => a.due_at.localeCompare(b.due_at))
        .map((f) => structuredClone(f)),
      visits: this.state.visits
        .filter((v) => v.lead_id === id && v.deleted_at === null)
        .sort((a, b) => b.visit_date.localeCompare(a.visit_date))
        .map((v) => structuredClone(v)),
      conversations: conversations.map((c) => structuredClone(c)),
      messages: this.state.messages
        .filter((m) => convIds.has(m.conversation_id))
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((m) => structuredClone(m)),
      consents: this.state.consents
        .filter((c) => c.lead_id === id || c.normalized_phone === lead.normalized_phone)
        .map((c) => structuredClone(c)),
    };
  }

  async getLeadByNormalizedPhone(normalizedPhone: string): Promise<Lead | null> {
    const found = this.state.leads.find(
      (l) => l.normalized_phone === normalizedPhone && l.deleted_at === null,
    );
    return found ? structuredClone(found) : null;
  }

  async upsertLead(
    input: LeadUpsertInput,
    actor?: StaffProfile | null,
  ): Promise<LeadUpsertResult> {
    const phoneCheck = normalizeAndValidatePhone(input.phone);
    if (!phoneCheck.valid) {
      throw new ConflictError(phoneCheck.error ?? 'Invalid phone number.');
    }

    const now = new Date().toISOString();
    const existingIdx = this.state.leads.findIndex(
      (l) => l.normalized_phone === phoneCheck.normalized && l.deleted_at === null,
    );

    if (existingIdx !== -1) {
      const existing = this.state.leads[existingIdx];
      const updated: Lead = {
        ...existing,
        parent_name: existing.parent_name || input.parent_name,
        email: existing.email || input.email || null,
        child_name: existing.child_name || input.child_name || null,
        child_age: existing.child_age ?? input.child_age ?? null,
        interested_grade:
          existing.interested_grade === 'Undecided' && input.interested_grade !== 'Undecided'
            ? input.interested_grade
            : existing.interested_grade,
        preferred_visit_date: existing.preferred_visit_date || input.preferred_visit_date || null,
        parent_question: input.parent_question
          ? [existing.parent_question, input.parent_question].filter(Boolean).join(' | ')
          : existing.parent_question,
        duplicate_submission_count: existing.duplicate_submission_count + 1,
        updated_at: now,
      };
      this.state.leads[existingIdx] = updated;

      this.state.activities.unshift({
        id: crypto.randomUUID(),
        tenant_id: DEFAULT_TENANT_ID,
        lead_id: updated.id,
        actor_id: actor?.id ?? null,
        actor_type: actor ? 'staff' : 'system',
        activity_type: 'duplicate_enquiry',
        summary: `Duplicate enquiry merged via normalized phone (${phoneCheck.normalized}).`,
        metadata: { source: input.enquiry_source, question: input.parent_question ?? null },
        created_at: now,
      });

      return { lead: structuredClone(updated), isDuplicate: true };
    }

    const score =
      input.ai_lead_score ??
      Math.min(
        95,
        45 +
          (input.interested_grade !== 'Undecided' ? 15 : 0) +
          (input.preferred_visit_date ? 20 : 0) +
          (input.child_age ? 10 : 0),
      );

    const newLead: Lead = {
      id: crypto.randomUUID(),
      tenant_id: DEFAULT_TENANT_ID,
      parent_name: input.parent_name,
      phone: input.phone,
      normalized_phone: phoneCheck.normalized,
      email: input.email || null,
      child_name: input.child_name || null,
      child_age: input.child_age ?? null,
      interested_grade: input.interested_grade,
      academic_year: input.academic_year || null,
      preferred_language: input.preferred_language,
      enquiry_source: input.enquiry_source,
      preferred_visit_date: input.preferred_visit_date || null,
      parent_question: input.parent_question || null,
      status: input.status ?? 'new_lead',
      priority: input.priority ?? (input.preferred_visit_date ? 'high' : 'normal'),
      ai_lead_score: score,
      assigned_counsellor_id: input.assigned_counsellor_id ?? null,
      next_followup_at: new Date(Date.now() + 24 * 3600_000).toISOString(),
      duplicate_submission_count: 0,
      opted_out: false,
      is_demo: true,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };

    this.state.leads.unshift(newLead);

    this.state.activities.unshift({
      id: crypto.randomUUID(),
      tenant_id: DEFAULT_TENANT_ID,
      lead_id: newLead.id,
      actor_id: actor?.id ?? null,
      actor_type: actor ? 'staff' : 'parent',
      activity_type: 'created',
      summary: `Lead created via ${input.enquiry_source} for ${input.interested_grade}.`,
      metadata: { source: input.enquiry_source },
      created_at: now,
    });

    this.state.consents.push({
      id: crypto.randomUUID(),
      tenant_id: DEFAULT_TENANT_ID,
      lead_id: newLead.id,
      normalized_phone: newLead.normalized_phone,
      channel: 'phone',
      consented: input.consent_call ?? true,
      source: input.enquiry_source,
      recorded_at: now,
      withdrawn_at: null,
      created_at: now,
    });

    if (input.consent_whatsapp) {
      this.state.consents.push({
        id: crypto.randomUUID(),
        tenant_id: DEFAULT_TENANT_ID,
        lead_id: newLead.id,
        normalized_phone: newLead.normalized_phone,
        channel: 'whatsapp',
        consented: true,
        source: input.enquiry_source,
        recorded_at: now,
        withdrawn_at: null,
        created_at: now,
      });
    }

    // Create initial scheduled follow-up task (unless already admitted/not_interested)
    if (newLead.status !== 'not_interested' && newLead.status !== 'admitted') {
      await this.createFollowup(
        {
          lead_id: newLead.id,
          assigned_counsellor_id: newLead.assigned_counsellor_id,
          channel: 'phone',
          title: `Follow up with ${newLead.parent_name} (${newLead.interested_grade})`,
          notes: newLead.parent_question ?? 'Initial enquiry follow-up.',
          due_at: new Date(Date.now() + 24 * 3600_000).toISOString(),
          sequence_step: 1,
        },
        actor,
      );
    }

    return { lead: structuredClone(newLead), isDuplicate: false };
  }

  async updateLead(
    id: string,
    patch: Partial<Lead> & { note?: string },
    actor: StaffProfile,
  ): Promise<Lead> {
    const idx = this.state.leads.findIndex((l) => l.id === id && l.deleted_at === null);
    if (idx === -1) throw new NotFoundError('Lead not found.');

    const prev = this.state.leads[idx];
    const now = new Date().toISOString();
    let normalizedPhone = prev.normalized_phone;

    if (patch.phone && patch.phone !== prev.phone) {
      const check = normalizeAndValidatePhone(patch.phone);
      if (!check.valid) throw new ConflictError(check.error ?? 'Invalid phone.');
      const collision = this.state.leads.find(
        (l) => l.id !== id && l.normalized_phone === check.normalized && l.deleted_at === null,
      );
      if (collision) {
        throw new ConflictError('Another active lead already uses this phone number.');
      }
      normalizedPhone = check.normalized;
    }

    const { note, ...leadPatch } = patch;
    const updated: Lead = {
      ...prev,
      ...leadPatch,
      normalized_phone: normalizedPhone,
      updated_at: now,
    };
    this.state.leads[idx] = updated;

    if (prev.status !== updated.status) {
      this.state.activities.unshift({
        id: crypto.randomUUID(),
        tenant_id: DEFAULT_TENANT_ID,
        lead_id: id,
        actor_id: actor.id,
        actor_type: 'staff',
        activity_type: 'status_change',
        summary: `Status updated from ${prev.status} to ${updated.status}.`,
        metadata: { from: prev.status, to: updated.status },
        created_at: now,
      });

      if (updated.status === 'not_interested' || updated.status === 'admitted') {
        await this.pauseActiveFollowupsForLead(
          id,
          `Auto-paused when lead status became ${updated.status}.`,
        );
      }
    }

    if (prev.priority !== updated.priority) {
      this.state.activities.unshift({
        id: crypto.randomUUID(),
        tenant_id: DEFAULT_TENANT_ID,
        lead_id: id,
        actor_id: actor.id,
        actor_type: 'staff',
        activity_type: 'priority_change',
        summary: `Priority changed from ${prev.priority} to ${updated.priority}.`,
        metadata: { from: prev.priority, to: updated.priority },
        created_at: now,
      });
    }

    if (updated.opted_out && !prev.opted_out) {
      await this.pauseActiveFollowupsForLead(id, 'Parent opted out of communications.');
      this.state.consents.push({
        id: crypto.randomUUID(),
        tenant_id: DEFAULT_TENANT_ID,
        lead_id: id,
        normalized_phone: updated.normalized_phone,
        channel: 'all',
        consented: false,
        source: 'admin_opt_out',
        recorded_at: now,
        withdrawn_at: now,
        created_at: now,
      });
    }

    if (note) {
      this.state.activities.unshift({
        id: crypto.randomUUID(),
        tenant_id: DEFAULT_TENANT_ID,
        lead_id: id,
        actor_id: actor.id,
        actor_type: 'staff',
        activity_type: 'note_added',
        summary: note,
        metadata: {},
        created_at: now,
      });
    }

    await this.appendAuditLog({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: 'lead_updated',
      entity_type: 'leads',
      entity_id: id,
      before_state: { status: prev.status, priority: prev.priority, opted_out: prev.opted_out },
      after_state: {
        status: updated.status,
        priority: updated.priority,
        opted_out: updated.opted_out,
      },
      ip_address: null,
    });

    return structuredClone(updated);
  }

  async softDeleteLead(id: string, actor: StaffProfile): Promise<void> {
    const idx = this.state.leads.findIndex((l) => l.id === id && l.deleted_at === null);
    if (idx === -1) throw new NotFoundError('Lead not found.');
    const now = new Date().toISOString();
    this.state.leads[idx] = { ...this.state.leads[idx], deleted_at: now, updated_at: now };
    await this.pauseActiveFollowupsForLead(id, 'Lead archived/deleted.');
    await this.appendAuditLog({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: 'lead_soft_deleted',
      entity_type: 'leads',
      entity_id: id,
      before_state: { parent_name: this.state.leads[idx].parent_name },
      after_state: { deleted_at: now },
      ip_address: null,
    });
  }

  async listConversations(filters?: {
    search?: string;
    channel?: string;
    status?: string;
  }): Promise<Conversation[]> {
    const search = filters?.search?.trim().toLowerCase();
    return this.state.conversations
      .filter((c) => c.deleted_at === null)
      .filter((c) => (filters?.channel ? c.channel === filters.channel : true))
      .filter((c) => (filters?.status ? c.status === filters.status : true))
      .filter((c) => {
        if (!search) return true;
        return (
          c.parent_display_name.toLowerCase().includes(search) ||
          (c.parent_phone ?? '').toLowerCase().includes(search)
        );
      })
      .sort((a, b) => b.last_message_at.localeCompare(a.last_message_at))
      .map((c) => structuredClone(c));
  }

  async getConversationDetail(id: string) {
    const conversation = this.state.conversations.find(
      (c) => c.id === id && c.deleted_at === null,
    );
    if (!conversation) throw new NotFoundError('Conversation not found.');
    const messages = this.state.messages
      .filter((m) => m.conversation_id === id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((m) => structuredClone(m));
    return { conversation: structuredClone(conversation), messages };
  }

  async findOrCreateConversation(params: {
    conversation_id?: string;
    session_id?: string;
    channel: 'website' | 'whatsapp';
    parent_display_name?: string;
    parent_phone?: string | null;
    lead_id?: string | null;
    language: LanguageCode;
  }): Promise<Conversation> {
    if (params.conversation_id) {
      const byId = this.state.conversations.find(
        (c) => c.id === params.conversation_id && c.deleted_at === null,
      );
      if (byId) return structuredClone(byId);
    }

    if (params.session_id) {
      const bySession = this.state.conversations.find(
        (c) => c.external_session_id === params.session_id && c.deleted_at === null,
      );
      if (bySession) return structuredClone(bySession);
    }

    const now = new Date().toISOString();
    const created: Conversation = {
      id: params.conversation_id ?? crypto.randomUUID(),
      tenant_id: DEFAULT_TENANT_ID,
      lead_id: params.lead_id ?? null,
      channel: params.channel,
      external_session_id: params.session_id ?? null,
      parent_display_name: params.parent_display_name ?? 'Website Visitor (Parent)',
      parent_phone: params.parent_phone ?? null,
      language: params.language,
      ownership: 'ai',
      status: 'open',
      unread_count: 0,
      assigned_staff_id: null,
      internal_notes: null,
      is_demo: true,
      last_message_at: now,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    this.state.conversations.unshift(created);
    return structuredClone(created);
  }

  async appendMessage(params: {
    conversation_id: string;
    sender_type: 'parent' | 'ai' | 'staff' | 'system';
    sender_id?: string | null;
    content: string;
    language: LanguageCode;
    knowledge_record_ids?: string[];
    ai_metadata?: Record<string, unknown> | null;
  }): Promise<Message> {
    const convIdx = this.state.conversations.findIndex(
      (c) => c.id === params.conversation_id && c.deleted_at === null,
    );
    if (convIdx === -1) throw new NotFoundError('Conversation not found.');

    const now = new Date().toISOString();
    const message: Message = {
      id: crypto.randomUUID(),
      tenant_id: DEFAULT_TENANT_ID,
      conversation_id: params.conversation_id,
      sender_type: params.sender_type,
      sender_id: params.sender_id ?? null,
      content: params.content,
      language: params.language,
      knowledge_record_ids: params.knowledge_record_ids ?? [],
      ai_metadata: params.ai_metadata ?? null,
      is_demo: true,
      created_at: now,
    };
    this.state.messages.push(message);

    const conv = this.state.conversations[convIdx];
    this.state.conversations[convIdx] = {
      ...conv,
      language: params.language,
      last_message_at: now,
      updated_at: now,
      unread_count: params.sender_type === 'parent' ? conv.unread_count + 1 : 0,
    };

    return structuredClone(message);
  }

  async updateConversation(
    id: string,
    patch: Partial<
      Pick<
        Conversation,
        | 'ownership'
        | 'status'
        | 'assigned_staff_id'
        | 'internal_notes'
        | 'unread_count'
        | 'lead_id'
        | 'parent_display_name'
        | 'parent_phone'
      >
    >,
    actor?: StaffProfile | null,
  ): Promise<Conversation> {
    const idx = this.state.conversations.findIndex((c) => c.id === id && c.deleted_at === null);
    if (idx === -1) throw new NotFoundError('Conversation not found.');
    const prev = this.state.conversations[idx];
    const now = new Date().toISOString();
    const updated: Conversation = {
      ...prev,
      ...patch,
      updated_at: now,
    };
    this.state.conversations[idx] = updated;

    if (patch.ownership === 'human' && prev.ownership !== 'human' && updated.lead_id) {
      await this.pauseActiveFollowupsForLead(
        updated.lead_id,
        'Staff took over conversation via human handover.',
      );
    }

    if (actor) {
      await this.appendAuditLog({
        actor_id: actor.id,
        actor_email: actor.email,
        actor_role: actor.role,
        action: 'conversation_updated',
        entity_type: 'conversations',
        entity_id: id,
        before_state: { ownership: prev.ownership, status: prev.status },
        after_state: { ownership: updated.ownership, status: updated.status },
        ip_address: null,
      });
    }
    return structuredClone(updated);
  }

  async listFollowups(filters?: { status?: string; lead_id?: string }): Promise<FollowupTask[]> {
    return this.state.followups
      .filter((f) => f.deleted_at === null)
      .filter((f) => (filters?.status ? f.status === filters.status : true))
      .filter((f) => (filters?.lead_id ? f.lead_id === filters.lead_id : true))
      .sort((a, b) => a.due_at.localeCompare(b.due_at))
      .map((f) => structuredClone(f));
  }

  async createFollowup(
    input: {
      lead_id: string;
      assigned_counsellor_id?: string | null;
      channel: FollowupTask['channel'];
      title: string;
      notes?: string | null;
      due_at: string;
      sequence_step?: number | null;
    },
    actor?: StaffProfile | null,
  ): Promise<FollowupTask> {
    const lead = this.state.leads.find((l) => l.id === input.lead_id && l.deleted_at === null);
    if (!lead) throw new NotFoundError('Associated lead not found.');
    if (lead.opted_out || lead.status === 'not_interested') {
      throw new ConflictError('Cannot schedule follow-up for opted-out or not-interested lead.');
    }

    const now = new Date().toISOString();
    const task: FollowupTask = {
      id: crypto.randomUUID(),
      tenant_id: DEFAULT_TENANT_ID,
      lead_id: input.lead_id,
      assigned_counsellor_id: input.assigned_counsellor_id ?? lead.assigned_counsellor_id,
      channel: input.channel,
      title: input.title,
      notes: input.notes ?? null,
      due_at: input.due_at,
      status: 'scheduled',
      sequence_step: input.sequence_step ?? null,
      completed_at: null,
      cancelled_reason: null,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    this.state.followups.push(task);

    this.state.activities.unshift({
      id: crypto.randomUUID(),
      tenant_id: DEFAULT_TENANT_ID,
      lead_id: input.lead_id,
      actor_id: actor?.id ?? null,
      actor_type: actor ? 'staff' : 'system',
      activity_type: 'followup_scheduled',
      summary: `Follow-up scheduled: ${input.title}`,
      metadata: { due_at: input.due_at },
      created_at: now,
    });

    return structuredClone(task);
  }

  async updateFollowup(
    id: string,
    patch: Partial<FollowupTask>,
    actor: StaffProfile,
  ): Promise<FollowupTask> {
    const idx = this.state.followups.findIndex((f) => f.id === id && f.deleted_at === null);
    if (idx === -1) throw new NotFoundError('Follow-up task not found.');
    const prev = this.state.followups[idx];
    const now = new Date().toISOString();
    const updated: FollowupTask = {
      ...prev,
      ...patch,
      completed_at: patch.status === 'completed' ? now : prev.completed_at,
      updated_at: now,
    };
    this.state.followups[idx] = updated;

    if (patch.status === 'completed' && prev.status !== 'completed') {
      this.state.activities.unshift({
        id: crypto.randomUUID(),
        tenant_id: DEFAULT_TENANT_ID,
        lead_id: updated.lead_id,
        actor_id: actor.id,
        actor_type: 'staff',
        activity_type: 'followup_completed',
        summary: `Follow-up completed: ${updated.title}`,
        metadata: {},
        created_at: now,
      });
    }

    return structuredClone(updated);
  }

  async pauseActiveFollowupsForLead(leadId: string, reason: string): Promise<number> {
    let count = 0;
    const now = new Date().toISOString();
    this.state.followups = this.state.followups.map((f) => {
      if (f.lead_id === leadId && f.status === 'scheduled' && f.deleted_at === null) {
        count += 1;
        return {
          ...f,
          status: 'paused',
          cancelled_reason: reason,
          updated_at: now,
        };
      }
      return f;
    });
    return count;
  }

  async listVisits(filters?: { status?: string; date?: string }): Promise<CampusVisit[]> {
    return this.state.visits
      .filter((v) => v.deleted_at === null)
      .filter((v) => (filters?.status ? v.status === filters.status : true))
      .filter((v) => (filters?.date ? v.visit_date === filters.date : true))
      .sort((a, b) => a.visit_date.localeCompare(b.visit_date))
      .map((v) => structuredClone(v));
  }

  async getAvailableSlots(date: string): Promise<Array<{ time_slot: string; available: boolean }>> {
    const activeBooked = new Set(
      this.state.visits
        .filter(
          (v) =>
            v.visit_date === date &&
            v.deleted_at === null &&
            (v.status === 'pending' || v.status === 'confirmed' || v.status === 'rescheduled'),
        )
        .map((v) => v.time_slot),
    );

    return this.state.schoolSettings.visit_slots_config.map((slot) => ({
      time_slot: slot,
      available: !activeBooked.has(slot),
    }));
  }

  async bookVisit(
    input: {
      parent_name: string;
      phone: string;
      interested_grade: string;
      visit_date: string;
      time_slot: string;
      notes?: string | null;
      external_calendar_event_id?: string | null;
      lead_id?: string | null;
    },
    actor?: StaffProfile | null,
  ): Promise<CampusVisit> {
    const phoneCheck = normalizeAndValidatePhone(input.phone);
    if (!phoneCheck.valid) {
      throw new ConflictError(phoneCheck.error ?? 'Invalid phone number.');
    }

    const slotConflict = this.state.visits.find(
      (v) =>
        v.visit_date === input.visit_date &&
        v.time_slot === input.time_slot &&
        v.deleted_at === null &&
        (v.status === 'pending' || v.status === 'confirmed' || v.status === 'rescheduled'),
    );
    if (slotConflict) {
      throw new ConflictError(
        `The time slot ${input.time_slot} on ${input.visit_date} (Asia/Kolkata) is already booked. Please choose another slot.`,
      );
    }

    const duplicateParentSameDay = this.state.visits.find(
      (v) =>
        v.visit_date === input.visit_date &&
        v.normalized_phone === phoneCheck.normalized &&
        v.deleted_at === null &&
        v.status !== 'cancelled',
    );
    if (duplicateParentSameDay) {
      throw new ConflictError(
        `A campus visit is already booked for this phone number on ${input.visit_date}.`,
      );
    }

    let leadId = input.lead_id ?? null;
    if (!leadId) {
      const upserted = await this.upsertLead(
        {
          parent_name: input.parent_name,
          phone: input.phone,
          interested_grade: (input.interested_grade as GradeOption) ?? 'Undecided',
          preferred_language: 'en',
          enquiry_source: 'campus_visit',
          preferred_visit_date: input.visit_date,
          status: 'visit_scheduled',
          priority: 'high',
        },
        actor,
      );
      leadId = upserted.lead.id;
    }

    const now = new Date().toISOString();
    const visit: CampusVisit = {
      id: crypto.randomUUID(),
      tenant_id: DEFAULT_TENANT_ID,
      lead_id: leadId,
      parent_name: input.parent_name,
      normalized_phone: phoneCheck.normalized,
      parent_phone: input.phone,
      interested_grade: input.interested_grade,
      visit_date: input.visit_date,
      time_slot: input.time_slot,
      timezone: 'Asia/Kolkata',
      status: 'confirmed',
      assigned_staff_id: actor?.id ?? null,
      external_calendar_event_id: input.external_calendar_event_id ?? null,
      notes: input.notes ?? null,
      is_demo: true,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    this.state.visits.unshift(visit);

    if (leadId) {
      const leadIdx = this.state.leads.findIndex((l) => l.id === leadId);
      if (leadIdx !== -1) {
        this.state.leads[leadIdx] = {
          ...this.state.leads[leadIdx],
          status: 'visit_scheduled',
          preferred_visit_date: input.visit_date,
          updated_at: now,
        };
      }
      await this.pauseActiveFollowupsForLead(leadId, 'Campus visit scheduled.');
      this.state.activities.unshift({
        id: crypto.randomUUID(),
        tenant_id: DEFAULT_TENANT_ID,
        lead_id: leadId,
        actor_id: actor?.id ?? null,
        actor_type: actor ? 'staff' : 'parent',
        activity_type: 'visit_booked',
        summary: `Campus visit booked for ${input.visit_date} (${input.time_slot} IST).`,
        metadata: { visit_id: visit.id },
        created_at: now,
      });
    }

    return structuredClone(visit);
  }

  async updateVisit(
    id: string,
    patch: Partial<CampusVisit>,
    actor: StaffProfile,
  ): Promise<CampusVisit> {
    const idx = this.state.visits.findIndex((v) => v.id === id && v.deleted_at === null);
    if (idx === -1) throw new NotFoundError('Campus visit not found.');
    const prev = this.state.visits[idx];

    const targetDate = patch.visit_date ?? prev.visit_date;
    const targetSlot = patch.time_slot ?? prev.time_slot;
    const targetStatus = patch.status ?? prev.status;

    if (
      targetStatus !== 'cancelled' &&
      targetStatus !== 'completed' &&
      (targetDate !== prev.visit_date || targetSlot !== prev.time_slot)
    ) {
      const conflict = this.state.visits.find(
        (v) =>
          v.id !== id &&
          v.visit_date === targetDate &&
          v.time_slot === targetSlot &&
          v.deleted_at === null &&
          (v.status === 'pending' || v.status === 'confirmed' || v.status === 'rescheduled'),
      );
      if (conflict) {
        throw new ConflictError(
          `Slot ${targetSlot} on ${targetDate} is already occupied.`,
        );
      }
    }

    const now = new Date().toISOString();
    const updated: CampusVisit = {
      ...prev,
      ...patch,
      updated_at: now,
    };
    this.state.visits[idx] = updated;

    if (updated.lead_id) {
      this.state.activities.unshift({
        id: crypto.randomUUID(),
        tenant_id: DEFAULT_TENANT_ID,
        lead_id: updated.lead_id,
        actor_id: actor.id,
        actor_type: 'staff',
        activity_type: 'visit_updated',
        summary: `Campus visit updated (${updated.status}, ${updated.visit_date} ${updated.time_slot}).`,
        metadata: { visit_id: id },
        created_at: now,
      });
    }

    return structuredClone(updated);
  }

  async listProfiles(): Promise<StaffProfile[]> {
    return this.state.profiles.map((p) => structuredClone(p));
  }

  async findProfileByEmail(email: string): Promise<StaffProfile | null> {
    const found = this.state.profiles.find(
      (p) => p.email.toLowerCase() === email.toLowerCase() && p.is_active,
    );
    return found ? structuredClone(found) : null;
  }

  async listNotifications(): Promise<NotificationLog[]> {
    return [...this.state.notifications]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((n) => structuredClone(n));
  }

  async logNotification(
    entry: Omit<NotificationLog, 'id' | 'tenant_id' | 'created_at'>,
  ): Promise<NotificationLog> {
    if (entry.idempotency_key) {
      const dup = this.state.notifications.find(
        (n) => n.idempotency_key === entry.idempotency_key,
      );
      if (dup) return structuredClone(dup);
    }

    const record: NotificationLog = {
      id: crypto.randomUUID(),
      tenant_id: DEFAULT_TENANT_ID,
      ...entry,
      created_at: new Date().toISOString(),
    };
    this.state.notifications.unshift(record);
    return structuredClone(record);
  }

  async listConsents(normalizedPhone?: string): Promise<ConsentRecord[]> {
    return this.state.consents
      .filter((c) => (normalizedPhone ? c.normalized_phone === normalizedPhone : true))
      .map((c) => structuredClone(c));
  }

  async isSuppressed(normalizedPhone: string): Promise<boolean> {
    const lead = this.state.leads.find(
      (l) => l.normalized_phone === normalizedPhone && l.deleted_at === null,
    );
    if (lead?.opted_out) return true;
    const withdrawn = this.state.consents.find(
      (c) =>
        c.normalized_phone === normalizedPhone &&
        (c.channel === 'all' || c.channel === 'whatsapp') &&
        !c.consented,
    );
    return Boolean(withdrawn);
  }

  async listAuditLogs(): Promise<AuditLog[]> {
    return [...this.state.auditLogs]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((a) => structuredClone(a));
  }

  async appendAuditLog(
    entry: Omit<AuditLog, 'id' | 'tenant_id' | 'created_at'>,
  ): Promise<AuditLog> {
    const log: AuditLog = {
      id: crypto.randomUUID(),
      tenant_id: DEFAULT_TENANT_ID,
      ...entry,
      created_at: new Date().toISOString(),
    };
    this.state.auditLogs.unshift(log);
    return structuredClone(log);
  }

  async getDashboardAnalytics(): Promise<DashboardAnalytics> {
    const leads = this.state.leads.filter((l) => l.deleted_at === null);
    const todayStr = new Date().toISOString().slice(0, 10);

    const total = leads.length;
    const todays = leads.filter((l) => l.created_at.slice(0, 10) === todayStr).length;
    const newLeads = leads.filter((l) => l.status === 'new_lead').length;
    const interested = leads.filter((l) => l.status === 'interested').length;
    const highPriority = leads.filter(
      (l) => l.priority === 'high' || l.priority === 'urgent',
    ).length;
    const dueFollowups = this.state.followups.filter(
      (f) => f.deleted_at === null && f.status === 'scheduled',
    );
    const activeVisits = this.state.visits.filter(
      (v) => v.deleted_at === null && v.status !== 'cancelled',
    );
    const applicationsStarted = leads.filter((l) => l.status === 'application_started').length;
    const admitted = leads.filter((l) => l.status === 'admitted').length;

    // Accurate denominator: confirmed admissions / total active enquiries
    const admissionRate = total > 0 ? Math.round((admitted / total) * 1000) / 10 : 0;

    // 7-day trend
    const trendMap = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
      trendMap.set(d, 0);
    }
    for (const l of leads) {
      const day = l.created_at.slice(0, 10);
      if (trendMap.has(day)) {
        trendMap.set(day, (trendMap.get(day) ?? 0) + 1);
      }
    }

    const sourceMap = new Map<string, number>();
    const gradeMap = new Map<string, number>();
    const langMap = new Map<string, number>();
    for (const l of leads) {
      sourceMap.set(l.enquiry_source, (sourceMap.get(l.enquiry_source) ?? 0) + 1);
      gradeMap.set(l.interested_grade, (gradeMap.get(l.interested_grade) ?? 0) + 1);
      langMap.set(l.preferred_language, (langMap.get(l.preferred_language) ?? 0) + 1);
    }

    return {
      summary: {
        total_enquiries: total,
        todays_enquiries: todays,
        new_leads: newLeads,
        interested_parents: interested,
        high_priority_leads: highPriority,
        followups_due: dueFollowups.length,
        campus_visits: activeVisits.length,
        applications_started: applicationsStarted,
        confirmed_admissions: admitted,
        admission_rate_percent: admissionRate,
        denominator_note:
          'Calculated strictly as confirmed admissions divided by total active enquiries.',
      },
      enquiry_trend: Array.from(trendMap.entries()).map(([date, count]) => ({ date, count })),
      lead_sources: Array.from(sourceMap.entries()).map(([source, count]) => ({ source, count })),
      grade_distribution: Array.from(gradeMap.entries()).map(([grade, count]) => ({
        grade,
        count,
      })),
      pipeline_stages: PIPELINE_LABELS.map((stage) => ({
        status: stage.status,
        label: stage.label,
        count: leads.filter((l) => l.status === stage.status).length,
      })),
      language_breakdown: Array.from(langMap.entries()).map(([language, count]) => ({
        language,
        count,
      })),
      upcoming_visits: activeVisits
        .sort((a, b) => a.visit_date.localeCompare(b.visit_date))
        .slice(0, 5)
        .map((v) => structuredClone(v)),
      recent_activities: this.state.activities.slice(0, 8).map((a) => structuredClone(a)),
      due_followups: dueFollowups.slice(0, 6).map((f) => structuredClone(f)),
    };
  }

  async resetDemoData(actor: StaffProfile): Promise<void> {
    this.state = createInitialDemoState(this.demoAdminEmail);
    await this.appendAuditLog({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: 'demo_data_reset',
      entity_type: 'system',
      entity_id: DEFAULT_TENANT_ID,
      before_state: null,
      after_state: { reset_by: actor.email },
      ip_address: null,
    });
  }
}

/**
 * Live Supabase PostgreSQL DataStore using service-role client strictly on the backend.
 * Throws explicit ConfigurationError if required Supabase credentials are missing.
 */
export class SupabaseDataStore implements DataStore {
  public readonly mode = 'supabase' as const;
  private readonly client: SupabaseClient;

  constructor(private readonly config: AppConfig) {
    if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
      throw new ConfigurationError(
        'Supabase live mode requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
      );
    }
    this.client = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  async checkHealth() {
    const { error } = await this.client.from('school_settings').select('id').limit(1);
    if (error) {
      return { ok: false, mode: 'supabase' as const, detail: error.message };
    }
    return { ok: true, mode: 'supabase' as const, detail: 'Connected to Supabase PostgreSQL.' };
  }

  async getSchoolSettings(): Promise<SchoolSettings> {
    const { data, error } = await this.client
      .from('school_settings')
      .select('*')
      .eq('tenant_id', DEFAULT_TENANT_ID)
      .single();
    if (error || !data) throw new NotFoundError('School settings not initialized in database.');
    return data as SchoolSettings;
  }

  async updateSchoolSettings(
    patch: Partial<SchoolSettings>,
    actor: StaffProfile,
  ): Promise<SchoolSettings> {
    const { data, error } = await this.client
      .from('school_settings')
      .update({ ...patch, updated_by: actor.id })
      .eq('tenant_id', DEFAULT_TENANT_ID)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to update school settings.');
    return data as SchoolSettings;
  }

  async listKnowledge(includeUnverified = true): Promise<KnowledgeRecord[]> {
    let q = this.client.from('school_knowledge').select('*').is('deleted_at', null);
    if (!includeUnverified) q = q.eq('verification_status', 'verified');
    const { data, error } = await q.order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as KnowledgeRecord[];
  }

  async searchVerifiedKnowledge(
    query: string,
    category?: KnowledgeCategory,
  ): Promise<KnowledgeRecord[]> {
    let q = this.client
      .from('school_knowledge')
      .select('*')
      .is('deleted_at', null)
      .eq('verification_status', 'verified');
    if (category) q = q.eq('category', category);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    const tokens = query
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    return ((data ?? []) as KnowledgeRecord[]).filter((k) => {
      if (tokens.length === 0) return true;
      const hay = `${k.title} ${k.content} ${k.category}`.toLowerCase();
      return tokens.some((t) => hay.includes(t));
    });
  }

  async createKnowledge(
    input: Omit<
      KnowledgeRecord,
      'id' | 'tenant_id' | 'created_at' | 'updated_at' | 'deleted_at' | 'last_verified_at' | 'approved_by'
    >,
    actor: StaffProfile,
  ): Promise<KnowledgeRecord> {
    const status = input.verification_status ?? 'unverified';
    const { data, error } = await this.client
      .from('school_knowledge')
      .insert({
        ...input,
        verification_status: status,
        approved_by: status === 'verified' ? actor.id : null,
        last_verified_at: status === 'verified' ? new Date().toISOString() : null,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to create knowledge record.');
    return data as KnowledgeRecord;
  }

  async updateKnowledge(
    id: string,
    patch: Partial<KnowledgeRecord>,
    actor: StaffProfile,
  ): Promise<KnowledgeRecord> {
    const extra =
      patch.verification_status === 'verified'
        ? { approved_by: actor.id, last_verified_at: new Date().toISOString() }
        : {};
    const { data, error } = await this.client
      .from('school_knowledge')
      .update({ ...patch, ...extra })
      .eq('id', id)
      .is('deleted_at', null)
      .select('*')
      .single();
    if (error || !data) throw new NotFoundError('Knowledge record not found.');
    return data as KnowledgeRecord;
  }

  async approveKnowledge(id: string, actor: StaffProfile): Promise<KnowledgeRecord> {
    return this.updateKnowledge(
      id,
      { verification_status: 'verified', source_type: 'admin_verified' },
      actor,
    );
  }

  async archiveKnowledge(id: string, actor: StaffProfile): Promise<KnowledgeRecord> {
    return this.updateKnowledge(id, { verification_status: 'archived' }, actor);
  }

  async listLeads(filters?: {
    search?: string;
    status?: LeadStatus;
    priority?: LeadPriority;
    grade?: string;
    source?: string;
  }): Promise<Lead[]> {
    let q = this.client.from('leads').select('*').is('deleted_at', null);
    if (filters?.status) q = q.eq('status', filters.status);
    if (filters?.priority) q = q.eq('priority', filters.priority);
    if (filters?.grade) q = q.eq('interested_grade', filters.grade);
    if (filters?.source) q = q.eq('enquiry_source', filters.source);
    const { data, error } = await q.order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Lead[];
    if (!filters?.search) return rows;
    const s = filters.search.toLowerCase();
    return rows.filter(
      (l) =>
        l.parent_name.toLowerCase().includes(s) ||
        l.phone.toLowerCase().includes(s) ||
        l.normalized_phone.toLowerCase().includes(s),
    );
  }

  async getLeadById(id: string): Promise<LeadDetailResult> {
    const { data: lead, error } = await this.client
      .from('leads')
      .select('*')
      .eq('id', id)
      .is('deleted_at', null)
      .single();
    if (error || !lead) throw new NotFoundError('Lead not found.');

    const [activitiesRes, followupsRes, visitsRes, convsRes, consentsRes] = await Promise.all([
      this.client.from('lead_activity').select('*').eq('lead_id', id).order('created_at', { ascending: false }),
      this.client.from('followup_tasks').select('*').eq('lead_id', id).is('deleted_at', null),
      this.client.from('campus_visits').select('*').eq('lead_id', id).is('deleted_at', null),
      this.client.from('conversations').select('*').eq('lead_id', id).is('deleted_at', null),
      this.client.from('consent_records').select('*').eq('lead_id', id),
    ]);

    const conversations = (convsRes.data ?? []) as Conversation[];
    const convIds = conversations.map((c) => c.id);
    const messages =
      convIds.length > 0
        ? (((await this.client.from('messages').select('*').in('conversation_id', convIds)).data ??
            []) as Message[])
        : [];

    return {
      lead: lead as Lead,
      activities: (activitiesRes.data ?? []) as LeadActivity[],
      followups: (followupsRes.data ?? []) as FollowupTask[],
      visits: (visitsRes.data ?? []) as CampusVisit[],
      conversations,
      messages,
      consents: (consentsRes.data ?? []) as ConsentRecord[],
    };
  }

  async getLeadByNormalizedPhone(normalizedPhone: string): Promise<Lead | null> {
    const { data } = await this.client
      .from('leads')
      .select('*')
      .eq('normalized_phone', normalizedPhone)
      .is('deleted_at', null)
      .maybeSingle();
    return (data as Lead | null) ?? null;
  }

  async upsertLead(input: LeadUpsertInput, actor?: StaffProfile | null): Promise<LeadUpsertResult> {
    const phoneCheck = normalizeAndValidatePhone(input.phone);
    if (!phoneCheck.valid) throw new ConflictError(phoneCheck.error ?? 'Invalid phone number.');

    const existing = await this.getLeadByNormalizedPhone(phoneCheck.normalized);
    if (existing) {
      const { data, error } = await this.client
        .from('leads')
        .update({
          duplicate_submission_count: existing.duplicate_submission_count + 1,
          parent_question: input.parent_question
            ? [existing.parent_question, input.parent_question].filter(Boolean).join(' | ')
            : existing.parent_question,
        })
        .eq('id', existing.id)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to merge duplicate lead.');
      return { lead: data as Lead, isDuplicate: true };
    }

    const { data, error } = await this.client
      .from('leads')
      .insert({
        parent_name: input.parent_name,
        phone: input.phone,
        normalized_phone: phoneCheck.normalized,
        email: input.email || null,
        child_name: input.child_name || null,
        child_age: input.child_age ?? null,
        interested_grade: input.interested_grade,
        academic_year: input.academic_year || null,
        preferred_language: input.preferred_language,
        enquiry_source: input.enquiry_source,
        preferred_visit_date: input.preferred_visit_date || null,
        parent_question: input.parent_question || null,
        status: input.status ?? 'new_lead',
        priority: input.priority ?? 'normal',
        ai_lead_score: input.ai_lead_score ?? 60,
        assigned_counsellor_id: input.assigned_counsellor_id ?? null,
        is_demo: false,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to create lead.');

    await this.client.from('lead_activity').insert({
      lead_id: (data as Lead).id,
      actor_id: actor?.id ?? null,
      actor_type: actor ? 'staff' : 'parent',
      activity_type: 'created',
      summary: `Lead created via ${input.enquiry_source}.`,
      metadata: {},
    });

    return { lead: data as Lead, isDuplicate: false };
  }

  async updateLead(
    id: string,
    patch: Partial<Lead> & { note?: string },
    actor: StaffProfile,
  ): Promise<Lead> {
    const { note, ...rest } = patch;
    const { data, error } = await this.client
      .from('leads')
      .update(rest)
      .eq('id', id)
      .is('deleted_at', null)
      .select('*')
      .single();
    if (error || !data) throw new NotFoundError('Lead not found.');
    if (note) {
      await this.client.from('lead_activity').insert({
        lead_id: id,
        actor_id: actor.id,
        actor_type: 'staff',
        activity_type: 'note_added',
        summary: note,
        metadata: {},
      });
    }
    return data as Lead;
  }

  async softDeleteLead(id: string, actor: StaffProfile): Promise<void> {
    const { error } = await this.client
      .from('leads')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw new Error(error.message);
    await this.appendAuditLog({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action: 'lead_soft_deleted',
      entity_type: 'leads',
      entity_id: id,
      before_state: null,
      after_state: null,
      ip_address: null,
    });
  }

  async listConversations(): Promise<Conversation[]> {
    const { data, error } = await this.client
      .from('conversations')
      .select('*')
      .is('deleted_at', null)
      .order('last_message_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Conversation[];
  }

  async getConversationDetail(id: string) {
    const { data: conversation, error } = await this.client
      .from('conversations')
      .select('*')
      .eq('id', id)
      .is('deleted_at', null)
      .single();
    if (error || !conversation) throw new NotFoundError('Conversation not found.');
    const { data: messages } = await this.client
      .from('messages')
      .select('*')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true });
    return {
      conversation: conversation as Conversation,
      messages: (messages ?? []) as Message[],
    };
  }

  async findOrCreateConversation(params: {
    conversation_id?: string;
    session_id?: string;
    channel: 'website' | 'whatsapp';
    parent_display_name?: string;
    parent_phone?: string | null;
    lead_id?: string | null;
    language: LanguageCode;
  }): Promise<Conversation> {
    if (params.conversation_id) {
      const { data } = await this.client
        .from('conversations')
        .select('*')
        .eq('id', params.conversation_id)
        .maybeSingle();
      if (data) return data as Conversation;
    }
    const { data, error } = await this.client
      .from('conversations')
      .insert({
        channel: params.channel,
        external_session_id: params.session_id ?? null,
        parent_display_name: params.parent_display_name ?? 'Website Visitor',
        parent_phone: params.parent_phone ?? null,
        lead_id: params.lead_id ?? null,
        language: params.language,
        is_demo: false,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to create conversation.');
    return data as Conversation;
  }

  async appendMessage(params: {
    conversation_id: string;
    sender_type: 'parent' | 'ai' | 'staff' | 'system';
    sender_id?: string | null;
    content: string;
    language: LanguageCode;
    knowledge_record_ids?: string[];
    ai_metadata?: Record<string, unknown> | null;
  }): Promise<Message> {
    const { data, error } = await this.client
      .from('messages')
      .insert({
        conversation_id: params.conversation_id,
        sender_type: params.sender_type,
        sender_id: params.sender_id ?? null,
        content: params.content,
        language: params.language,
        knowledge_record_ids: params.knowledge_record_ids ?? [],
        ai_metadata: params.ai_metadata ?? null,
        is_demo: false,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to append message.');
    await this.client
      .from('conversations')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', params.conversation_id);
    return data as Message;
  }

  async updateConversation(
    id: string,
    patch: Partial<Conversation>,
  ): Promise<Conversation> {
    const { data, error } = await this.client
      .from('conversations')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new NotFoundError('Conversation not found.');
    return data as Conversation;
  }

  async listFollowups(filters?: { status?: string; lead_id?: string }): Promise<FollowupTask[]> {
    let q = this.client.from('followup_tasks').select('*').is('deleted_at', null);
    if (filters?.status) q = q.eq('status', filters.status);
    if (filters?.lead_id) q = q.eq('lead_id', filters.lead_id);
    const { data, error } = await q.order('due_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as FollowupTask[];
  }

  async createFollowup(input: {
    lead_id: string;
    assigned_counsellor_id?: string | null;
    channel: FollowupTask['channel'];
    title: string;
    notes?: string | null;
    due_at: string;
    sequence_step?: number | null;
  }): Promise<FollowupTask> {
    const { data, error } = await this.client
      .from('followup_tasks')
      .insert(input)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to create follow-up.');
    return data as FollowupTask;
  }

  async updateFollowup(id: string, patch: Partial<FollowupTask>): Promise<FollowupTask> {
    const { data, error } = await this.client
      .from('followup_tasks')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new NotFoundError('Follow-up not found.');
    return data as FollowupTask;
  }

  async pauseActiveFollowupsForLead(leadId: string, reason: string): Promise<number> {
    const { data } = await this.client
      .from('followup_tasks')
      .update({ status: 'paused', cancelled_reason: reason })
      .eq('lead_id', leadId)
      .eq('status', 'scheduled')
      .select('id');
    return data?.length ?? 0;
  }

  async listVisits(filters?: { status?: string; date?: string }): Promise<CampusVisit[]> {
    let q = this.client.from('campus_visits').select('*').is('deleted_at', null);
    if (filters?.status) q = q.eq('status', filters.status);
    if (filters?.date) q = q.eq('visit_date', filters.date);
    const { data, error } = await q.order('visit_date', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as CampusVisit[];
  }

  async getAvailableSlots(date: string) {
    const settings = await this.getSchoolSettings();
    const { data } = await this.client
      .from('campus_visits')
      .select('time_slot')
      .eq('visit_date', date)
      .in('status', ['pending', 'confirmed', 'rescheduled'])
      .is('deleted_at', null);
    const booked = new Set((data ?? []).map((r: { time_slot: string }) => r.time_slot));
    return settings.visit_slots_config.map((slot) => ({
      time_slot: slot,
      available: !booked.has(slot),
    }));
  }

  async bookVisit(input: {
    parent_name: string;
    phone: string;
    interested_grade: string;
    visit_date: string;
    time_slot: string;
    notes?: string | null;
    external_calendar_event_id?: string | null;
    lead_id?: string | null;
  }): Promise<CampusVisit> {
    const phoneCheck = normalizeAndValidatePhone(input.phone);
    if (!phoneCheck.valid) throw new ConflictError(phoneCheck.error ?? 'Invalid phone.');
    const { data, error } = await this.client
      .from('campus_visits')
      .insert({
        lead_id: input.lead_id ?? null,
        parent_name: input.parent_name,
        parent_phone: input.phone,
        normalized_phone: phoneCheck.normalized,
        interested_grade: input.interested_grade,
        visit_date: input.visit_date,
        time_slot: input.time_slot,
        status: 'confirmed',
        external_calendar_event_id: input.external_calendar_event_id ?? null,
        notes: input.notes ?? null,
        is_demo: false,
      })
      .select('*')
      .single();
    if (error || !data) {
      throw new ConflictError(error?.message ?? 'Visit slot conflict or booking failure.');
    }
    return data as CampusVisit;
  }

  async updateVisit(id: string, patch: Partial<CampusVisit>): Promise<CampusVisit> {
    const { data, error } = await this.client
      .from('campus_visits')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new NotFoundError('Campus visit not found.');
    return data as CampusVisit;
  }

  async listProfiles(): Promise<StaffProfile[]> {
    const { data, error } = await this.client.from('profiles').select('*').eq('is_active', true);
    if (error) throw new Error(error.message);
    return (data ?? []) as StaffProfile[];
  }

  async findProfileByEmail(email: string): Promise<StaffProfile | null> {
    const { data } = await this.client
      .from('profiles')
      .select('*')
      .eq('email', email)
      .eq('is_active', true)
      .maybeSingle();
    return (data as StaffProfile | null) ?? null;
  }

  async listNotifications(): Promise<NotificationLog[]> {
    const { data } = await this.client
      .from('notification_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    return (data ?? []) as NotificationLog[];
  }

  async logNotification(
    entry: Omit<NotificationLog, 'id' | 'tenant_id' | 'created_at'>,
  ): Promise<NotificationLog> {
    const { data, error } = await this.client
      .from('notification_logs')
      .insert(entry)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to log notification.');
    return data as NotificationLog;
  }

  async listConsents(normalizedPhone?: string): Promise<ConsentRecord[]> {
    let q = this.client.from('consent_records').select('*');
    if (normalizedPhone) q = q.eq('normalized_phone', normalizedPhone);
    const { data } = await q;
    return (data ?? []) as ConsentRecord[];
  }

  async isSuppressed(normalizedPhone: string): Promise<boolean> {
    const lead = await this.getLeadByNormalizedPhone(normalizedPhone);
    return Boolean(lead?.opted_out);
  }

  async listAuditLogs(): Promise<AuditLog[]> {
    const { data } = await this.client
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    return (data ?? []) as AuditLog[];
  }

  async appendAuditLog(
    entry: Omit<AuditLog, 'id' | 'tenant_id' | 'created_at'>,
  ): Promise<AuditLog> {
    const { data, error } = await this.client
      .from('audit_logs')
      .insert(entry)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to append audit log.');
    return data as AuditLog;
  }

  async getDashboardAnalytics(): Promise<DashboardAnalytics> {
    const [leads, followups, visits, activities] = await Promise.all([
      this.listLeads(),
      this.listFollowups({ status: 'scheduled' }),
      this.listVisits(),
      this.client
        .from('lead_activity')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(8),
    ]);
    const total = leads.length;
    const admitted = leads.filter((l) => l.status === 'admitted').length;
    const todayStr = new Date().toISOString().slice(0, 10);
    return {
      summary: {
        total_enquiries: total,
        todays_enquiries: leads.filter((l) => l.created_at.slice(0, 10) === todayStr).length,
        new_leads: leads.filter((l) => l.status === 'new_lead').length,
        interested_parents: leads.filter((l) => l.status === 'interested').length,
        high_priority_leads: leads.filter((l) => l.priority === 'high' || l.priority === 'urgent')
          .length,
        followups_due: followups.length,
        campus_visits: visits.filter((v) => v.status !== 'cancelled').length,
        applications_started: leads.filter((l) => l.status === 'application_started').length,
        confirmed_admissions: admitted,
        admission_rate_percent: total > 0 ? Math.round((admitted / total) * 1000) / 10 : 0,
        denominator_note:
          'Calculated strictly as confirmed admissions divided by total active enquiries.',
      },
      enquiry_trend: [],
      lead_sources: [],
      grade_distribution: [],
      pipeline_stages: PIPELINE_LABELS.map((s) => ({
        status: s.status,
        label: s.label,
        count: leads.filter((l) => l.status === s.status).length,
      })),
      language_breakdown: [],
      upcoming_visits: visits.slice(0, 5),
      recent_activities: (activities.data ?? []) as LeadActivity[],
      due_followups: followups.slice(0, 6),
    };
  }

  async resetDemoData(): Promise<void> {
    throw new ConfigurationError('Demo reset is disabled in live Supabase production mode.');
  }
}

export function createDataStore(config: AppConfig): DataStore {
  if (config.demoMode) {
    return new DemoDataStore(config.demoAdminEmail);
  }
  return new SupabaseDataStore(config);
}
