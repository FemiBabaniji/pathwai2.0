-- ============================================================================
-- 133: Fix claim_background_job column ambiguity
-- ============================================================================
-- The RETURNS TABLE output columns shadowed background_jobs column names inside
-- plpgsql, which caused live queue processing to fail with:
--   column reference "job_type" is ambiguous
-- Qualify all background_jobs references so local runners, HTTP cron, and DB
-- cron can claim pending jobs correctly.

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
