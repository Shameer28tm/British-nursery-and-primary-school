# Deployment Guide

## 1. Frontend (Vercel)

- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables:
  - `VITE_API_URL=https://your-backend-api.example.com/api`
  - `VITE_DEMO_MODE=false` (or `true` for public showcase)
  - `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` (only if `VITE_DEMO_MODE=false`)

## 2. Backend (Node.js Hosting: Render / Railway / Cloud Run)

- Root directory: `backend`
- Build command: `npm run build`
- Start command: `npm run start`
- Environment variables: configure from `.env.example` (keep `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `N8N_WEBHOOK_SECRET`, `WHATSAPP_ACCESS_TOKEN` strictly on the backend).

## 3. Database (Supabase)

- Apply `database/migrations/001_initial_schema.sql` and `database/migrations/002_rls_policies.sql`.
- Create authorized admin user(s) in Supabase Auth and link corresponding rows in `public.profiles`.

## 4. n8n (Separate Self-Hosted / Cloud Instance)

- Import JSON workflows from `n8n/workflows/` and configure Header Auth secrets.
