-- ============================================================================
-- 217: Harden Document Layer extraction run contracts for integrations
-- ============================================================================
-- Extraction runs are connector-visible workflow ledgers. They need stable
-- idempotency, replay references, timestamps, and failure metadata before
-- external systems can safely consume them.

ALTER TABLE public.accelerator_document_extraction_runs
  DROP CONSTRAINT IF EXISTS accelerator_document_extraction_runs_status_check;

ALTER TABLE public.accelerator_document_extraction_runs
  ADD CONSTRAINT accelerator_document_extraction_runs_status_check
  CHECK (status IN (
    'requested',
    'queued',
    'running',
    'processing',
    'review',
    'review_required',
    'completed',
    'complete',
    'approved',
    'rejected',
    'error',
    'failed',
    'stale'
  ));

ALTER TABLE public.accelerator_document_extraction_runs
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
  ADD COLUMN IF NOT EXISTS input_hash TEXT,
  ADD COLUMN IF NOT EXISTS output_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS source_asset_ref TEXT,
  ADD COLUMN IF NOT EXISTS review_status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS review_decision_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS requested_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS review_required_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reviewed_by_actor_id TEXT,
  ADD COLUMN IF NOT EXISTS failure_class TEXT,
  ADD COLUMN IF NOT EXISTS retry_count INTEGER NOT NULL DEFAULT 0;

UPDATE public.accelerator_document_extraction_runs
SET
  idempotency_key = COALESCE(idempotency_key, extraction_run_id),
  requested_at = COALESCE(requested_at, created_at),
  source_asset_ref = COALESCE(source_asset_ref, 'document_asset:' || document_asset_id)
WHERE idempotency_key IS NULL
   OR requested_at IS NULL
   OR source_asset_ref IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS accelerator_document_extraction_runs_idempotency_idx
  ON public.accelerator_document_extraction_runs (tenant_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS accelerator_document_extraction_runs_input_hash_idx
  ON public.accelerator_document_extraction_runs (tenant_id, input_hash, updated_at DESC)
  WHERE input_hash IS NOT NULL;

ALTER TABLE public.accelerator_document_extraction_runs
  DROP CONSTRAINT IF EXISTS accelerator_document_extraction_runs_review_status_check;

ALTER TABLE public.accelerator_document_extraction_runs
  ADD CONSTRAINT accelerator_document_extraction_runs_review_status_check
  CHECK (review_status IN (
    'pending',
    'review_required',
    'approved',
    'rejected',
    'not_required',
    'stale'
  ));
