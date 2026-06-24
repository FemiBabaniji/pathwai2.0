ALTER TABLE public.engagements
  ADD COLUMN IF NOT EXISTS portal_state_gated JSONB;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'engagements_portal_state_gated_object_check'
  ) THEN
    ALTER TABLE public.engagements
      ADD CONSTRAINT engagements_portal_state_gated_object_check
      CHECK (
        portal_state_gated IS NULL
        OR jsonb_typeof(portal_state_gated) = 'object'
      );
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.accelerator_apply_portal_mutation(
  p_engagement_id UUID,
  p_tenant_id UUID,
  p_portal_state JSONB,
  p_portal_state_gated JSONB DEFAULT NULL,
  p_replace_portal_state_gated BOOLEAN DEFAULT FALSE,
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
    portal_state_gated = CASE
      WHEN p_replace_portal_state_gated THEN p_portal_state_gated
      ELSE portal_state_gated
    END,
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
