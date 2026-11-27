# WhatsApp Cloud API Setup

Outbound WhatsApp messaging (`backend/src/integrations/whatsapp.ts`) is **disabled by default** until school Meta Business verification is completed.

## Rules Enforced in Code

1. `DEMO_MODE=true` always suppresses external WhatsApp API calls and logs `simulated_demo`.
2. `WHATSAPP_BUSINESS_CONFIG_VERIFIED=true` is mandatory before any live Meta Graph API request is permitted.
3. Every outbound send verifies:
   - Recipient has not opted out (`isSuppressed(normalized_phone) === false`)
   - Explicit opt-in consent exists (`optedIn === true`)
   - Either within the 24-hour customer service window or using an approved Meta template (`templateName`).

## Environment Variables

```env
WHATSAPP_BUSINESS_CONFIG_VERIFIED=false
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_VERIFY_TOKEN=
WHATSAPP_APP_SECRET=
```
