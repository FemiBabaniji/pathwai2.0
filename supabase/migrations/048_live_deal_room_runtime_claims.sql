-- ============================================================================
-- 048: Live deal room runtime claim functions
-- ============================================================================
-- Adds:
-- - atomic claim functions for raw observations and document runs
-- - stale-lease reset helpers for the live deal room runtime

CREATE OR REPLACE FUNCTION public.claim_live_deal_room_observation(
  p_engagement_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  tenant_id UUID,
  engagement_id UUID,
  source_id UUID,
  observation_type TEXT,
  provider TEXT,
  external_id TEXT,
  occurred_at TIMESTAMPTZ,
  raw_content_json JSONB,
  status TEXT,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  claimed_row public.raw_observations%ROWTYPE;
BEGIN
  SELECT *
  INTO claimed_row
  FROM public.raw_observations
  WHERE status = 'received'
    AND (p_engagement_id IS NULL OR engagement_id = p_engagement_id)
  ORDER BY received_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF claimed_row.id IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.raw_observations
  SET
    status = 'processing',
    processing_error = NULL,
    updated_at = now()
  WHERE public.raw_observations.id = claimed_row.id
  RETURNING
    public.raw_observations.id,
    public.raw_observations.tenant_id,
    public.raw_observations.engagement_id,
    public.raw_observations.source_id,
    public.raw_observations.observation_type,
    public.raw_observations.provider,
    public.raw_observations.external_id,
    public.raw_observations.occurred_at,
    public.raw_observations.raw_content_json,
    public.raw_observations.status,
    public.raw_observations.updated_at
  INTO
    id,
    tenant_id,
    engagement_id,
    source_id,
    observation_type,
    provider,
    external_id,
    occurred_at,
    raw_content_json,
    status,
    updated_at;

  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_stale_live_deal_room_observations(
  p_stale_before TIMESTAMPTZ,
  p_engagement_id UUID DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  reset_count INTEGER;
BEGIN
  UPDATE public.raw_observations
  SET
    status = 'received',
    processing_error = 'Observation processing lease expired; returned to queue.',
    updated_at = now()
  WHERE status = 'processing'
    AND updated_at < p_stale_before
    AND (p_engagement_id IS NULL OR engagement_id = p_engagement_id);

  GET DIAGNOSTICS reset_count = ROW_COUNT;
  RETURN reset_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_live_deal_room_document_run(
  p_engagement_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  tenant_id UUID,
  engagement_id UUID,
  recipe_key TEXT,
  status TEXT,
  provider_kind TEXT,
  output_kind TEXT,
  input_snapshot_json JSONB,
  instructions TEXT,
  output_json JSONB,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  claimed_row public.document_generation_runs%ROWTYPE;
BEGIN
  SELECT *
  INTO claimed_row
  FROM public.document_generation_runs
  WHERE status = 'queued'
    AND (p_engagement_id IS NULL OR engagement_id = p_engagement_id)
  ORDER BY created_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF claimed_row.id IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.document_generation_runs
  SET
    status = 'running',
    error = NULL,
    updated_at = now()
  WHERE public.document_generation_runs.id = claimed_row.id
  RETURNING
    public.document_generation_runs.id,
    public.document_generation_runs.tenant_id,
    public.document_generation_runs.engagement_id,
    public.document_generation_runs.recipe_key,
    public.document_generation_runs.status,
    public.document_generation_runs.provider_kind,
    public.document_generation_runs.output_kind,
    public.document_generation_runs.input_snapshot_json,
    public.document_generation_runs.instructions,
    public.document_generation_runs.output_json,
    public.document_generation_runs.updated_at
  INTO
    id,
    tenant_id,
    engagement_id,
    recipe_key,
    status,
    provider_kind,
    output_kind,
    input_snapshot_json,
    instructions,
    output_json,
    updated_at;

  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_stale_live_deal_room_document_runs(
  p_stale_before TIMESTAMPTZ,
  p_engagement_id UUID DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  reset_count INTEGER;
BEGIN
  UPDATE public.document_generation_runs
  SET
    status = 'queued',
    error = 'Document execution lease expired; returned to queue.',
    updated_at = now()
  WHERE status = 'running'
    AND updated_at < p_stale_before
    AND (p_engagement_id IS NULL OR engagement_id = p_engagement_id);

  GET DIAGNOSTICS reset_count = ROW_COUNT;
  RETURN reset_count;
END;
$$;
