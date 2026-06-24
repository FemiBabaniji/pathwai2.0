-- ============================================================================
-- 060: Ledger RPC — typed-write API for slot values, phase transitions,
--      template readiness, and deliverables
-- ============================================================================
-- All RPCs validate tenant consistency, emit engagement_events via the
-- existing insert_engagement_event RPC, and never mutate slot value content
-- after insert (corrections happen via supersession, not UPDATE).

-- ══════════════════════════════════════════════════════════════════════════════
-- ledger_record_slot_value
-- Inserts a new slot value. If an active value for (engagement, slot_key)
-- already exists, it is marked superseded and the new row's supersedes_value_id
-- is set to the previous row.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.ledger_record_slot_value(
  p_engagement_id UUID,
  p_slot_key TEXT,
  p_value_json JSONB,
  p_value_summary TEXT DEFAULT NULL,
  p_confidence NUMERIC DEFAULT NULL,
  p_source_type TEXT DEFAULT 'manual',
  p_source_ref TEXT DEFAULT NULL,
  p_extractor_id TEXT DEFAULT NULL,
  p_extractor_version TEXT DEFAULT NULL,
  p_prompt_hash TEXT DEFAULT NULL,
  p_observation_id UUID DEFAULT NULL,
  p_status TEXT DEFAULT 'active',
  p_review_required BOOLEAN DEFAULT false,
  p_supersession_reason_code TEXT DEFAULT NULL,
  p_supersession_reason_text TEXT DEFAULT NULL,
  p_actor_id UUID DEFAULT NULL,
  p_automation_account_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  engagement_tenant_id UUID;
  definition_exists BOOLEAN;
  previous_value_id UUID;
  new_value_id UUID;
  v_event_id UUID;
  event_payload JSONB;
  should_supersede BOOLEAN := false;
BEGIN
  -- Resolve engagement tenant
  SELECT tenant_id INTO engagement_tenant_id
  FROM public.engagements
  WHERE id = p_engagement_id;

  IF engagement_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Engagement % not found or has no tenant', p_engagement_id;
  END IF;

  -- Verify slot definition exists for this tenant
  SELECT EXISTS (
    SELECT 1 FROM public.engagement_slot_definitions
    WHERE tenant_id = engagement_tenant_id AND slot_key = p_slot_key
  ) INTO definition_exists;

  IF NOT definition_exists THEN
    RAISE EXCEPTION 'Slot definition % does not exist for this tenant. Declare it in engagement_slot_definitions before writing values.', p_slot_key;
  END IF;

  -- Find current active value (if any) for potential supersession.
  -- Only 'active' values are superseded on new active writes. Pending-review
  -- values stay in the ledger as pending and do not supersede each other.
  IF p_status = 'active' THEN
    SELECT id INTO previous_value_id
    FROM public.engagement_slot_values
    WHERE engagement_id = p_engagement_id
      AND slot_key = p_slot_key
      AND status = 'active'
    ORDER BY created_at DESC
    LIMIT 1;

    should_supersede := previous_value_id IS NOT NULL;
  END IF;

  -- Insert new value
  INSERT INTO public.engagement_slot_values (
    tenant_id,
    engagement_id,
    slot_key,
    value_json,
    value_summary,
    confidence,
    source_type,
    source_ref,
    extractor_id,
    extractor_version,
    prompt_hash,
    observation_id,
    status,
    review_required,
    supersedes_value_id,
    supersession_reason_code,
    supersession_reason_text,
    actor_id,
    automation_account_id
  ) VALUES (
    engagement_tenant_id,
    p_engagement_id,
    p_slot_key,
    p_value_json,
    p_value_summary,
    p_confidence,
    p_source_type,
    p_source_ref,
    p_extractor_id,
    p_extractor_version,
    p_prompt_hash,
    p_observation_id,
    p_status,
    p_review_required,
    CASE WHEN should_supersede THEN previous_value_id ELSE NULL END,
    p_supersession_reason_code,
    p_supersession_reason_text,
    p_actor_id,
    p_automation_account_id
  )
  RETURNING id INTO new_value_id;

  -- Mark previous active value superseded
  IF should_supersede THEN
    UPDATE public.engagement_slot_values
    SET status = 'superseded',
        superseded_by_value_id = new_value_id,
        superseded_at = now()
    WHERE id = previous_value_id;
  END IF;

  -- Emit event
  event_payload := jsonb_build_object(
    'slot_key', p_slot_key,
    'slot_value_id', new_value_id,
    'value_summary', p_value_summary,
    'confidence', p_confidence,
    'source_type', p_source_type,
    'source_ref', p_source_ref,
    'status', p_status,
    'review_required', p_review_required,
    'supersedes_value_id', CASE WHEN should_supersede THEN previous_value_id ELSE NULL END,
    'supersession_reason_code', p_supersession_reason_code
  );

  v_event_id := public.insert_engagement_event(
    p_engagement_id,
    'ledger_slot_recorded',
    event_payload,
    p_actor_id,
    CASE WHEN p_automation_account_id IS NOT NULL THEN 'ai' ELSE 'user' END,
    p_automation_account_id
  );

  -- Link slot value to its originating event (event_id column is not in the
  -- immutability trigger's locked list, so this UPDATE is permitted).
  UPDATE public.engagement_slot_values
  SET event_id = v_event_id
  WHERE id = new_value_id;

  RETURN jsonb_build_object(
    'slot_value_id', new_value_id,
    'event_id', v_event_id,
    'superseded_value_id', CASE WHEN should_supersede THEN previous_value_id ELSE NULL END,
    'status', p_status
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ledger_record_slot_value FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ledger_record_slot_value TO authenticated;

-- ══════════════════════════════════════════════════════════════════════════════
-- ledger_resolve_slot_review
-- Transitions a pending_review slot value to 'active' (approved) or 'rejected'.
-- Approval cascades: if another 'active' value exists for the same slot, the
-- newly-approved value supersedes it.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.ledger_resolve_slot_review(
  p_slot_value_id UUID,
  p_resolution TEXT,
  p_actor_id UUID DEFAULT NULL,
  p_reason_text TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  value_row public.engagement_slot_values%ROWTYPE;
  previous_active_id UUID;
  v_event_id UUID;
BEGIN
  IF p_resolution NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid resolution: %. Must be approved or rejected.', p_resolution;
  END IF;

  SELECT * INTO value_row
  FROM public.engagement_slot_values
  WHERE id = p_slot_value_id;

  IF value_row.id IS NULL THEN
    RAISE EXCEPTION 'Slot value % not found', p_slot_value_id;
  END IF;

  IF value_row.status <> 'pending_review' THEN
    RAISE EXCEPTION 'Slot value % is not pending review (current status: %)', p_slot_value_id, value_row.status;
  END IF;

  IF p_resolution = 'rejected' THEN
    UPDATE public.engagement_slot_values
    SET status = 'rejected',
        reviewed_by = p_actor_id,
        reviewed_at = now()
    WHERE id = p_slot_value_id;
  ELSE
    -- Approved: if there's an existing active value for this slot, supersede it
    SELECT id INTO previous_active_id
    FROM public.engagement_slot_values
    WHERE engagement_id = value_row.engagement_id
      AND slot_key = value_row.slot_key
      AND status = 'active'
      AND id <> p_slot_value_id
    ORDER BY created_at DESC
    LIMIT 1;

    IF previous_active_id IS NOT NULL THEN
      UPDATE public.engagement_slot_values
      SET status = 'superseded',
          superseded_by_value_id = p_slot_value_id,
          superseded_at = now()
      WHERE id = previous_active_id;
    END IF;

    UPDATE public.engagement_slot_values
    SET status = 'active',
        reviewed_by = p_actor_id,
        reviewed_at = now(),
        supersedes_value_id = COALESCE(supersedes_value_id, previous_active_id)
    WHERE id = p_slot_value_id;
  END IF;

  v_event_id := public.insert_engagement_event(
    value_row.engagement_id,
    'ledger_slot_review_resolved',
    jsonb_build_object(
      'slot_key', value_row.slot_key,
      'slot_value_id', p_slot_value_id,
      'resolution', p_resolution,
      'reason_text', p_reason_text,
      'superseded_value_id', previous_active_id
    ),
    p_actor_id,
    'user',
    NULL
  );

  RETURN jsonb_build_object(
    'slot_value_id', p_slot_value_id,
    'resolution', p_resolution,
    'superseded_value_id', previous_active_id,
    'event_id', v_event_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ledger_resolve_slot_review FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ledger_resolve_slot_review TO authenticated;

-- ══════════════════════════════════════════════════════════════════════════════
-- ledger_check_phase_exit_criteria
-- Read-only check. Returns structured result describing whether the engagement
-- meets exit criteria for a given target phase, and what's missing if not.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.ledger_check_phase_exit_criteria(
  p_engagement_id UUID,
  p_to_phase engagement_phase_enum
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
STABLE
SET search_path = public
AS $$
DECLARE
  engagement_row public.engagements%ROWTYPE;
  criteria_row public.engagement_stage_exit_criteria%ROWTYPE;
  missing_slots TEXT[] := '{}';
  low_confidence_slots TEXT[] := '{}';
  missing_deliverables TEXT[] := '{}';
  pending_review_slots TEXT[] := '{}';
  slot TEXT;
  template TEXT;
BEGIN
  SELECT * INTO engagement_row FROM public.engagements WHERE id = p_engagement_id;

  IF engagement_row.id IS NULL THEN
    RAISE EXCEPTION 'Engagement % not found', p_engagement_id;
  END IF;

  SELECT * INTO criteria_row
  FROM public.engagement_stage_exit_criteria
  WHERE tenant_id = engagement_row.tenant_id
    AND from_phase = engagement_row.phase
    AND to_phase = p_to_phase;

  -- No declared criteria → always allowed (but surface in payload so caller knows)
  IF criteria_row.id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', true,
      'has_criteria', false,
      'from_phase', engagement_row.phase,
      'to_phase', p_to_phase,
      'missing_slot_keys', '[]'::jsonb,
      'low_confidence_slot_keys', '[]'::jsonb,
      'missing_template_keys', '[]'::jsonb,
      'pending_review_slot_keys', '[]'::jsonb,
      'min_confidence', NULL
    );
  END IF;

  -- Check required slots
  FOREACH slot IN ARRAY criteria_row.required_slot_keys LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.engagement_slot_values
      WHERE engagement_id = p_engagement_id
        AND slot_key = slot
        AND status = 'active'
    ) THEN
      -- Missing outright, OR only pending_review
      IF EXISTS (
        SELECT 1 FROM public.engagement_slot_values
        WHERE engagement_id = p_engagement_id
          AND slot_key = slot
          AND status = 'pending_review'
      ) THEN
        pending_review_slots := array_append(pending_review_slots, slot);
      ELSE
        missing_slots := array_append(missing_slots, slot);
      END IF;
    ELSIF EXISTS (
      SELECT 1 FROM public.engagement_slot_values
      WHERE engagement_id = p_engagement_id
        AND slot_key = slot
        AND status = 'active'
        AND confidence IS NOT NULL
        AND confidence < criteria_row.min_confidence
    ) THEN
      low_confidence_slots := array_append(low_confidence_slots, slot);
    END IF;
  END LOOP;

  -- Check required deliverables
  FOREACH template IN ARRAY criteria_row.required_template_keys LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.engagement_deliverables
      WHERE engagement_id = p_engagement_id
        AND template_key = template
        AND status IN ('approved', 'sent', 'partially_signed', 'fully_signed')
    ) THEN
      missing_deliverables := array_append(missing_deliverables, template);
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', cardinality(missing_slots) = 0
          AND cardinality(low_confidence_slots) = 0
          AND cardinality(missing_deliverables) = 0
          AND cardinality(pending_review_slots) = 0,
    'has_criteria', true,
    'from_phase', engagement_row.phase,
    'to_phase', p_to_phase,
    'missing_slot_keys', to_jsonb(missing_slots),
    'low_confidence_slot_keys', to_jsonb(low_confidence_slots),
    'missing_template_keys', to_jsonb(missing_deliverables),
    'pending_review_slot_keys', to_jsonb(pending_review_slots),
    'min_confidence', criteria_row.min_confidence
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ledger_check_phase_exit_criteria FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ledger_check_phase_exit_criteria TO authenticated;

-- ══════════════════════════════════════════════════════════════════════════════
-- ledger_advance_phase
-- Verifies exit criteria (unless p_override = true + p_override_reason given),
-- transitions phase, writes to engagement_phase_transitions, emits event.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.ledger_advance_phase(
  p_engagement_id UUID,
  p_to_phase engagement_phase_enum,
  p_reason TEXT DEFAULT NULL,
  p_actor_id UUID DEFAULT NULL,
  p_override BOOLEAN DEFAULT false,
  p_override_reason TEXT DEFAULT NULL,
  p_automation_account_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  engagement_row public.engagements%ROWTYPE;
  exit_check JSONB;
  v_from_phase engagement_phase_enum;
  v_event_id UUID;
BEGIN
  SELECT * INTO engagement_row FROM public.engagements WHERE id = p_engagement_id;

  IF engagement_row.id IS NULL THEN
    RAISE EXCEPTION 'Engagement % not found', p_engagement_id;
  END IF;

  v_from_phase := engagement_row.phase;

  IF v_from_phase = p_to_phase THEN
    RAISE EXCEPTION 'Engagement is already in phase %', p_to_phase;
  END IF;

  exit_check := public.ledger_check_phase_exit_criteria(p_engagement_id, p_to_phase);

  IF NOT (exit_check->>'ok')::boolean AND NOT p_override THEN
    RAISE EXCEPTION 'Exit criteria not met for transition %→%. Missing slots: %, low-confidence slots: %, missing deliverables: %, pending review: %',
      v_from_phase, p_to_phase,
      exit_check->'missing_slot_keys',
      exit_check->'low_confidence_slot_keys',
      exit_check->'missing_template_keys',
      exit_check->'pending_review_slot_keys';
  END IF;

  IF p_override AND (p_override_reason IS NULL OR length(trim(p_override_reason)) = 0) THEN
    RAISE EXCEPTION 'Override requires a non-empty override reason for audit trail';
  END IF;

  UPDATE public.engagements
  SET phase = p_to_phase
  WHERE id = p_engagement_id;

  INSERT INTO public.engagement_phase_transitions (
    engagement_id,
    from_phase,
    to_phase,
    transitioned_by,
    reason
  ) VALUES (
    p_engagement_id,
    v_from_phase,
    p_to_phase,
    p_actor_id,
    CASE
      WHEN p_override THEN COALESCE(p_reason, '') || ' [OVERRIDE: ' || p_override_reason || ']'
      ELSE p_reason
    END
  );

  v_event_id := public.insert_engagement_event(
    p_engagement_id,
    'engagement_phase_changed',
    jsonb_build_object(
      'fromPhase', v_from_phase,
      'toPhase', p_to_phase,
      'reason', p_reason,
      'exit_check', exit_check,
      'overridden', p_override,
      'override_reason', p_override_reason
    ),
    p_actor_id,
    CASE WHEN p_automation_account_id IS NOT NULL THEN 'ai' ELSE 'user' END,
    p_automation_account_id
  );

  RETURN jsonb_build_object(
    'ok', true,
    'from_phase', v_from_phase,
    'to_phase', p_to_phase,
    'overridden', p_override,
    'exit_check', exit_check,
    'event_id', v_event_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ledger_advance_phase FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ledger_advance_phase TO authenticated;

-- ══════════════════════════════════════════════════════════════════════════════
-- ledger_check_template_readiness
-- Returns per-slot readiness for a template's required_slot_keys.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.ledger_check_template_readiness(
  p_engagement_id UUID,
  p_template_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
STABLE
SET search_path = public
AS $$
DECLARE
  engagement_row public.engagements%ROWTYPE;
  template_row public.engagement_document_templates%ROWTYPE;
  slot_readiness JSONB := '[]'::jsonb;
  slot TEXT;
  value_row public.engagement_slot_values%ROWTYPE;
  missing_count INT := 0;
  ready_count INT := 0;
  pending_count INT := 0;
BEGIN
  SELECT * INTO engagement_row FROM public.engagements WHERE id = p_engagement_id;

  IF engagement_row.id IS NULL THEN
    RAISE EXCEPTION 'Engagement % not found', p_engagement_id;
  END IF;

  SELECT * INTO template_row
  FROM public.engagement_document_templates
  WHERE tenant_id = engagement_row.tenant_id
    AND template_key = p_template_key;

  IF template_row.id IS NULL THEN
    RAISE EXCEPTION 'Template % not found for this tenant', p_template_key;
  END IF;

  FOREACH slot IN ARRAY template_row.required_slot_keys LOOP
    SELECT * INTO value_row
    FROM public.engagement_slot_values
    WHERE engagement_id = p_engagement_id
      AND slot_key = slot
    ORDER BY
      CASE status WHEN 'active' THEN 0 WHEN 'pending_review' THEN 1 ELSE 2 END,
      created_at DESC
    LIMIT 1;

    IF value_row.id IS NULL THEN
      slot_readiness := slot_readiness || jsonb_build_object(
        'slot_key', slot,
        'status', 'missing',
        'required', true
      );
      missing_count := missing_count + 1;
    ELSIF value_row.status = 'active' THEN
      slot_readiness := slot_readiness || jsonb_build_object(
        'slot_key', slot,
        'status', 'ready',
        'required', true,
        'slot_value_id', value_row.id,
        'value_summary', value_row.value_summary,
        'confidence', value_row.confidence
      );
      ready_count := ready_count + 1;
    ELSIF value_row.status = 'pending_review' THEN
      slot_readiness := slot_readiness || jsonb_build_object(
        'slot_key', slot,
        'status', 'awaiting_review',
        'required', true,
        'slot_value_id', value_row.id,
        'value_summary', value_row.value_summary,
        'confidence', value_row.confidence
      );
      pending_count := pending_count + 1;
    ELSE
      slot_readiness := slot_readiness || jsonb_build_object(
        'slot_key', slot,
        'status', 'missing',
        'required', true,
        'last_status', value_row.status
      );
      missing_count := missing_count + 1;
    END IF;
  END LOOP;

  -- Append optional slots (don't block readiness)
  FOREACH slot IN ARRAY template_row.optional_slot_keys LOOP
    SELECT * INTO value_row
    FROM public.engagement_slot_values
    WHERE engagement_id = p_engagement_id
      AND slot_key = slot
      AND status = 'active'
    ORDER BY created_at DESC
    LIMIT 1;

    slot_readiness := slot_readiness || jsonb_build_object(
      'slot_key', slot,
      'status', CASE WHEN value_row.id IS NULL THEN 'missing' ELSE 'ready' END,
      'required', false,
      'slot_value_id', value_row.id,
      'value_summary', value_row.value_summary,
      'confidence', value_row.confidence
    );
  END LOOP;

  RETURN jsonb_build_object(
    'template_key', p_template_key,
    'display_name', template_row.display_name,
    'mode', template_row.mode,
    'applicable_to_current_phase',
      engagement_row.phase = ANY(template_row.applicable_phases)
      OR cardinality(template_row.applicable_phases) = 0,
    'ready', missing_count = 0 AND pending_count = 0,
    'required_total', cardinality(template_row.required_slot_keys),
    'required_ready', ready_count,
    'required_missing', missing_count,
    'required_pending_review', pending_count,
    'slot_readiness', slot_readiness
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ledger_check_template_readiness FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ledger_check_template_readiness TO authenticated;

-- ══════════════════════════════════════════════════════════════════════════════
-- ledger_attach_deliverable
-- Creates a deliverable record linked to a generation run (or created manually).
-- Snapshots the current slot values used as inputs for auditability.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.ledger_attach_deliverable(
  p_engagement_id UUID,
  p_template_key TEXT,
  p_status TEXT DEFAULT 'draft',
  p_document_run_id UUID DEFAULT NULL,
  p_content_url TEXT DEFAULT NULL,
  p_content_hash TEXT DEFAULT NULL,
  p_version_label TEXT DEFAULT NULL,
  p_slot_snapshot_json JSONB DEFAULT '{}'::jsonb,
  p_missing_slot_keys TEXT[] DEFAULT '{}',
  p_override_reason TEXT DEFAULT NULL,
  p_actor_id UUID DEFAULT NULL,
  p_automation_account_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  engagement_tenant_id UUID;
  v_template_id UUID;
  new_deliverable_id UUID;
  v_event_id UUID;
BEGIN
  SELECT tenant_id INTO engagement_tenant_id
  FROM public.engagements WHERE id = p_engagement_id;

  IF engagement_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Engagement % not found', p_engagement_id;
  END IF;

  SELECT id INTO v_template_id
  FROM public.engagement_document_templates
  WHERE tenant_id = engagement_tenant_id AND template_key = p_template_key;

  IF cardinality(p_missing_slot_keys) > 0 AND (p_override_reason IS NULL OR length(trim(p_override_reason)) = 0) THEN
    RAISE EXCEPTION 'Deliverable has missing slots (%) but no override_reason was given', p_missing_slot_keys;
  END IF;

  INSERT INTO public.engagement_deliverables (
    tenant_id,
    engagement_id,
    template_key,
    template_id,
    document_run_id,
    status,
    version_label,
    content_url,
    content_hash,
    slot_snapshot_json,
    missing_slot_keys,
    override_reason,
    requested_by,
    automation_account_id
  ) VALUES (
    engagement_tenant_id,
    p_engagement_id,
    p_template_key,
    v_template_id,
    p_document_run_id,
    p_status,
    p_version_label,
    p_content_url,
    p_content_hash,
    p_slot_snapshot_json,
    p_missing_slot_keys,
    p_override_reason,
    p_actor_id,
    p_automation_account_id
  ) RETURNING id INTO new_deliverable_id;

  v_event_id := public.insert_engagement_event(
    p_engagement_id,
    'ledger_deliverable_attached',
    jsonb_build_object(
      'deliverable_id', new_deliverable_id,
      'template_key', p_template_key,
      'status', p_status,
      'document_run_id', p_document_run_id,
      'version_label', p_version_label,
      'missing_slot_keys', to_jsonb(p_missing_slot_keys),
      'override_reason', p_override_reason
    ),
    p_actor_id,
    CASE WHEN p_automation_account_id IS NOT NULL THEN 'ai' ELSE 'user' END,
    p_automation_account_id
  );

  UPDATE public.engagement_deliverables
  SET event_id = v_event_id
  WHERE id = new_deliverable_id;

  RETURN jsonb_build_object(
    'deliverable_id', new_deliverable_id,
    'event_id', v_event_id,
    'status', p_status
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ledger_attach_deliverable FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ledger_attach_deliverable TO authenticated;

-- ══════════════════════════════════════════════════════════════════════════════
-- ledger_update_deliverable_status
-- Transitions a deliverable's lifecycle status with event attribution.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.ledger_update_deliverable_status(
  p_deliverable_id UUID,
  p_to_status TEXT,
  p_envelope_id TEXT DEFAULT NULL,
  p_signers_json JSONB DEFAULT NULL,
  p_audit_trail_url TEXT DEFAULT NULL,
  p_signed_at TIMESTAMPTZ DEFAULT NULL,
  p_actor_id UUID DEFAULT NULL,
  p_automation_account_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  deliverable_row public.engagement_deliverables%ROWTYPE;
  v_event_id UUID;
BEGIN
  SELECT * INTO deliverable_row FROM public.engagement_deliverables WHERE id = p_deliverable_id;

  IF deliverable_row.id IS NULL THEN
    RAISE EXCEPTION 'Deliverable % not found', p_deliverable_id;
  END IF;

  UPDATE public.engagement_deliverables
  SET status = p_to_status,
      envelope_id = COALESCE(p_envelope_id, envelope_id),
      signers_json = COALESCE(p_signers_json, signers_json),
      audit_trail_url = COALESCE(p_audit_trail_url, audit_trail_url),
      signed_at = COALESCE(p_signed_at, signed_at)
  WHERE id = p_deliverable_id;

  v_event_id := public.insert_engagement_event(
    deliverable_row.engagement_id,
    'ledger_deliverable_status_changed',
    jsonb_build_object(
      'deliverable_id', p_deliverable_id,
      'template_key', deliverable_row.template_key,
      'from_status', deliverable_row.status,
      'to_status', p_to_status,
      'envelope_id', p_envelope_id,
      'signed_at', p_signed_at
    ),
    p_actor_id,
    CASE WHEN p_automation_account_id IS NOT NULL THEN 'ai' ELSE 'user' END,
    p_automation_account_id
  );

  RETURN jsonb_build_object(
    'deliverable_id', p_deliverable_id,
    'from_status', deliverable_row.status,
    'to_status', p_to_status,
    'event_id', v_event_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ledger_update_deliverable_status FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ledger_update_deliverable_status TO authenticated;

-- ══════════════════════════════════════════════════════════════════════════════
-- ledger_get_readable_state
-- Returns the full readable ledger for an engagement: active slot values
-- grouped by display_group, plus pending reviews, plus current stats.
-- Read-only convenience for the Ledger tab.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.ledger_get_readable_state(
  p_engagement_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
STABLE
SET search_path = public
AS $$
DECLARE
  engagement_row public.engagements%ROWTYPE;
  slots_json JSONB;
  pending_json JSONB;
  stats JSONB;
  last_write TIMESTAMPTZ;
  populated_count INT;
  superseded_count INT;
  pending_count INT;
BEGIN
  SELECT * INTO engagement_row FROM public.engagements WHERE id = p_engagement_id;

  IF engagement_row.id IS NULL THEN
    RAISE EXCEPTION 'Engagement % not found', p_engagement_id;
  END IF;

  -- Active slots with their definition metadata (grouped by display_group)
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'slot_key', v.slot_key,
      'slot_value_id', v.id,
      'display_label', d.display_label,
      'display_group', d.display_group,
      'value_json', v.value_json,
      'value_summary', v.value_summary,
      'confidence', v.confidence,
      'source_type', v.source_type,
      'source_ref', v.source_ref,
      'extractor_id', v.extractor_id,
      'extractor_version', v.extractor_version,
      'observation_id', v.observation_id,
      'supersedes_value_id', v.supersedes_value_id,
      'created_at', v.created_at,
      'review_required', v.review_required
    )
    ORDER BY d.display_group NULLS LAST, v.slot_key
  ), '[]'::jsonb)
  INTO slots_json
  FROM public.engagement_slot_values v
  LEFT JOIN public.engagement_slot_definitions d
    ON d.tenant_id = v.tenant_id AND d.slot_key = v.slot_key
  WHERE v.engagement_id = p_engagement_id
    AND v.status = 'active';

  -- Pending review slots
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'slot_key', v.slot_key,
      'slot_value_id', v.id,
      'display_label', d.display_label,
      'value_summary', v.value_summary,
      'confidence', v.confidence,
      'source_type', v.source_type,
      'observation_id', v.observation_id,
      'created_at', v.created_at
    )
    ORDER BY v.created_at DESC
  ), '[]'::jsonb)
  INTO pending_json
  FROM public.engagement_slot_values v
  LEFT JOIN public.engagement_slot_definitions d
    ON d.tenant_id = v.tenant_id AND d.slot_key = v.slot_key
  WHERE v.engagement_id = p_engagement_id
    AND v.status = 'pending_review';

  -- Stats
  SELECT
    COUNT(*) FILTER (WHERE status = 'active'),
    COUNT(*) FILTER (WHERE status = 'superseded'),
    COUNT(*) FILTER (WHERE status = 'pending_review'),
    MAX(created_at)
  INTO populated_count, superseded_count, pending_count, last_write
  FROM public.engagement_slot_values
  WHERE engagement_id = p_engagement_id;

  stats := jsonb_build_object(
    'slots_populated', populated_count,
    'slots_superseded', superseded_count,
    'slots_pending_review', pending_count,
    'last_write_at', last_write
  );

  RETURN jsonb_build_object(
    'engagement_id', p_engagement_id,
    'phase', engagement_row.phase,
    'slots', slots_json,
    'pending_reviews', pending_json,
    'stats', stats
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ledger_get_readable_state FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ledger_get_readable_state TO authenticated;
