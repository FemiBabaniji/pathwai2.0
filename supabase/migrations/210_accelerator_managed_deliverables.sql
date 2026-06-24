-- First-class managed-object deliverables emitted from approved runtime proposals.

CREATE TABLE IF NOT EXISTS public.accelerator_deliverables (
  deliverable_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  managed_object_id TEXT NOT NULL REFERENCES public.accelerator_managed_objects(managed_object_id) ON DELETE CASCADE,
  proposal_id TEXT NOT NULL REFERENCES public.accelerator_managed_object_runtime_proposals(proposal_id) ON DELETE CASCADE,
  current_version_id TEXT,
  deliverable_kind TEXT NOT NULL,
  lifecycle_state TEXT NOT NULL CHECK (lifecycle_state IN ('draft', 'reviewed', 'approved', 'delivered', 'revision_requested', 'superseded', 'archived')),
  title TEXT NOT NULL,
  artifact_ref TEXT NOT NULL,
  source_refs_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(source_refs_json) = 'array'),
  primitive_run_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(primitive_run_ids_json) = 'array'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  delivered_at TIMESTAMPTZ,
  UNIQUE (proposal_id)
);

CREATE TABLE IF NOT EXISTS public.accelerator_deliverable_versions (
  version_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  deliverable_id TEXT NOT NULL REFERENCES public.accelerator_deliverables(deliverable_id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL CHECK (version_number > 0),
  status TEXT NOT NULL CHECK (status IN ('draft', 'reviewed', 'approved', 'delivered', 'revision_requested', 'superseded', 'archived')),
  content_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(content_json) = 'object'),
  source_refs_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(source_refs_json) = 'array'),
  primitive_run_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(primitive_run_ids_json) = 'array'),
  artifact_ref TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (deliverable_id, version_number)
);

CREATE TABLE IF NOT EXISTS public.accelerator_deliverable_reviews (
  review_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  deliverable_id TEXT NOT NULL REFERENCES public.accelerator_deliverables(deliverable_id) ON DELETE CASCADE,
  version_id TEXT NOT NULL REFERENCES public.accelerator_deliverable_versions(version_id) ON DELETE CASCADE,
  reviewer_actor_id TEXT NOT NULL,
  review_decision TEXT NOT NULL CHECK (review_decision IN ('approved', 'rejected', 'revision_requested')),
  review_receipt_id TEXT NOT NULL,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT
);

