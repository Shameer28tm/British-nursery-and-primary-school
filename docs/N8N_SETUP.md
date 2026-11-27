# n8n Setup Guide

Importable workflow templates live in `n8n/workflows/` (`01` through `10`).

## Import Steps

1. Start or open your self-hosted / cloud n8n instance.
2. In n8n, create environment variables (do not hardcode tokens inside workflow JSON):
   - `BSAI_API_BASE_URL`
   - `BSAI_ADMIN_BEARER_TOKEN`
   - `N8N_WEBHOOK_SECRET`
   - `WHATSAPP_BUSINESS_CONFIG_VERIFIED=false`
3. Import each JSON file from `n8n/workflows/` via **Workflows → Import from File**.
4. Configure Header Auth credentials matching `x-n8n-signature` and `N8N_WEBHOOK_SECRET`.
5. Keep `04-whatsapp-incoming-message.json` and `05-whatsapp-outbound-reply.json` inactive until Meta WhatsApp Business approval is complete.
