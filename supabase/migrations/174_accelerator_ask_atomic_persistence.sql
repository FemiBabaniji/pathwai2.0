-- ============================================================================
-- 174: Atomic Ask persistence
-- ============================================================================
-- Persists Ask threads plus paired user/assistant messages inside a single
-- database transaction so partial writes cannot leak into production history.

CREATE OR REPLACE FUNCTION public.accelerator_persist_ask_answer(
  p_tenant_id UUID,
  p_user_id UUID,
  p_question_text TEXT,
  p_thread_id UUID DEFAULT NULL,
  p_thread_title TEXT DEFAULT NULL,
  p_answer_payload JSONB DEFAULT NULL,
  p_serialized_answer_text TEXT DEFAULT NULL,
  p_intent_id TEXT DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_confidence_label TEXT DEFAULT NULL,
  p_confidence_score DOUBLE PRECISION DEFAULT NULL,
  p_scope_summary TEXT DEFAULT NULL,
  p_freshness_label TEXT DEFAULT NULL,
  p_freshness_generated_at TIMESTAMPTZ DEFAULT NULL,
  p_latency_ms INTEGER DEFAULT NULL,
  p_export_json JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_thread_id UUID;
  v_created_thread BOOLEAN := false;
  v_assistant_created_at TIMESTAMPTZ;
  v_message_count INTEGER;
BEGIN
  IF p_tenant_id IS NULL THEN
    RAISE EXCEPTION 'p_tenant_id is required.';
  END IF;

  IF p_question_text IS NULL OR length(trim(p_question_text)) = 0 THEN
    RAISE EXCEPTION 'p_question_text is required.';
  END IF;

  IF p_thread_id IS NULL THEN
    INSERT INTO public.accelerator_ask_threads (
      tenant_id,
      created_by,
      title
    )
    VALUES (
      p_tenant_id,
      p_user_id,
      COALESCE(NULLIF(trim(p_thread_title), ''), trim(p_question_text))
    )
    RETURNING id INTO v_thread_id;

    v_created_thread := true;
  ELSE
    SELECT id
    INTO v_thread_id
    FROM public.accelerator_ask_threads
    WHERE id = p_thread_id
      AND tenant_id = p_tenant_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Ask thread not found.';
    END IF;
  END IF;

  INSERT INTO public.accelerator_ask_messages (
    tenant_id,
    thread_id,
    created_by,
    role,
    content_text,
    question_text,
    metadata_json
  )
  VALUES (
    p_tenant_id,
    v_thread_id,
    p_user_id,
    'user',
    p_question_text,
    p_question_text,
    '{}'::jsonb
  );

  INSERT INTO public.accelerator_ask_messages (
    tenant_id,
    thread_id,
    created_by,
    role,
    content_text,
    question_text,
    resolved_intent_id,
    answer_status,
    confidence_label,
    confidence_score,
    scope_summary,
    freshness_label,
    freshness_generated_at,
    latency_ms,
    answer_payload_json,
    export_json,
    metadata_json
  )
  VALUES (
    p_tenant_id,
    v_thread_id,
    p_user_id,
    'assistant',
    p_serialized_answer_text,
    p_question_text,
    p_intent_id,
    p_status,
    p_confidence_label,
    p_confidence_score,
    p_scope_summary,
    p_freshness_label,
    p_freshness_generated_at,
    p_latency_ms,
    p_answer_payload,
    p_export_json,
    '{}'::jsonb
  )
  RETURNING created_at INTO v_assistant_created_at;

  SELECT count(*)
  INTO v_message_count
  FROM public.accelerator_ask_messages
  WHERE thread_id = v_thread_id;

  UPDATE public.accelerator_ask_threads
  SET
    latest_question_text = p_question_text,
    latest_intent_id = p_intent_id,
    latest_status = COALESCE(p_status, latest_status),
    latest_confidence_label = p_confidence_label,
    latest_message_at = COALESCE(v_assistant_created_at, timezone('utc', now())),
    message_count = v_message_count,
    updated_at = timezone('utc', now())
  WHERE tenant_id = p_tenant_id
    AND id = v_thread_id;

  RETURN jsonb_build_object(
    'threadId', v_thread_id,
    'createdThread', v_created_thread
  );
END;
$$;
