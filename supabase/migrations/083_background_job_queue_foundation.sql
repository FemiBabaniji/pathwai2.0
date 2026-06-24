-- ───────────────────────────────────────────────────────────────────────────
-- Migration 083: Background Job Queue Foundation
-- Adds queue metadata for durable enqueue, cron seeding, DLQ tracking,
-- and tenant-aware execution on top of the existing background_jobs table.
-- ───────────────────────────────────────────────────────────────────────────

ALTER TABLE background_jobs
  ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
  ADD COLUMN IF NOT EXISTS queue_name TEXT NOT NULL DEFAULT 'default',
  ADD COLUMN IF NOT EXISTS dead_lettered_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_error_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_background_jobs_idempotency
  ON background_jobs (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_background_jobs_job_status_scheduled
  ON background_jobs (job_type, status, scheduled_for);

CREATE INDEX IF NOT EXISTS idx_background_jobs_tenant_status_scheduled
  ON background_jobs (tenant_id, status, scheduled_for)
  WHERE tenant_id IS NOT NULL;

-- 020_webhooks_and_jobs.sql defined claim_background_job with a 3-column
-- return; this version returns 8 columns. Postgres requires a DROP before
-- a return-type change.
DROP FUNCTION IF EXISTS claim_background_job(TEXT[], TEXT, INTERVAL);

CREATE OR REPLACE FUNCTION claim_background_job(
  p_job_types TEXT[],
  p_worker_id TEXT,
  p_lock_duration INTERVAL DEFAULT '5 minutes'
)
RETURNS TABLE (
  job_id UUID,
  job_type TEXT,
  payload JSONB,
  attempts INT,
  max_attempts INT,
  scheduled_for TIMESTAMPTZ,
  tenant_id UUID,
  idempotency_key TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
  claimed_job RECORD;
BEGIN
  SELECT * INTO claimed_job
  FROM background_jobs AS jobs
  WHERE jobs.status = 'pending'
    AND jobs.job_type = ANY(p_job_types)
    AND jobs.scheduled_for <= now()
    AND jobs.attempts < jobs.max_attempts
  ORDER BY jobs.scheduled_for ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF claimed_job.id IS NULL THEN
    RETURN;
  END IF;

  UPDATE background_jobs AS jobs
  SET
    status = 'processing',
    locked_at = now(),
    locked_by = p_worker_id,
    attempts = jobs.attempts + 1,
    updated_at = now()
  WHERE jobs.id = claimed_job.id;

  job_id := claimed_job.id;
  job_type := claimed_job.job_type;
  payload := claimed_job.payload;
  attempts := claimed_job.attempts + 1;
  max_attempts := claimed_job.max_attempts;
  scheduled_for := claimed_job.scheduled_for;
  tenant_id := claimed_job.tenant_id;
  idempotency_key := claimed_job.idempotency_key;
  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION enqueue_ingestion_item(
  p_engagement_id UUID,
  p_integration_id UUID,
  p_source_type TEXT,
  p_source_id TEXT,
  p_source_data JSONB,
  p_content TEXT,
  p_auto_ingest BOOLEAN DEFAULT false
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  new_queue_id UUID;
  engagement_tenant_id UUID;
BEGIN
  SELECT tenant_id INTO engagement_tenant_id
  FROM engagements
  WHERE id = p_engagement_id;

  INSERT INTO ingestion_queue (
    engagement_id,
    integration_id,
    source_type,
    source_id,
    source_data,
    status
  )
  VALUES (
    p_engagement_id,
    p_integration_id,
    p_source_type,
    p_source_id,
    p_source_data,
    CASE WHEN p_auto_ingest THEN 'auto_ingested' ELSE 'pending' END
  )
  ON CONFLICT (integration_id, source_id) DO NOTHING
  RETURNING id INTO new_queue_id;

  IF new_queue_id IS NOT NULL AND NOT p_auto_ingest THEN
    INSERT INTO background_jobs (
      job_type,
      tenant_id,
      max_attempts,
      payload
    )
    VALUES (
      'ingestion.summarize',
      engagement_tenant_id,
      4,
      jsonb_build_object(
        'queueItemId', new_queue_id,
        'engagementId', p_engagement_id,
        'sourceType', p_source_type,
        'content', p_content
      )
    );
  END IF;

  RETURN new_queue_id;
END;
$$;
