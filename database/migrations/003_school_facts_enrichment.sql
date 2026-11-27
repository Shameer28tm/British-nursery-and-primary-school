-- ============================================================================
-- British School AI — Enriched Directory Facts Metadata Migration
-- Stores structured school facts with explicit source and verification status:
--   verified | directory_reported | unverified | needs_confirmation
-- ============================================================================

ALTER TABLE public.school_settings
  ADD COLUMN IF NOT EXISTS directory_facts JSONB NOT NULL DEFAULT '[]'::jsonb;
