import { Router } from 'express';
import { AppConfig } from '../config/env.js';
import { GoogleCalendarIntegration } from '../integrations/googleCalendar.js';
import { N8nIntegration } from '../integrations/n8n.js';
import { AiReceptionistService } from '../integrations/openai.js';
import { WhatsAppIntegration } from '../integrations/whatsapp.js';
import {
  AuthenticatedRequest,
  createAuthMiddleware,
  requireRole,
} from '../middleware/auth.js';
import { sanitizeString } from '../middleware/security.js';
import { DataStore } from '../services/store.js';
import {
  IntegrationStatusRecord,
  LeadPriority,
  LeadStatus,
} from '../types/domain.js';
import {
  AdminLeadCreateSchema,
  AdminLeadUpdateSchema,
  CampusVisitUpdateSchema,
  ConversationMessageSchema,
  FollowupCreateSchema,
  FollowupUpdateSchema,
  KnowledgeUpsertSchema,
  SchoolProfileUpdateSchema,
} from '../validators/schemas.js';

function paramStr(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function createAdminRouter(
  config: AppConfig,
  store: DataStore,
  ai: AiReceptionistService,
  n8n: N8nIntegration,
  whatsapp: WhatsAppIntegration,
  calendar: GoogleCalendarIntegration,
): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(config, store);

  // Every route under /api/admin requires verified staff authentication
  router.use(requireAuth);

  router.get('/dashboard', async (_req, res, next) => {
    try {
      const analytics = await store.getDashboardAnalytics();
      res.json({
        demo_mode: config.demoMode,
        analytics,
        ai_metrics: ai.getMetrics(),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/staff', async (_req, res, next) => {
    try {
      const staff = await store.listProfiles();
      res.json({ staff });
    } catch (err) {
      next(err);
    }
  });

  // --- Leads CRM ---
  router.get('/leads', async (req, res, next) => {
    try {
      const leads = await store.listLeads({
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        status: typeof req.query.status === 'string' ? (req.query.status as LeadStatus) : undefined,
        priority:
          typeof req.query.priority === 'string'
            ? (req.query.priority as LeadPriority)
            : undefined,
        grade: typeof req.query.grade === 'string' ? req.query.grade : undefined,
        source: typeof req.query.source === 'string' ? req.query.source : undefined,
      });
      res.json({ leads, demo_mode: config.demoMode });
    } catch (err) {
      next(err);
    }
  });

  router.get('/leads/export/csv', async (_req, res, next) => {
    try {
      const leads = await store.listLeads();
      const headers = [
        'ID',
        'Parent Name',
        'Phone',
        'Child Age',
        'Interested Grade',
        'Source',
        'Priority',
        'Status',
        'Created At',
        'Next Followup',
      ];
      const rows = leads.map((l) =>
        [
          l.id,
          l.parent_name,
          l.normalized_phone,
          l.child_age ?? '',
          l.interested_grade,
          l.enquiry_source,
          l.priority,
          l.status,
          l.created_at,
          l.next_followup_at ?? '',
        ]
          .map(escapeCsvCell)
          .join(','),
      );
      const csv = [headers.join(','), ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="british-school-leads.csv"');
      res.send(csv);
    } catch (err) {
      next(err);
    }
  });

  router.post('/leads', async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = AdminLeadCreateSchema.parse(req.body);
      const result = await store.upsertLead(
        {
          ...parsed,
          parent_name: sanitizeString(parsed.parent_name),
          email: parsed.email || null,
          child_name: parsed.child_name ? sanitizeString(parsed.child_name) : null,
          academic_year: parsed.academic_year || null,
          preferred_visit_date: parsed.preferred_visit_date || null,
          parent_question: parsed.parent_question ? sanitizeString(parsed.parent_question) : null,
        },
        req.staffUser,
      );
      res.status(result.isDuplicate ? 200 : 201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/leads/:id', async (req, res, next) => {
    try {
      const detail = await store.getLeadById(paramStr(req.params.id));
      res.json({ ...detail, demo_mode: config.demoMode });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/leads/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = AdminLeadUpdateSchema.parse(req.body);
      const updated = await store.updateLead(
        paramStr(req.params.id),
        {
          ...parsed,
          parent_name: parsed.parent_name ? sanitizeString(parsed.parent_name) : undefined,
          note: parsed.note ? sanitizeString(parsed.note) : undefined,
        },
        req.staffUser!,
      );
      res.json({ lead: updated });
    } catch (err) {
      next(err);
    }
  });

  router.delete(
    '/leads/:id',
    requireRole(['super_admin', 'admin']),
    async (req: AuthenticatedRequest, res, next) => {
      try {
        await store.softDeleteLead(paramStr(req.params.id), req.staffUser!);
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    },
  );

  // --- Conversations Inbox ---
  router.get('/conversations', async (req, res, next) => {
    try {
      const conversations = await store.listConversations({
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        channel: typeof req.query.channel === 'string' ? req.query.channel : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
      });
      res.json({ conversations, demo_mode: config.demoMode });
    } catch (err) {
      next(err);
    }
  });

  router.get('/conversations/:id', async (req, res, next) => {
    try {
      const convId = paramStr(req.params.id);
      const detail = await store.getConversationDetail(convId);
      if (detail.conversation.unread_count > 0) {
        await store.updateConversation(convId, { unread_count: 0 });
      }
      res.json({ ...detail, demo_mode: config.demoMode });
    } catch (err) {
      next(err);
    }
  });

  router.post('/conversations/:id/messages', async (req: AuthenticatedRequest, res, next) => {
    try {
      const convId = paramStr(req.params.id);
      const parsed = ConversationMessageSchema.parse(req.body);
      const detail = await store.getConversationDetail(convId);

      if (parsed.is_internal_note) {
        const updated = await store.updateConversation(
          convId,
          { internal_notes: sanitizeString(parsed.content) },
          req.staffUser,
        );
        res.json({ conversation: updated, internal_note: true });
        return;
      }

      // If channel is WhatsApp, respect strict Meta opt-in & config verification
      let deliveryStatus: 'simulated_demo' | 'sent' | 'suppressed' | 'disabled' | 'failed' =
        'sent';
      if (detail.conversation.channel === 'whatsapp') {
        const phone = detail.conversation.parent_phone ?? '';
        const suppressed = phone ? await store.isSuppressed(phone) : true;
        const waRes = await whatsapp.sendMessage({
          toPhone: phone,
          body: sanitizeString(parsed.content),
          optedIn: !suppressed,
          suppressed,
          within24hWindow: true,
        });
        deliveryStatus = waRes.status;
        await store.logNotification({
          lead_id: detail.conversation.lead_id,
          channel: 'whatsapp',
          event_type: 'outbound_staff_reply',
          recipient: phone || null,
          status: waRes.status,
          idempotency_key: `wa-reply-${Date.now()}`,
          payload: { demo_mode: config.demoMode, reason: waRes.reason },
          error_message: waRes.status === 'failed' ? (waRes.reason ?? null) : null,
        });
      }

      const msg = await store.appendMessage({
        conversation_id: convId,
        sender_type: 'staff',
        sender_id: req.staffUser!.id,
        content: sanitizeString(parsed.content),
        language: detail.conversation.language,
        ai_metadata: { delivery_status: deliveryStatus },
      });

      res.status(201).json({ message: msg, delivery_status: deliveryStatus });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/conversations/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      const updated = await store.updateConversation(
        paramStr(req.params.id),
        req.body,
        req.staffUser,
      );
      res.json({ conversation: updated });
    } catch (err) {
      next(err);
    }
  });

  // --- Follow-ups ---
  router.get('/followups', async (req, res, next) => {
    try {
      const followups = await store.listFollowups({
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        lead_id: typeof req.query.lead_id === 'string' ? req.query.lead_id : undefined,
      });
      res.json({ followups, demo_mode: config.demoMode });
    } catch (err) {
      next(err);
    }
  });

  router.post('/followups', async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = FollowupCreateSchema.parse(req.body);
      const task = await store.createFollowup(
        {
          lead_id: parsed.lead_id,
          assigned_counsellor_id: parsed.assigned_counsellor_id ?? req.staffUser!.id,
          channel: parsed.channel,
          title: sanitizeString(parsed.title),
          notes: parsed.notes ? sanitizeString(parsed.notes) : null,
          due_at: parsed.due_at,
        },
        req.staffUser,
      );
      res.status(201).json({ followup: task });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/followups/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = FollowupUpdateSchema.parse(req.body);
      const updated = await store.updateFollowup(paramStr(req.params.id), parsed, req.staffUser!);
      res.json({ followup: updated });
    } catch (err) {
      next(err);
    }
  });

  // --- Campus Visits ---
  router.get('/visits', async (req, res, next) => {
    try {
      const visits = await store.listVisits({
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        date: typeof req.query.date === 'string' ? req.query.date : undefined,
      });
      res.json({ visits, demo_mode: config.demoMode });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/visits/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = CampusVisitUpdateSchema.parse(req.body);
      const updated = await store.updateVisit(paramStr(req.params.id), parsed, req.staffUser!);
      res.json({ visit: updated });
    } catch (err) {
      next(err);
    }
  });

  // --- Knowledge Base ---
  router.get('/knowledge', async (_req, res, next) => {
    try {
      const records = await store.listKnowledge(true);
      res.json({ records, demo_mode: config.demoMode });
    } catch (err) {
      next(err);
    }
  });

  router.post('/knowledge', async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = KnowledgeUpsertSchema.parse(req.body);
      const record = await store.createKnowledge(
        {
          title: sanitizeString(parsed.title),
          category: parsed.category,
          content: sanitizeString(parsed.content),
          source_type: parsed.source_type,
          verification_status: parsed.verification_status ?? 'unverified',
          academic_year: parsed.academic_year ?? null,
        },
        req.staffUser!,
      );
      res.status(201).json({ record });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/knowledge/:id', async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = KnowledgeUpsertSchema.partial().parse(req.body);
      const record = await store.updateKnowledge(paramStr(req.params.id), parsed, req.staffUser!);
      res.json({ record });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/knowledge/:id/approve',
    requireRole(['super_admin', 'admin']),
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const record = await store.approveKnowledge(paramStr(req.params.id), req.staffUser!);
        res.json({ record });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/knowledge/:id/archive',
    requireRole(['super_admin', 'admin']),
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const record = await store.archiveKnowledge(paramStr(req.params.id), req.staffUser!);
        res.json({ record });
      } catch (err) {
        next(err);
      }
    },
  );

  // --- School Profile ---
  router.get('/school-profile', async (_req, res, next) => {
    try {
      const settings = await store.getSchoolSettings();
      res.json({ settings, demo_mode: config.demoMode });
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    '/school-profile',
    requireRole(['super_admin', 'admin']),
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const parsed = SchoolProfileUpdateSchema.parse(req.body);
        const updated = await store.updateSchoolSettings(
          {
            ...parsed,
            official_email:
              parsed.official_email === '' ? null : parsed.official_email,
          },
          req.staffUser!,
        );
        res.json({ settings: updated });
      } catch (err) {
        next(err);
      }
    },
  );

  // --- Integrations ---
  router.get('/integrations', async (_req, res, next) => {
    try {
      const dbHealth = await store.checkHealth();
      const aiStatus = ai.getStatus();
      const n8nStatus = n8n.getStatus();
      const waStatus = whatsapp.getStatus();
      const calStatus = calendar.getStatus();

      const integrations: IntegrationStatusRecord[] = [
        {
          provider: 'supabase',
          status: config.demoMode
            ? 'disabled'
            : dbHealth.ok
              ? 'configured'
              : 'connection_failed',
          enabled: !config.demoMode && dbHealth.ok,
          mode_note: dbHealth.detail,
          last_checked_at: new Date().toISOString(),
          last_error: dbHealth.ok ? null : dbHealth.detail,
        },
        {
          provider: 'openai',
          status: aiStatus.configured ? 'configured' : 'not_configured',
          enabled: aiStatus.enabled,
          mode_note: aiStatus.reason,
          last_checked_at: new Date().toISOString(),
          last_error: aiStatus.metrics.last_error,
        },
        {
          provider: 'n8n',
          status: n8nStatus.configured
            ? n8nStatus.enabled
              ? 'configured'
              : 'disabled'
            : 'not_configured',
          enabled: n8nStatus.enabled,
          mode_note: n8nStatus.reason,
          last_checked_at: new Date().toISOString(),
          last_error: null,
        },
        {
          provider: 'whatsapp',
          status: waStatus.enabled ? 'configured' : 'disabled',
          enabled: waStatus.enabled,
          mode_note: waStatus.reason,
          last_checked_at: new Date().toISOString(),
          last_error: null,
        },
        {
          provider: 'google_calendar',
          status: calStatus.configured
            ? calStatus.enabled
              ? 'configured'
              : 'disabled'
            : 'not_configured',
          enabled: calStatus.enabled,
          mode_note: calStatus.reason,
          last_checked_at: new Date().toISOString(),
          last_error: null,
        },
      ];

      res.json({ integrations, demo_mode: config.demoMode });
    } catch (err) {
      next(err);
    }
  });

  router.post('/integrations/:provider/test', async (req, res, next) => {
    try {
      const { provider } = req.params;
      if (provider === 'supabase') {
        const health = await store.checkHealth();
        res.json({
          provider,
          ok: health.ok,
          status: config.demoMode ? 'disabled' : health.ok ? 'configured' : 'connection_failed',
          message: health.detail,
        });
        return;
      }
      if (provider === 'openai') {
        const st = ai.getStatus();
        res.json({
          provider,
          ok: st.configured,
          status: st.configured ? 'configured' : 'not_configured',
          message: st.reason,
        });
        return;
      }
      if (provider === 'n8n') {
        const st = n8n.getStatus();
        res.json({
          provider,
          ok: st.enabled,
          status: st.enabled ? 'configured' : st.configured ? 'disabled' : 'not_configured',
          message: st.reason,
        });
        return;
      }
      if (provider === 'whatsapp') {
        const st = whatsapp.getStatus();
        res.json({
          provider,
          ok: st.enabled,
          status: st.enabled ? 'configured' : 'disabled',
          message: st.reason,
        });
        return;
      }
      if (provider === 'google_calendar') {
        const st = calendar.getStatus();
        res.json({
          provider,
          ok: st.enabled,
          status: st.enabled ? 'configured' : 'not_configured',
          message: st.reason,
        });
        return;
      }
      res.status(404).json({ error: 'Unknown integration provider.' });
    } catch (err) {
      next(err);
    }
  });

  // --- Settings, Logs & Demo Reset ---
  router.get('/settings', async (_req, res, next) => {
    try {
      const [settings, auditLogs, notifications, consents] = await Promise.all([
        store.getSchoolSettings(),
        store.listAuditLogs(),
        store.listNotifications(),
        store.listConsents(),
      ]);
      res.json({
        demo_mode: config.demoMode,
        settings,
        audit_logs: auditLogs.slice(0, 50),
        notifications: notifications.slice(0, 50),
        consents: consents.slice(0, 50),
        ai_metrics: ai.getMetrics(),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/demo/reset',
    requireRole(['super_admin', 'admin']),
    async (req: AuthenticatedRequest, res, next) => {
      try {
        await store.resetDemoData(req.staffUser!);
        res.json({ ok: true, message: 'Demo dataset reset to clean synthetic seed state.' });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
