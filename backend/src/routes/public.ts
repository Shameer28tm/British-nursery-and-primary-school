import { Router } from 'express';
import { AppConfig } from '../config/env.js';
import { GoogleCalendarIntegration } from '../integrations/googleCalendar.js';
import { N8nIntegration } from '../integrations/n8n.js';
import { AiReceptionistService, detectLanguage } from '../integrations/openai.js';
import { createPublicRateLimiter, sanitizeString } from '../middleware/security.js';
import { DataStore } from '../services/store.js';
import {
  CampusVisitBookSchema,
  HandoverRequestSchema,
  PublicChatRequestSchema,
  PublicEnquirySchema,
} from '../validators/schemas.js';

export function createPublicRouter(
  config: AppConfig,
  store: DataStore,
  ai: AiReceptionistService,
  n8n: N8nIntegration,
  calendar: GoogleCalendarIntegration,
): Router {
  const router = Router();
  const limiter = createPublicRateLimiter();

  router.get('/school-profile', async (_req, res, next) => {
    try {
      const settings = await store.getSchoolSettings();
      const verifiedKnowledge = await store.listKnowledge(false);
      res.json({
        demo_mode: config.demoMode,
        school: {
          school_name: settings.school_name,
          directory_school_code: settings.directory_school_code,
          school_category: settings.school_category,
          address: settings.address,
          timezone: settings.timezone,
          official_phone: settings.official_phone_verified ? settings.official_phone : null,
          official_phone_verified: settings.official_phone_verified,
          official_email: settings.official_email_verified ? settings.official_email : null,
          official_email_verified: settings.official_email_verified,
          principal_name: settings.principal_verified ? settings.principal_name : null,
          principal_verified: settings.principal_verified,
          academic_year: settings.academic_year_verified ? settings.academic_year : null,
          academic_year_verified: settings.academic_year_verified,
          admissions_open: settings.admissions_open_verified ? settings.admissions_open : null,
          admissions_open_verified: settings.admissions_open_verified,
          school_timings: settings.school_timings_verified ? settings.school_timings : null,
          school_timings_verified: settings.school_timings_verified,
          vision: settings.vision_verified ? settings.vision : null,
          vision_verified: settings.vision_verified,
          mission: settings.mission_verified ? settings.mission : null,
          mission_verified: settings.mission_verified,
          teaching_approach: settings.teaching_approach_verified ? settings.teaching_approach : null,
          teaching_approach_verified: settings.teaching_approach_verified,
          history: settings.history_verified ? settings.history : null,
          history_verified: settings.history_verified,
          management_info: settings.management_info_verified ? settings.management_info : null,
          management_info_verified: settings.management_info_verified,
          classes_config: settings.classes_config,
          directory_facts: settings.directory_facts,
        },
        verified_knowledge_count: verifiedKnowledge.length,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/enquiries', limiter, async (req, res, next) => {
    try {
      const parsed = PublicEnquirySchema.parse(req.body);
      const result = await store.upsertLead({
        parent_name: sanitizeString(parsed.parent_name),
        phone: parsed.phone,
        email: parsed.email || null,
        child_name: parsed.child_name ? sanitizeString(parsed.child_name) : null,
        child_age: parsed.child_age ?? null,
        interested_grade: parsed.interested_grade,
        academic_year: parsed.academic_year || null,
        preferred_language: parsed.preferred_language,
        enquiry_source: parsed.enquiry_source,
        preferred_visit_date: parsed.preferred_visit_date || null,
        parent_question: parsed.parent_question ? sanitizeString(parsed.parent_question) : null,
        consent_whatsapp: parsed.consent_whatsapp,
        consent_call: parsed.consent_call,
      });

      const idempotencyKey = `enquiry-${result.lead.id}-${Date.now()}`;
      const n8nResult = await n8n.dispatchEvent(
        'website-enquiry-capture',
        {
          lead_id: result.lead.id,
          is_duplicate: result.isDuplicate,
          grade: result.lead.interested_grade,
          source: result.lead.enquiry_source,
        },
        idempotencyKey,
      );

      await store.logNotification({
        lead_id: result.lead.id,
        channel: 'n8n_webhook',
        event_type: 'website_enquiry_capture',
        recipient: null,
        status: n8nResult.status,
        idempotency_key: idempotencyKey,
        payload: { is_duplicate: result.isDuplicate, demo_mode: config.demoMode },
        error_message: n8nResult.error ?? null,
      });

      res.status(result.isDuplicate ? 200 : 201).json({
        demo_mode: config.demoMode,
        lead_id: result.lead.id,
        is_duplicate: result.isDuplicate,
        message: result.isDuplicate
          ? 'Thank you — we matched your mobile number with your existing enquiry and updated your request for the school office.'
          : 'Thank you! Your admission enquiry has been registered for British Nursery & Primary School administration.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/chat', limiter, async (req, res, next) => {
    try {
      const parsed = PublicChatRequestSchema.parse(req.body);
      const lang = detectLanguage(parsed.message, parsed.language_hint);

      const conversation = await store.findOrCreateConversation({
        conversation_id: parsed.conversation_id,
        session_id: parsed.session_id,
        channel: 'website',
        parent_display_name: parsed.parent_context?.parent_name
          ? sanitizeString(parsed.parent_context.parent_name)
          : 'Website Parent Visitor',
        parent_phone: parsed.parent_context?.phone ?? null,
        language: lang,
      });

      await store.appendMessage({
        conversation_id: conversation.id,
        sender_type: 'parent',
        content: sanitizeString(parsed.message),
        language: lang,
      });

      const detail = await store.getConversationDetail(conversation.id);
      const aiResult = await ai.generateReply({
        conversationId: conversation.id,
        history: detail.messages.map((m) => ({
          role: m.sender_type === 'parent' ? 'parent' : m.sender_type === 'staff' ? 'staff' : 'ai',
          content: m.content,
        })),
        userMessage: sanitizeString(parsed.message),
        languageHint: parsed.language_hint,
        parentContext: parsed.parent_context,
      });

      const aiMsg = await store.appendMessage({
        conversation_id: conversation.id,
        sender_type: 'ai',
        content: aiResult.response.reply,
        language: aiResult.response.detected_language,
        knowledge_record_ids: aiResult.response.knowledge_record_ids,
        ai_metadata: {
          mode: aiResult.mode,
          intent: aiResult.response.intent,
          answered_from_verified_knowledge: aiResult.response.answered_from_verified_knowledge,
          tokens_used: aiResult.tokensUsed,
        },
      });

      res.json({
        demo_mode: config.demoMode,
        conversation_id: conversation.id,
        message: aiMsg,
        ai_response: aiResult.response,
        ai_mode: aiResult.mode,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/visits/availability', async (req, res, next) => {
    try {
      const date =
        typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
          ? req.query.date
          : new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
      const slots = await store.getAvailableSlots(date);
      res.json({
        demo_mode: config.demoMode,
        date,
        timezone: config.timezone,
        slot_label: config.demoMode ? 'DEMO SAMPLE SLOTS' : 'CONFIGURED SCHOOL SLOTS',
        slots,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/visits/book', limiter, async (req, res, next) => {
    try {
      const parsed = CampusVisitBookSchema.parse(req.body);
      const calendarResult = await calendar.createVisitEvent({
        visitDate: parsed.visit_date,
        timeSlot: parsed.time_slot,
        parentName: sanitizeString(parsed.parent_name),
        grade: parsed.interested_grade,
      });

      if (!calendarResult.success) {
        res.status(503).json({
          error:
            calendarResult.error ??
            'Calendar booking operation failed; visit was not confirmed.',
        });
        return;
      }

      const visit = await store.bookVisit({
        parent_name: sanitizeString(parsed.parent_name),
        phone: parsed.phone,
        interested_grade: parsed.interested_grade,
        visit_date: parsed.visit_date,
        time_slot: parsed.time_slot,
        notes: parsed.notes ? sanitizeString(parsed.notes) : null,
        external_calendar_event_id: calendarResult.externalEventId,
      });

      await store.logNotification({
        lead_id: visit.lead_id,
        channel: 'google_calendar',
        event_type: 'campus_visit_booked',
        recipient: visit.normalized_phone,
        status: config.demoMode ? 'simulated_demo' : 'sent',
        idempotency_key: `visit-${visit.id}`,
        payload: {
          visit_date: visit.visit_date,
          time_slot: visit.time_slot,
          timezone: visit.timezone,
        },
        error_message: null,
      });

      res.status(201).json({
        demo_mode: config.demoMode,
        visit,
        message: config.demoMode
          ? 'DEMO MODE: Sample campus visit slot reserved in demo storage (pending real school confirmation).'
          : 'Campus visit slot booked successfully.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/handover', limiter, async (req, res, next) => {
    try {
      const parsed = HandoverRequestSchema.parse(req.body);
      const upserted = await store.upsertLead({
        parent_name: sanitizeString(parsed.parent_name),
        phone: parsed.phone,
        interested_grade: 'Undecided',
        preferred_language: parsed.preferred_language,
        enquiry_source: 'ai_chat',
        parent_question: parsed.reason ? sanitizeString(parsed.reason) : 'Requested human staff handover.',
        priority: 'high',
      });

      const conversation = await store.findOrCreateConversation({
        conversation_id: parsed.conversation_id,
        channel: 'website',
        parent_display_name: sanitizeString(parsed.parent_name),
        parent_phone: upserted.lead.normalized_phone,
        lead_id: upserted.lead.id,
        language: parsed.preferred_language,
      });

      await store.updateConversation(conversation.id, {
        ownership: 'human',
        status: 'handover_requested',
        lead_id: upserted.lead.id,
        parent_display_name: sanitizeString(parsed.parent_name),
        parent_phone: upserted.lead.normalized_phone,
      });

      await store.appendMessage({
        conversation_id: conversation.id,
        sender_type: 'system',
        content: `Human staff handover requested by ${sanitizeString(parsed.parent_name)}. Automated follow-ups paused for staff handling.`,
        language: parsed.preferred_language,
      });

      await store.pauseActiveFollowupsForLead(
        upserted.lead.id,
        'Parent requested direct human handover.',
      );

      res.status(201).json({
        demo_mode: config.demoMode,
        ok: true,
        conversation_id: conversation.id,
        lead_id: upserted.lead.id,
        message: 'Your request has been escalated to school administration staff.',
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