CREATE TABLE IF NOT EXISTS public.accelerator_deliverable_emission_receipts (
  receipt_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  deliverable_id TEXT NOT NULL REFERENCES public.accelerator_deliverables(deliverable_id) ON DELETE CASCADE,
  version_id TEXT NOT NULL REFERENCES public.accelerator_deliverable_versions(version_id) ON DELETE CASCADE,
  runtime_execution_id TEXT NOT NULL REFERENCES public.accelerator_managed_object_runtime_executions(execution_id) ON DELETE CASCADE,
  managed_object_receipt_id TEXT NOT NULL REFERENCES public.accelerator_managed_object_receipts(receipt_id) ON DELETE CASCADE,
  delivery_status TEXT NOT NULL CHECK (delivery_status IN ('emitted', 'delivered', 'blocked')),
  artifact_ref TEXT NOT NULL,
  delivery_target_ref TEXT NOT NULL,
  lineage_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(lineage_json) = 'object'),
  emitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  delivered_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS accelerator_deliverables_tenant_state_idx
  ON public.accelerator_deliverables (tenant_id, lifecycle_state, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_deliverable_receipts_tenant_status_idx
  ON public.accelerator_deliverable_emission_receipts (tenant_id, delivery_status, emitted_at DESC);

CREATE OR REPLACE FUNCTION public.execute_accelerator_managed_object_runtime_proposal(
  p_tenant_id TEXT,
  p_proposal_id TEXT,
  p_execution_id TEXT,
  p_execution_kind TEXT,
  p_temporal_workflow_id TEXT,
  p_input_hash TEXT,
  p_output_hash TEXT,
  p_emission_json JSONB,
  p_receipt_id TEXT,
  p_executed_at TIMESTAMPTZ
) RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_proposal public.accelerator_managed_object_runtime_proposals%ROWTYPE;
  v_session public.accelerator_tool_sessions%ROWTYPE;
  v_output public.accelerator_tool_session_outputs%ROWTYPE;
  v_object public.accelerator_managed_objects%ROWTYPE;
  v_existing_execution public.accelerator_managed_object_runtime_executions%ROWTYPE;
  v_review JSONB;
  v_deliverable JSONB;
  v_proposal_primitive_run_ids JSONB;
  v_deliverable_primitive_run_ids JSONB;
  v_primitive_run_count INTEGER;
  v_inserted_count INTEGER;
  v_expected_execution_kind TEXT;
  v_expected_deliverable_id TEXT;
  v_expected_version_id TEXT;
  v_expected_review_id TEXT;
  v_expected_delivery_receipt_id TEXT;
  v_expected_artifact_ref TEXT;
  v_expected_execution_id TEXT;
  v_runtime_execution_id TEXT;
  v_expected_deliverable_kind TEXT := 'bfn_founder_member_profile_summary';
  v_expected_deliverable_title TEXT;
  v_expected_deliverable_content JSONB;
  v_expected_deliverable_source_refs JSONB;
  v_expected_deliverable_json JSONB;
  v_expected_delivery_target_ref TEXT := 'tenant_operations_console';
  v_expected_reviewer_actor_id TEXT;
  v_expected_review_note TEXT;
  v_expected_emission_json JSONB;
  v_expected_input_hash TEXT;
  v_expected_output_hash TEXT;
  v_expected_runtime_receipt_id TEXT;
BEGIN
  IF p_execution_kind NOT IN ('deliverable', 'questionnaire', 'portal_update', 'writeback') THEN
    RAISE EXCEPTION 'Unsupported runtime proposal execution kind: %', p_execution_kind;
  END IF;

  SELECT *
    INTO v_proposal
    FROM public.accelerator_managed_object_runtime_proposals
    WHERE tenant_id = p_tenant_id
      AND proposal_id = p_proposal_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Runtime proposal % was not found for execution.', p_proposal_id;
  END IF;

  IF v_proposal.status <> 'approved' THEN
    RAISE EXCEPTION 'Runtime proposal % must be approved before execution; current status is %.', p_proposal_id, v_proposal.status;
  END IF;

  v_review := v_proposal.lineage_json -> 'productionConsoleReview';
  IF COALESCE(v_review ->> 'runtimeDecision', '') <> 'approved' THEN
    RAISE EXCEPTION 'Runtime proposal % is missing an approved Production Console review receipt.', p_proposal_id;
  END IF;
  v_expected_execution_kind := CASE v_proposal.proposal_kind
    WHEN 'deliverable_request' THEN 'deliverable'
    WHEN 'source_attachment' THEN 'portal_update'
    ELSE COALESCE(v_review ->> 'executionKind', 'portal_update')
  END;
  IF v_expected_execution_kind NOT IN ('deliverable', 'questionnaire', 'portal_update', 'writeback') THEN
    RAISE EXCEPTION 'Runtime proposal % has unsupported approved execution kind: %.', p_proposal_id, v_expected_execution_kind;
  END IF;
  IF p_execution_kind <> v_expected_execution_kind THEN
    RAISE EXCEPTION 'Runtime proposal % must execute as %, not %.', p_proposal_id, v_expected_execution_kind, p_execution_kind;
  END IF;
  v_expected_execution_id := 'runtime_execution_' || md5(v_proposal.tenant_id || ':' || v_proposal.proposal_id || ':' || v_proposal.output_id || ':' || v_expected_execution_kind);
  IF p_execution_id <> v_expected_execution_id THEN
    RAISE EXCEPTION 'Runtime proposal % execution id must match derived proposal execution id.', p_proposal_id;
  END IF;

  SELECT *
    INTO v_session
    FROM public.accelerator_tool_sessions
    WHERE tenant_id = p_tenant_id
      AND session_id = v_proposal.session_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tool session % was not found for runtime proposal execution.', v_proposal.session_id;
  END IF;

  IF v_session.status <> 'output_received' THEN
    RAISE EXCEPTION 'Runtime proposal execution requires an output-received tool session; current status is %.', v_session.status;
  END IF;

  SELECT *
    INTO v_output
    FROM public.accelerator_tool_session_outputs
    WHERE tenant_id = p_tenant_id
      AND output_id = v_proposal.output_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tool output % was not found for runtime proposal execution.', v_proposal.output_id;
  END IF;

  SELECT *
    INTO v_object
    FROM public.accelerator_managed_objects
    WHERE tenant_id = p_tenant_id
      AND managed_object_id = v_proposal.managed_object_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Managed object % was not found for runtime proposal execution.', v_proposal.managed_object_id;
  END IF;

  IF v_output.session_id <> v_session.session_id THEN
    RAISE EXCEPTION 'Runtime proposal execution output is not bound to the recorded tool session.';
  END IF;

  IF v_object.tenant_uuid <> v_proposal.tenant_uuid
    OR v_session.tenant_uuid <> v_proposal.tenant_uuid
    OR v_output.tenant_uuid <> v_proposal.tenant_uuid THEN
    RAISE EXCEPTION 'Runtime proposal execution tenant lineage is inconsistent.';
  END IF;
  IF COALESCE(p_emission_json ->> 'schema', '') <> 'coarray.runtime_proposal_emission'
    OR COALESCE(p_emission_json ->> 'version', '') <> '1'
    OR COALESCE(p_emission_json ->> 'executionId', '') <> v_expected_execution_id
    OR COALESCE(p_emission_json ->> 'executionKind', '') <> v_expected_execution_kind
    OR COALESCE(p_emission_json ->> 'proposalId', '') <> v_proposal.proposal_id
    OR COALESCE(p_emission_json ->> 'managedObjectId', '') <> v_proposal.managed_object_id
    OR COALESCE(p_emission_json ->> 'memberId', '') <> v_object.member_id
    OR COALESCE(p_emission_json ->> 'sessionId', '') <> v_session.session_id
    OR COALESCE(p_emission_json ->> 'outputId', '') <> v_output.output_id
    OR COALESCE(p_emission_json ->> 'approvedReviewReceiptId', '') <> COALESCE(v_review ->> 'receiptId', '')
    OR COALESCE(p_emission_json ->> 'requestedAction', '') <> v_proposal.requested_action
    OR COALESCE(p_emission_json ->> 'targetState', '') <> v_proposal.target_state
    OR COALESCE(p_emission_json ->> 'temporalWorkflowId', '') <> p_temporal_workflow_id
    OR COALESCE(p_emission_json ->> 'toolId', '') <> v_session.tool_id
    OR COALESCE(p_emission_json -> 'output', '{}'::jsonb) <> v_output.output_json THEN
    RAISE EXCEPTION 'Runtime proposal emission root lineage must match locked proposal, session, output, review, and execution records.';
  END IF;

  IF p_execution_kind = 'deliverable' THEN
    v_deliverable := p_emission_json -> 'deliverable';
    v_proposal_primitive_run_ids := COALESCE(v_proposal.lineage_json -> 'primitiveRunIds', '[]'::jsonb);
    v_deliverable_primitive_run_ids := COALESCE(v_deliverable -> 'primitiveRunIds', '[]'::jsonb);
    v_expected_deliverable_id := 'deliverable_' || md5(v_proposal.tenant_id || ':' || v_proposal.proposal_id || ':' || v_expected_execution_id);
    v_expected_version_id := 'deliverable_version_' || md5(v_expected_deliverable_id || ':1');
    v_expected_review_id := 'deliverable_review_' || md5(v_expected_version_id || ':' || COALESCE(v_review ->> 'receiptId', ''));
    v_expected_delivery_receipt_id := 'deliverable_receipt_' || md5(v_expected_deliverable_id || ':' || v_expected_version_id || ':' || v_expected_execution_id);
    v_expected_artifact_ref := 'coarray://artifacts/' || v_proposal.tenant_id || '/deliverables/' || v_expected_deliverable_id || '/v1.json';
    v_expected_deliverable_title := COALESCE(
      NULLIF(BTRIM(COALESCE(v_output.output_json ->> 'title', '')), ''),
      NULLIF(BTRIM(COALESCE(v_output.output_json ->> 'summaryTitle', '')), ''),
      'BFN founder/member profile deliverable for ' || v_object.member_id
    );
    v_expected_deliverable_content := jsonb_strip_nulls(jsonb_build_object(
      'memberId', v_object.member_id,
      'summaryDraft', NULLIF(BTRIM(COALESCE(v_output.output_json ->> 'summaryDraft', '')), ''),
      'title', v_expected_deliverable_title
    ));
    v_expected_reviewer_actor_id := NULLIF(BTRIM(COALESCE(v_review ->> 'reviewerActorId', '')), '');
    v_expected_review_note := NULLIF(BTRIM(COALESCE(v_review ->> 'reviewNote', '')), '');

    SELECT COALESCE(jsonb_agg(to_jsonb(dedup.ref) ORDER BY dedup.first_ordinal), '[]'::jsonb)
      INTO v_expected_deliverable_source_refs
      FROM (
        SELECT raw_refs.ref, MIN(raw_refs.ordinal) AS first_ordinal
        FROM (
          SELECT object_ref.value #>> '{}' AS ref, object_ref.ordinality::INTEGER AS ordinal
          FROM jsonb_array_elements(COALESCE(v_object.source_refs_json, '[]'::jsonb)) WITH ORDINALITY AS object_ref(value, ordinality)
          WHERE jsonb_typeof(object_ref.value) = 'string'
          UNION ALL
          SELECT output_ref.value #>> '{}' AS ref, (1000000 + output_ref.ordinality)::INTEGER AS ordinal
          FROM jsonb_array_elements(COALESCE(v_output.source_refs_json, '[]'::jsonb)) WITH ORDINALITY AS output_ref(value, ordinality)
          WHERE jsonb_typeof(output_ref.value) = 'string'
          UNION ALL
          SELECT 'tool_output:' || v_output.output_id AS ref, 2000000 AS ordinal
          UNION ALL
          SELECT 'managed_object_receipt:' || v_output.receipt_id AS ref, 2000001 AS ordinal
          WHERE v_output.receipt_id IS NOT NULL
        ) raw_refs
        WHERE BTRIM(COALESCE(raw_refs.ref, '')) <> ''
        GROUP BY raw_refs.ref
      ) dedup;

    v_expected_deliverable_json := jsonb_strip_nulls(jsonb_build_object(
      'artifactRef', v_expected_artifact_ref,
      'content', v_expected_deliverable_content,
      'deliverableId', v_expected_deliverable_id,
      'deliverableKind', v_expected_deliverable_kind,
      'deliveryReceiptId', v_expected_delivery_receipt_id,
      'deliveryTargetRef', v_expected_delivery_target_ref,
      'primitiveRunIds', v_proposal_primitive_run_ids,
      'reviewId', v_expected_review_id,
      'reviewNote', v_expected_review_note,
      'reviewReceiptId', COALESCE(v_review ->> 'receiptId', ''),
      'reviewerActorId', v_expected_reviewer_actor_id,
      'sourceRefs', v_expected_deliverable_source_refs,
      'title', v_expected_deliverable_title,
      'versionId', v_expected_version_id
    ));

    IF jsonb_typeof(v_deliverable) <> 'object'
      OR COALESCE(v_deliverable ->> 'deliverableId', '') <> v_expected_deliverable_id
      OR COALESCE(v_deliverable ->> 'versionId', '') <> v_expected_version_id
      OR COALESCE(v_deliverable ->> 'reviewId', '') <> v_expected_review_id
      OR COALESCE(v_deliverable ->> 'deliveryReceiptId', '') <> v_expected_delivery_receipt_id
      OR COALESCE(v_deliverable ->> 'artifactRef', '') <> v_expected_artifact_ref THEN
      RAISE EXCEPTION 'Deliverable execution ids must match derived runtime proposal ids.';
    END IF;
    IF jsonb_typeof(v_expected_deliverable_source_refs) <> 'array'
      OR jsonb_array_length(v_expected_deliverable_source_refs) < 1
      OR COALESCE(v_deliverable -> 'sourceRefs', '[]'::jsonb) <> v_expected_deliverable_source_refs THEN
      RAISE EXCEPTION 'Deliverable execution source refs must match locked managed-object and tool-output lineage.';
    END IF;
    IF jsonb_typeof(v_proposal_primitive_run_ids) <> 'array'
      OR jsonb_array_length(v_proposal_primitive_run_ids) < 1 THEN
      RAISE EXCEPTION 'Deliverable execution requires approved proposal primitive run lineage.';
    END IF;
    IF EXISTS (
      SELECT 1
      FROM jsonb_array_elements(v_proposal_primitive_run_ids) AS primitive(value)
      WHERE jsonb_typeof(primitive.value) <> 'string'
        OR COALESCE(primitive.value #>> '{}', '') = ''
    ) THEN
      RAISE EXCEPTION 'Deliverable execution proposal primitive run lineage must contain only non-empty run ids.';
    END IF;
    IF jsonb_typeof(v_deliverable_primitive_run_ids) <> 'array'
      OR jsonb_array_length(v_deliverable_primitive_run_ids) < 1 THEN
      RAISE EXCEPTION 'Deliverable execution requires emitted primitive run lineage.';
    END IF;
    IF v_deliverable_primitive_run_ids <> v_proposal_primitive_run_ids THEN
      RAISE EXCEPTION 'Deliverable execution primitive run lineage must exactly match the approved runtime proposal.';
    END IF;
    IF COALESCE(v_review ->> 'receiptId', '') = ''
      OR v_expected_reviewer_actor_id IS NULL
      OR COALESCE(v_deliverable ->> 'reviewReceiptId', '') <> COALESCE(v_review ->> 'receiptId', '')
      OR COALESCE(v_deliverable ->> 'reviewerActorId', '') <> v_expected_reviewer_actor_id THEN
      RAISE EXCEPTION 'Deliverable execution requires matching operator approval receipt and reviewer actor.';
    END IF;
    IF v_deliverable <> v_expected_deliverable_json THEN
      RAISE EXCEPTION 'Deliverable execution payload must match locked output, review, lineage, and derived artifact facts.';
    END IF;
    PERFORM 1
      FROM public.accelerator_managed_object_runs managed_run
      WHERE managed_run.tenant_id = p_tenant_id
        AND managed_run.managed_object_id = v_proposal.managed_object_id
        AND managed_run.status = 'completed'
        AND managed_run.primitive_run_id IN (
          SELECT primitive_id
          FROM jsonb_array_elements_text(v_proposal_primitive_run_ids) AS primitive(primitive_id)
        )
      FOR UPDATE;
    GET DIAGNOSTICS v_primitive_run_count = ROW_COUNT;

    IF v_primitive_run_count <> jsonb_array_length(v_proposal_primitive_run_ids) THEN
      RAISE EXCEPTION 'Deliverable execution primitive run lineage must reference completed runs for the approved managed object.';
    END IF;
  END IF;

  v_expected_emission_json := jsonb_strip_nulls(jsonb_build_object(
    'schema', 'coarray.runtime_proposal_emission',
    'version', 1,
    'approvedReviewReceiptId', COALESCE(v_review ->> 'receiptId', ''),
    'deliverable', v_expected_deliverable_json,
    'executionId', v_expected_execution_id,
    'executionKind', v_expected_execution_kind,
    'managedObjectId', v_proposal.managed_object_id,
    'memberId', v_object.member_id,
    'output', v_output.output_json,
    'outputId', v_output.output_id,
    'proposalId', v_proposal.proposal_id,
    'requestedAction', v_proposal.requested_action,
    'sessionId', v_session.session_id,
    'targetState', v_proposal.target_state,
    'temporalWorkflowId', p_temporal_workflow_id,
    'toolId', v_session.tool_id
  ));

  IF p_emission_json <> v_expected_emission_json THEN
    RAISE EXCEPTION 'Runtime proposal emission JSON must exactly match DB-derived proposal, output, review, execution, and deliverable facts.';
  END IF;

  v_expected_input_hash := 'runtime_input_' || md5(
    v_proposal.tenant_id || ':' ||
    v_proposal.proposal_id || ':' ||
    v_session.session_id || ':' ||
    v_output.output_id || ':' ||
    v_expected_execution_kind
  );
  v_expected_output_hash := 'runtime_output_' || md5(
    v_expected_execution_id || ':' ||
    v_output.output_id || ':' ||
    v_output.output_hash || ':' ||
    COALESCE(v_review ->> 'receiptId', '') || ':' ||
    v_expected_execution_kind
  );
  v_expected_runtime_receipt_id := 'managed_object_receipt_' || md5(
    v_expected_execution_id || ':' ||
    v_expected_output_hash || ':' ||
    v_proposal.proposal_id || ':emitted'
  );

  IF p_input_hash <> v_expected_input_hash
    OR p_output_hash <> v_expected_output_hash THEN
    RAISE EXCEPTION 'Runtime proposal execution hashes must match DB-derived proposal and emission evidence.';
  END IF;
  IF p_receipt_id <> v_expected_runtime_receipt_id THEN
    RAISE EXCEPTION 'Runtime proposal execution receipt id must match DB-derived execution evidence.';
  END IF;

  SELECT *
    INTO v_existing_execution
    FROM public.accelerator_managed_object_runtime_executions
    WHERE tenant_id = p_tenant_id
      AND proposal_id = v_proposal.proposal_id
    FOR UPDATE;

  IF FOUND THEN
    IF v_existing_execution.status <> 'emitted' THEN
      RAISE EXCEPTION 'Runtime proposal % already has a non-emitted execution record and cannot be overwritten.', p_proposal_id;
    END IF;
    IF v_existing_execution.execution_kind <> p_execution_kind THEN
      RAISE EXCEPTION 'Runtime proposal % was already emitted as %, not %.', p_proposal_id, v_existing_execution.execution_kind, p_execution_kind;
    END IF;

    RETURN jsonb_build_object(
      'executionId', v_existing_execution.execution_id,
      'executionKind', v_existing_execution.execution_kind,
      'proposalId', v_existing_execution.proposal_id,
      'receiptId', v_existing_execution.receipt_id,
      'status', v_existing_execution.status
    );
  END IF;

  INSERT INTO public.accelerator_managed_object_receipts (
    receipt_id,
    tenant_id,
    tenant_uuid,
    managed_object_id,
    receipt_kind,
    input_hash,
    output_hash,
    source_refs_json,
    lineage_json,
    runtime_decision,
    created_at
  ) VALUES (
    v_expected_runtime_receipt_id,
    v_proposal.tenant_id,
    v_proposal.tenant_uuid,
    v_proposal.managed_object_id,
    'runtime_proposal_execution',
    v_expected_input_hash,
    v_expected_output_hash,
    CASE
      WHEN p_execution_kind = 'deliverable' THEN v_expected_deliverable_source_refs
      ELSE COALESCE(v_object.source_refs_json, '[]'::jsonb) || COALESCE(v_output.source_refs_json, '[]'::jsonb)
    END,
    v_expected_emission_json,
    'emitted',
    p_executed_at
  )
  ON CONFLICT (receipt_id) DO NOTHING;
  GET DIAGNOSTICS v_inserted_count = ROW_COUNT;
  IF v_inserted_count <> 1 THEN
    RAISE EXCEPTION 'Runtime proposal execution receipt id already exists: %.', p_receipt_id;
  END IF;

  INSERT INTO public.accelerator_managed_object_runtime_executions (
    execution_id,
    tenant_id,
    tenant_uuid,
    proposal_id,
    managed_object_id,
    session_id,
    output_id,
    execution_kind,
    status,
    temporal_workflow_id,
    input_hash,
    output_hash,
    emission_json,
    receipt_id,
    executed_at
  ) VALUES (
    p_execution_id,
    v_proposal.tenant_id,
    v_proposal.tenant_uuid,
    v_proposal.proposal_id,
    v_proposal.managed_object_id,
    v_proposal.session_id,
    v_proposal.output_id,
    p_execution_kind,
    'emitted',
    p_temporal_workflow_id,
    v_expected_input_hash,
    v_expected_output_hash,
    v_expected_emission_json,
    v_expected_runtime_receipt_id,
    p_executed_at
  )
  ON CONFLICT (proposal_id) DO NOTHING
  RETURNING execution_id INTO v_runtime_execution_id;

  IF v_runtime_execution_id IS NULL THEN
    SELECT *
      INTO v_existing_execution
      FROM public.accelerator_managed_object_runtime_executions
      WHERE tenant_id = p_tenant_id
        AND proposal_id = v_proposal.proposal_id
      FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Runtime proposal % execution insert conflicted without an existing execution.', p_proposal_id;
    END IF;

    RETURN jsonb_build_object(
      'executionId', v_existing_execution.execution_id,
      'executionKind', v_existing_execution.execution_kind,
      'proposalId', v_existing_execution.proposal_id,
      'receiptId', v_existing_execution.receipt_id,
      'status', v_existing_execution.status
    );
  END IF;

  IF p_execution_kind = 'deliverable' THEN
    INSERT INTO public.accelerator_deliverables (
      deliverable_id,
      tenant_id,
      tenant_uuid,
      managed_object_id,
      proposal_id,
      current_version_id,
      deliverable_kind,
      lifecycle_state,
      title,
      artifact_ref,
      source_refs_json,
      primitive_run_ids_json,
      created_at,
      updated_at,
      delivered_at
    ) VALUES (
      v_expected_deliverable_id,
      v_proposal.tenant_id,
      v_proposal.tenant_uuid,
      v_proposal.managed_object_id,
      v_proposal.proposal_id,
      v_expected_version_id,
      v_expected_deliverable_kind,
      'delivered',
      v_expected_deliverable_title,
      v_expected_artifact_ref,
      v_expected_deliverable_source_refs,
      v_proposal_primitive_run_ids,
      p_executed_at,
      p_executed_at,
      p_executed_at
    )
    ON CONFLICT (deliverable_id) DO NOTHING;
    GET DIAGNOSTICS v_inserted_count = ROW_COUNT;
    IF v_inserted_count <> 1 THEN
      RAISE EXCEPTION 'Derived deliverable id already exists: %.', v_expected_deliverable_id;
    END IF;

    INSERT INTO public.accelerator_deliverable_versions (
      version_id,
      tenant_id,
      tenant_uuid,
      deliverable_id,
      version_number,
      status,
      content_json,
      source_refs_json,
      primitive_run_ids_json,
      artifact_ref,
      created_at
    ) VALUES (
      v_expected_version_id,
      v_proposal.tenant_id,
      v_proposal.tenant_uuid,
      v_expected_deliverable_id,
      1,
      'approved',
      v_expected_deliverable_content,
      v_expected_deliverable_source_refs,
      v_proposal_primitive_run_ids,
      v_expected_artifact_ref,
      p_executed_at
    )
    ON CONFLICT (version_id) DO NOTHING;
    GET DIAGNOSTICS v_inserted_count = ROW_COUNT;
    IF v_inserted_count <> 1 THEN
      RAISE EXCEPTION 'Derived deliverable version id already exists: %.', v_expected_version_id;
    END IF;

    INSERT INTO public.accelerator_deliverable_reviews (
      review_id,
      tenant_id,
      tenant_uuid,
      deliverable_id,
      version_id,
      reviewer_actor_id,
      review_decision,
      review_receipt_id,
      reviewed_at,
      notes
    ) VALUES (
      v_expected_review_id,
      v_proposal.tenant_id,
      v_proposal.tenant_uuid,
      v_expected_deliverable_id,
      v_expected_version_id,
      v_expected_reviewer_actor_id,
      'approved',
      v_review ->> 'receiptId',
      p_executed_at,
      v_expected_review_note
    )
    ON CONFLICT (review_id) DO NOTHING;
    GET DIAGNOSTICS v_inserted_count = ROW_COUNT;
    IF v_inserted_count <> 1 THEN
      RAISE EXCEPTION 'Derived deliverable review id already exists: %.', v_expected_review_id;
    END IF;

    INSERT INTO public.accelerator_deliverable_emission_receipts (
      receipt_id,
      tenant_id,
      tenant_uuid,
      deliverable_id,
      version_id,
      runtime_execution_id,
      managed_object_receipt_id,
      delivery_status,
      artifact_ref,
      delivery_target_ref,
      lineage_json,
      emitted_at,
      delivered_at
    ) VALUES (
      v_expected_delivery_receipt_id,
      v_proposal.tenant_id,
      v_proposal.tenant_uuid,
      v_expected_deliverable_id,
      v_expected_version_id,
      v_runtime_execution_id,
      v_expected_runtime_receipt_id,
      'delivered',
      v_expected_artifact_ref,
      v_expected_delivery_target_ref,
      v_expected_emission_json,
      p_executed_at,
      p_executed_at
    )
    ON CONFLICT (receipt_id) DO NOTHING;
    GET DIAGNOSTICS v_inserted_count = ROW_COUNT;
    IF v_inserted_count <> 1 THEN
      RAISE EXCEPTION 'Derived deliverable delivery receipt id already exists: %.', v_expected_delivery_receipt_id;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'executionId', v_runtime_execution_id,
    'executionKind', p_execution_kind,
    'proposalId', p_proposal_id,
    'receiptId', v_expected_runtime_receipt_id,
    'status', 'emitted'
  );
END;
$$;

ALTER TABLE public.accelerator_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_deliverable_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_deliverable_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_deliverable_emission_receipts ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_deliverables FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_deliverable_versions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_deliverable_reviews FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_deliverable_emission_receipts FROM anon, authenticated;
