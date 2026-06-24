-- ============================================================================
-- 141: Founder published runtime authority and hospitality snapshot backfills
-- ============================================================================
-- Founder-family public runtime stops loading from engagements.portal_state and
-- instead reads explicit published runtime columns. This migration also writes
-- explicit runtimeFamily metadata onto historical portal_state records and
-- backfills hospitality published-room fields so canonical public loaders no
-- longer need live compatibility repair.

ALTER TABLE public.engagements
  ADD COLUMN IF NOT EXISTS published_runtime_family TEXT
    CHECK (published_runtime_family IN ('accelerator', 'immigration')),
  ADD COLUMN IF NOT EXISTS published_runtime_json JSONB,
  ADD COLUMN IF NOT EXISTS published_runtime_updated_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'engagements_published_runtime_json_is_object'
  ) THEN
    ALTER TABLE public.engagements
      ADD CONSTRAINT engagements_published_runtime_json_is_object
      CHECK (published_runtime_json IS NULL OR jsonb_typeof(published_runtime_json) = 'object');
  END IF;
END;
$$;

WITH engagement_runtime_family AS (
  SELECT
    id,
    CASE
      WHEN jsonb_typeof(portal_state) <> 'object' THEN NULL
      WHEN portal_state->>'runtimeFamily' IN ('hospitality', 'accelerator', 'immigration')
        THEN portal_state->>'runtimeFamily'
      WHEN portal_state->>'vertical' = 'accelerator'
        AND COALESCE(portal_state#>>'{template,productConfig,presetKey}', '') = 'immigration_workspace'
        THEN 'immigration'
      WHEN portal_state->>'vertical' = 'accelerator'
        THEN 'accelerator'
      WHEN portal_state ? 'draft'
        OR portal_state ? 'published'
        OR portal_state ? 'publishedAt'
        OR portal_state ? 'revenueRoom'
        OR portal_state ? 'publishedRevenueRoom'
        OR portal_state ? 'hospitalityLifecycle'
        OR portal_state ? 'hospitalityDataPack'
        THEN 'hospitality'
      ELSE NULL
    END AS runtime_family
  FROM public.engagements
)
UPDATE public.engagements engagement
SET portal_state = jsonb_set(engagement.portal_state, '{runtimeFamily}', to_jsonb(runtime_family.runtime_family), true)
FROM engagement_runtime_family runtime_family
WHERE engagement.id = runtime_family.id
  AND runtime_family.runtime_family IS NOT NULL
  AND jsonb_typeof(engagement.portal_state) = 'object'
  AND COALESCE(engagement.portal_state->>'runtimeFamily', '') = '';

WITH founder_runtime_backfill AS (
  SELECT
    id,
    CASE
      WHEN jsonb_typeof(portal_state) <> 'object' THEN NULL
      WHEN portal_state->>'runtimeFamily' IN ('accelerator', 'immigration')
        THEN portal_state->>'runtimeFamily'
      ELSE NULL
    END AS runtime_family
  FROM public.engagements
)
UPDATE public.engagements engagement
SET
  published_runtime_family = founder_runtime.runtime_family,
  published_runtime_json = engagement.portal_state,
  published_runtime_updated_at = COALESCE(
    NULLIF(engagement.portal_state->>'publishedAt', '')::TIMESTAMPTZ,
    engagement.updated_at,
    now()
  )
FROM founder_runtime_backfill founder_runtime
WHERE engagement.id = founder_runtime.id
  AND founder_runtime.runtime_family IS NOT NULL;

UPDATE public.portal_instances
SET published_snapshot_json = jsonb_set(
  published_snapshot_json,
  '{runtimeFamily}',
  '"hospitality"'::JSONB,
  true
)
WHERE jsonb_typeof(published_snapshot_json) = 'object'
  AND COALESCE(published_snapshot_json->>'runtimeFamily', '') = '';

UPDATE public.portal_instances
SET published_snapshot_json = jsonb_set(
  published_snapshot_json,
  '{publishedRevenueRoom}',
  published_snapshot_json->'revenueRoom',
  true
)
WHERE jsonb_typeof(published_snapshot_json) = 'object'
  AND NOT (published_snapshot_json ? 'publishedRevenueRoom')
  AND published_snapshot_json ? 'revenueRoom';

UPDATE public.portal_instances
SET published_snapshot_json = jsonb_set(
  published_snapshot_json,
  '{publishedRevenueRoomPresentation}',
  published_snapshot_json->'revenueRoomPresentation',
  true
)
WHERE jsonb_typeof(published_snapshot_json) = 'object'
  AND NOT (published_snapshot_json ? 'publishedRevenueRoomPresentation')
  AND published_snapshot_json ? 'revenueRoomPresentation';

CREATE OR REPLACE FUNCTION public.accelerator_apply_portal_mutation(
  p_engagement_id UUID,
  p_tenant_id UUID,
  p_portal_state JSONB,
  p_portal_name TEXT DEFAULT NULL,
  p_events JSONB DEFAULT '[]'::JSONB,
  p_background_jobs JSONB DEFAULT '[]'::JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  event_item JSONB;
  job_item JSONB;
  inserted_event_id UUID;
  inserted_job_id UUID;
  event_ids UUID[] := ARRAY[]::UUID[];
  job_results JSONB := '[]'::JSONB;
BEGIN
  PERFORM 1
  FROM public.engagements
  WHERE id = p_engagement_id
    AND tenant_id = p_tenant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Engagement % was not found for tenant %', p_engagement_id, p_tenant_id;
  END IF;

  UPDATE public.engagements
  SET
    name = COALESCE(p_portal_name, name),
    portal_state = p_portal_state,
    published_runtime_family = COALESCE(NULLIF(p_portal_state->>'runtimeFamily', ''), published_runtime_family),
    published_runtime_json = p_portal_state,
    published_runtime_updated_at = COALESCE(
      NULLIF(p_portal_state->>'publishedAt', '')::TIMESTAMPTZ,
      now()
    )
  WHERE id = p_engagement_id
    AND tenant_id = p_tenant_id;

  FOR event_item IN
    SELECT value
    FROM jsonb_array_elements(COALESCE(p_events, '[]'::JSONB))
  LOOP
    inserted_event_id := public.insert_engagement_event(
      p_engagement_id,
      event_item->>'eventType',
      COALESCE(event_item->'payload', '{}'::JSONB),
      NULLIF(event_item->>'actorId', '')::UUID,
      COALESCE(NULLIF(event_item->>'actorType', ''), 'user'),
      NULLIF(event_item->>'automationAccountId', '')::UUID
    );

    event_ids := array_append(event_ids, inserted_event_id);
  END LOOP;

  FOR job_item IN
    SELECT value
    FROM jsonb_array_elements(COALESCE(p_background_jobs, '[]'::JSONB))
  LOOP
    inserted_job_id := NULL;

    INSERT INTO public.background_jobs (
      job_type,
      queue_name,
      status,
      payload,
      attempts,
      max_attempts,
      scheduled_for,
      tenant_id,
      idempotency_key
    )
    VALUES (
      job_item->>'jobType',
      COALESCE(NULLIF(job_item->>'queueName', ''), 'default'),
      'pending',
      COALESCE(job_item->'payload', '{}'::JSONB),
      0,
      COALESCE(NULLIF(job_item->>'maxAttempts', '')::INT, 4),
      COALESCE(NULLIF(job_item->>'scheduledFor', '')::TIMESTAMPTZ, now()),
      COALESCE(NULLIF(job_item->>'tenantId', '')::UUID, p_tenant_id),
      NULLIF(job_item->>'idempotencyKey', '')
    )
    ON CONFLICT (idempotency_key)
      WHERE idempotency_key IS NOT NULL
    DO NOTHING
    RETURNING id INTO inserted_job_id;

    job_results := job_results || jsonb_build_array(
      jsonb_build_object(
        'jobType', job_item->>'jobType',
        'jobId', inserted_job_id,
        'duplicate', inserted_job_id IS NULL AND NULLIF(job_item->>'idempotencyKey', '') IS NOT NULL,
        'idempotencyKey', NULLIF(job_item->>'idempotencyKey', '')
      )
    );
  END LOOP;

  RETURN jsonb_build_object(
    'eventIds', to_jsonb(event_ids),
    'jobs', job_results
  );
END;
$$;
