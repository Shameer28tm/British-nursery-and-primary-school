# British School AI — AI Admissions Receptionist & Management Dashboard

An independent full-stack admissions demonstration built for **British Nursery & Primary School** (Kottar, Nagercoil, Tamil Nadu, India - 629002; Directory Code: 1018).

> **Disclaimer:** Independent AI admissions demonstration — pending school authorization. Directory-reported address and class list are not independently verified by school management; unverified school details display `"Information to be confirmed by school administration."`

## Key Capabilities

- **Interface A — Public School Website (`/`, `/about`, `/classes`, `/admissions`, `/facilities`, `/contact`, `/assistant`, `/visit`, `/privacy`)**:
  - Clear separation between `Directory-reported`, `Demo-only`, `Awaiting school verification`, and `Officially verified` fields.
  - Multilingual Floating & Full-Page AI Admissions Receptionist (English, தமிழ் / Tamil, Tanglish).
  - Admission enquiry capture with Indian & international phone normalization/validation.
  - Campus visit slot booking in `Asia/Kolkata` (IST) with conflict prevention.
- **Interface B — Administration CRM & Dashboard (`/admin/*`)**:
  - Protected login (`DEMO_MODE` HMAC token or Supabase Auth JWT in live mode) + RBAC.
  - Dashboard KPIs, Recharts analytics, 7-stage pipeline board, Lead CRM (search, filter, sort, pagination, CSV export, deduplication, audit timeline), Conversation inbox (Website & DEMO WhatsApp), Follow-up automation, Campus Visits, Knowledge Base verification workflow, School Profile editor, Integration status/testing, and Demo Reset.
- **Backend & Security**:
  - Node.js + TypeScript + Express + Zod strict validation + Helmet + CORS + rate limiting + audit logging.
  - Dual persistence: isolated `DemoDataStore` when `DEMO_MODE=true`, or Supabase PostgreSQL (`database/migrations/*.sql`) with RLS when configured.

## Quick Start (Local Demo Mode)

```bash
npm install
npm run dev
```

- Public Website: `http://localhost:5173`
- Admin Login: `http://localhost:5173/admin/login`
  - Demo Email: `admin@britishschool-demo.local`
  - Demo Password: `DemoAdmin!2026`
- Backend API: `http://localhost:4000/api/health`

## Verification Commands

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
```

See [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full details.
