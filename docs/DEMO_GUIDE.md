# Demo Guide

## Starting Local Demo Mode

```bash
npm install
npm run dev
```

Demo Mode (`DEMO_MODE=true`, `VITE_DEMO_MODE=true`) runs completely self-contained with synthetic seed data and zero external credentials.

## Demo Walkthrough

1. **Public Site (`http://localhost:5173`)**:
   - Inspect directory-reported identity and `"Awaiting school verification"` placeholders on `/about`, `/classes`, `/facilities`, and `/contact`.
2. **Multilingual AI Receptionist (`/assistant` or floating widget)**:
   - Click `"What are the school fees?"` → verifies safe `"I don't have confirmed information about that yet..."` response.
   - Switch or click Tamil / Tanglish quick prompts.
   - Click `"Speak with staff"` to test Human Handover escalation.
3. **Admission Enquiry (`/admissions`) & Campus Visit (`/visit`)**:
   - Submit a valid 10-digit Indian mobile number, then submit again with `+91` prefix to verify duplicate deduplication.
   - Book a sample campus visit slot, then try booking the exact same date & slot again to verify `409 Conflict` protection.
4. **Admin Dashboard (`/admin/login`)**:
   - Email: `admin@britishschool-demo.local`
   - Password: `DemoAdmin!2026`
   - Explore KPIs, Leads CRM, Lead Details, Pipeline, Conversations, Follow-ups, Campus Visits, Knowledge Base approval, School Profile editor, Integrations, and **Reset Demo Data** in Settings.
