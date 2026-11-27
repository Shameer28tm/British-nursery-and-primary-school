# OpenAI Integration Setup

Server-side AI logic resides in `backend/src/integrations/openai.ts`.

## Configuration

Set in `.env` (server-side only; never expose to frontend):

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
OPENAI_TEMPERATURE=0.2
OPENAI_TIMEOUT_MS=20000
```

## Safeguards Implemented

- **Strict Zod Output Validation**: Every OpenAI JSON response is parsed through `AIResponseSchema`. Malformed output is rejected and falls back safely.
- **Verified Knowledge Filtering**: `KnowledgeService` only retrieves `verification_status = 'verified'` records.
- **No Unverified Hallucinations**: Unconfirmed fee, timing, document, or seat availability questions return `"I don't have confirmed information about that yet. I can register your enquiry for the school administration team."`
- **Tool Boundaries**: The AI cannot write directly to database tables; all actions go through validated backend tools (`searchSchoolInformation`, `getAdmissionInformation`, `getFeeInformation`, `createLead`, `updateLead`, `checkCampusVisitAvailability`, `bookCampusVisit`, `requestHumanHandover`).
- **Metrics & Timeouts**: Tracks `total_requests`, `total_tokens_used`, `failed_requests`, and enforces `OPENAI_TIMEOUT_MS`.
