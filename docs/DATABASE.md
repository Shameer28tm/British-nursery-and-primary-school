# Database Schema & Migrations

## Tables (`database/migrations/001_initial_schema.sql`)

1. `profiles` — Staff & admin accounts (`super_admin`, `admin`, `counsellor`, `staff`) scoped by `tenant_id`.
2. `school_settings` — Admin-editable school identity, verification flags, class list JSONB, visit slots, follow-up config, AI model/temperature.
3. `school_knowledge` — Knowledge base entries categorized by topic, `source_type` (`directory_reported`, `demo_only`, `admin_verified`), and `verification_status` (`unverified`, `pending_approval`, `verified`, `archived`).
4. `leads` — Parent enquiries with `normalized_phone`, unique partial index `(tenant_id, normalized_phone) WHERE deleted_at IS NULL` for duplicate prevention, status, priority, and soft-delete (`deleted_at`).
5. `conversations` — Website & WhatsApp conversation threads (`ownership`: `ai` | `human`, `status`: `open` | `handover_requested` | `closed`).
6. `messages` — Individual chat messages stored in UTC with `knowledge_record_ids UUID[]` provenance.
7. `followup_tasks` — Scheduled/completed/cancelled/paused counsellor follow-ups.
8. `campus_visits` — Scheduled campus visits in `Asia/Kolkata` with unique partial index preventing double-booked active slots.
9. `staff_assignments` — Counsellor assignment history.
10. `lead_activity` — Per-lead timeline of status changes, notes, visits, and duplicate merges.
11. `notification_logs` — Idempotent log of webhook/WhatsApp/calendar dispatches (`idempotency_key` unique index).
12. `consent_records` — Channel-level opt-in & withdrawal timestamps.
13. `integration_settings` — Non-secret provider status metadata.
14. `audit_logs` — Immutable administrative security audit log.

## Row Level Security (`database/migrations/002_rls_policies.sql`)

- RLS is enabled on all 14 tables.
- Anonymous (`anon`) users **cannot** read `leads`, `conversations`, `messages`, `followup_tasks`, `campus_visits`, `audit_logs`, or `integration_settings`.
- Anonymous users can read only `verification_status = 'verified'` and `deleted_at IS NULL` entries in `school_knowledge`.

## Running Migrations on Supabase

Run `database/migrations/001_initial_schema.sql`, then `database/migrations/002_rls_policies.sql`, and optionally `database/seed/001_demo_seed.sql` in the Supabase SQL Editor or via `supabase db push`.
