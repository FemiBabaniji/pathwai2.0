-- Add expected revision/head-hash semantics to accelerator portal mutations.

DROP FUNCTION IF EXISTS public.accelerator_apply_portal_mutation(
  UUID,
  UUID,
  JSONB,
  JSONB,
  BOOLEAN,
  TEXT,
  JSONB,
  JSONB
);

ALTER TABLE public.background_jobs
  ADD COLUMN IF NOT EXISTS primitive_run_id UUID,
  ADD COLUMN IF NOT EXISTS workflow_run_id UUID,
  ADD COLUMN IF NOT EXISTS primitive_release_id TEXT,
  ADD COLUMN IF NOT EXISTS primitive_input_hash TEXT,
  ADD COLUMN IF NOT EXISTS payload_version INTEGER;

CREATE OR REPLACE FUNCTION public.accelerator_apply_portal_mutation(
  p_engagement_id UUID,
  p_tenant_id UUID,
  p_portal_state JSONB,
  p_portal_state_gated JSONB DEFAULT NULL,
  p_replace_portal_state_gated BOOLEAN DEFAULT FALSE,
  p_portal_name TEXT DEFAULT NULL,
  p_events JSONB DEFAULT '[]'::JSONB,
  p_background_jobs JSONB DEFAULT '[]'::JSONB,
  p_expected_revision TEXT DEFAULT NULL,
  p_expected_head_hash TEXT DEFAULT NULL,
  p_next_revision TEXT DEFAULT NULL,
  p_primitive_run_id TEXT DEFAULT NULL,
  p_merge_semantics TEXT DEFAULT 'reject_stale'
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
  current_portal_state JSONB;
  current_revision TEXT;
  current_head_hash TEXT;
  revision_metadata JSONB;
BEGIN
  SELECT portal_state INTO current_portal_state
  FROM public.engagements
  WHERE id = p_engagement_id
    AND tenant_id = p_tenant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Engagement % was not found for tenant %', p_engagement_id, p_tenant_id;
  END IF;

  current_revision := NULLIF(current_portal_state->>'_portalRevision', '');
  current_head_hash := 'portal-head:' || md5(COALESCE(current_portal_state, '{}'::jsonb)::text);

  IF COALESCE(p_merge_semantics, 'reject_stale') <> 'allow_declared_merge' THEN
    IF p_expected_revision IS NOT NULL
      AND current_revision IS NOT NULL
      AND p_expected_revision <> current_revision THEN
      RAISE EXCEPTION 'Stale accelerator portal revision: expected %, current %', p_expected_revision, current_revision;
    END IF;

    IF p_expected_head_hash IS NOT NULL
      AND p_expected_head_hash <> current_head_hash THEN
      RAISE EXCEPTION 'Stale accelerator portal head hash: expected %, current %', p_expected_head_hash, current_head_hash;
    END IF;
  END IF;

  revision_metadata := jsonb_build_object(
    'previousRevision', current_revision,
    'previousHeadHash', current_head_hash,
    'expectedRevision', p_expected_revision,
    'expectedHeadHash', p_expected_head_hash,
    'nextRevision', p_next_revision,
    'primitiveRunId', p_primitive_run_id,
    'mergeSemantics', COALESCE(p_merge_semantics, 'reject_stale')
  );

  UPDATE public.engagements
  SET
    name = COALESCE(p_portal_name, name),
    portal_state = COALESCE(p_portal_state, '{}'::jsonb) || jsonb_build_object('_portalRevision', p_next_revision),
    portal_state_gated = CASE
      WHEN p_replace_portal_state_gated THEN p_portal_state_gated
      ELSE portal_state_gated
    END,
    published_runtime_family = COALESCE(NULLIF(p_portal_state->>'runtimeFamily', ''), published_runtime_family),
    published_runtime_json = COALESCE(p_portal_state, '{}'::jsonb) || jsonb_build_object('_portalRevision', p_next_revision),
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
      COALESCE(event_item->'payload', '{}'::JSONB)
        || jsonb_build_object('primitiveRevision', revision_metadata),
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
      idempotency_key,
      primitive_run_id,
      workflow_run_id,
      primitive_release_id,
      primitive_input_hash,
      payload_version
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
      NULLIF(job_item->>'idempotencyKey', ''),
      NULLIF(job_item->>'primitiveRunId', '')::UUID,
      NULLIF(job_item->>'workflowRunId', '')::UUID,
      NULLIF(job_item->>'releaseId', ''),
      NULLIF(job_item->>'inputHash', ''),
      COALESCE(NULLIF(job_item->>'payloadVersion', '')::INTEGER, 1)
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
    'jobs', job_results,
    'revision', revision_metadata
  );
END;
$$;
