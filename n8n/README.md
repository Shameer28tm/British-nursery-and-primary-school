# n8n Automation Workflows — British School AI

Importable n8n workflow JSON templates for British Nursery & Primary School (Kottar, Nagercoil).

## Workflows Included

1. `01-website-enquiry-capture.json` — Validates inbound website enquiry webhook, checks idempotency key, logs execution, and forwards to backend CRM.
2. `02-ai-chat-processing.json` — Routes chat turn through backend AI endpoint with Zod safety checks and execution logging.
3. `03-lead-creation-and-update.json` — Normalizes Indian/international phone numbers and deduplicates lead records.
4. `04-whatsapp-incoming-message.json` — Receives Meta WhatsApp Cloud API inbound messages (disabled until business verification).
5. `05-whatsapp-outbound-reply.json` — Verifies opt-in consent, suppression status, and 24-hour Meta window/template before sending; never blindly retries sends.
6. `06-scheduled-followup.json` — Cron schedule checking due follow-ups and pausing when parent opts out, books visit, or hands over to staff.
7. `07-campus-visit-booking.json` — Validates visit date/slot in `Asia/Kolkata`, prevents duplicate slot booking (no blind retry on booking), creates Google Calendar event.
8. `08-hot-lead-notification.json` — Alerts admissions counsellor on urgent/high-priority leads with idempotent deduplication.
9. `09-human-handover.json` — Escalates conversation ownership to human staff and pauses automated follow-up sequences.
10. `10-appointment-reminder.json` — Sends upcoming visit reminder in `Asia/Kolkata` only when opt-in consent is verified.

## Security & Configuration Checklist

1. Set environment variables in n8n (never hardcode secrets in workflow nodes):
   - `BSAI_API_BASE_URL` (e.g., `https://api.your-domain.com/api`)
   - `BSAI_ADMIN_BEARER_TOKEN` or `N8N_WEBHOOK_SECRET`
   - `ADMIN_ALERT_EMAIL`
2. Import each JSON via **n8n → Workflows → Import from File**.
3. Configure Header Auth credentials in n8n using `x-n8n-signature` / `N8N_WEBHOOK_SECRET`.
4. Leave Workflows 4 and 5 **inactive** until Meta WhatsApp Business configuration is verified.
