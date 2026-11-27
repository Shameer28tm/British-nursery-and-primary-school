# Testing & Quality Assurance Guide

## Test Suites

- **TypeScript Typecheck**: `npm run typecheck`
- **ESLint**: `npm run lint`
- **Backend Unit & API Integration Tests (Vitest + Supertest)**: `npm run test:backend`
  - Phone validation & normalization
  - Language detection & strict Zod AI output rejection
  - Knowledge verification filtering
  - Follow-up auto-pause on opt-out / `not_interested`
  - Unauthenticated admin API denial (`401`)
  - Unknown AI fee safeguard
  - Duplicate lead handling & campus visit slot conflict (`409`)
  - Missing Supabase credentials error (`ConfigurationError`)
- **Frontend Component Tests (Vitest + React Testing Library)**: `npm run test:frontend`
- **End-to-End Browser Tests (Playwright)**: `npm run test:e2e`
- **Production Build**: `npm run build`
