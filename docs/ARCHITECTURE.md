# System Architecture

## Overview

British School AI is structured as a modular monorepo with strict frontend/backend separation:

- **Frontend (`frontend/`)**: React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form + Zod, Recharts, Lucide Icons.
- **Backend (`backend/`)**: Node.js, TypeScript, Express, Zod, Helmet, Rate Limiting, OpenAI SDK, Supabase JS client.
- **Database (`database/`)**: PostgreSQL / Supabase SQL migrations (`001_initial_schema.sql`, `002_rls_policies.sql`) and synthetic seed (`001_demo_seed.sql`).
- **Automation (`n8n/`)**: 10 importable n8n workflow templates triggered via authenticated webhooks.

## Dual-Mode Isolation (`DEMO_MODE`)

- When `DEMO_MODE=true`:
  - `DemoDataStore` runs in isolated memory initialized from `backend/src/services/demoSeedData.ts` (synthetic parent/child records only).
  - External messaging (WhatsApp), n8n webhooks, and Google Calendar calls are simulated and recorded in `notification_logs` with `status = 'simulated_demo'`.
  - If `OPENAI_API_KEY` is omitted, `AiReceptionistService` runs a deterministic multilingual Demo AI Engine through the same Zod output validator and tool pipeline.
- When `DEMO_MODE=false`:
  - `SupabaseDataStore` connects to Supabase PostgreSQL using `SUPABASE_SERVICE_ROLE_KEY` strictly on the server.
  - Missing credentials fail fast with explicit `ConfigurationError`.
