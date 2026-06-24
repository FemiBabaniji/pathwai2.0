-- Managed object runtime repair for remotes that already recorded migration 208
-- before the runtime proposal spine landed in that file. Keep this migration
-- idempotent: new databases apply 208 first, then safely replay this repair.

CREATE TABLE IF NOT EXISTS public.accelerator_synthetic_demo_cohorts (
  cohort_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  cohort_name TEXT NOT NULL,
  member_count INTEGER NOT NULL CHECK (member_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_managed_objects (
  managed_object_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL,
  cohort_id TEXT,
  archetype_id TEXT NOT NULL,
  object_class TEXT NOT NULL,
  current_state TEXT NOT NULL,
  lifecycle_version INTEGER NOT NULL,
  canonical_fields_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(canonical_fields_json) = 'object'),
  derived_fields_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(derived_fields_json) = 'object'),
  source_refs_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(source_refs_json) = 'array'),
  questionnaire_refs_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(questionnaire_refs_json) = 'array'),
  missing_fields_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(missing_fields_json) = 'array'),
  allowed_actions_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(allowed_actions_json) = 'array'),
  policy_gates_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(policy_gates_json) = 'array'),
  review_required BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, archetype_id, member_id)
);

CREATE TABLE IF NOT EXISTS public.accelerator_managed_object_state_transitions (
  transition_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  managed_object_id TEXT NOT NULL REFERENCES public.accelerator_managed_objects(managed_object_id) ON DELETE CASCADE,
  from_state TEXT,
  to_state TEXT NOT NULL,
  action TEXT NOT NULL,
  source_ref TEXT,
  temporal_workflow_id TEXT,
  primitive_run_id TEXT,
  policy_decision_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(policy_decision_json) = 'object'),
  receipt_id TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_managed_object_runs (
  run_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  managed_object_id TEXT NOT NULL REFERENCES public.accelerator_managed_objects(managed_object_id) ON DELETE CASCADE,
  temporal_workflow_id TEXT,
  action TEXT NOT NULL,
  from_state TEXT NOT NULL,
  target_state TEXT NOT NULL,
  primitive_run_id TEXT NOT NULL,
  input_hash TEXT NOT NULL,
  output_hash TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('recorded', 'completed', 'failed')),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  failure_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(failure_json) = 'object')
);

CREATE TABLE IF NOT EXISTS public.accelerator_managed_object_activity_records (
  activity_id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES public.accelerator_managed_object_runs(run_id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  managed_object_id TEXT NOT NULL REFERENCES public.accelerator_managed_objects(managed_object_id) ON DELETE CASCADE,
  activity_name TEXT NOT NULL,
  temporal_workflow_id TEXT,
  input_hash TEXT NOT NULL,
  output_hash TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('succeeded', 'failed')),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_managed_object_receipts (
  receipt_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  managed_object_id TEXT NOT NULL REFERENCES public.accelerator_managed_objects(managed_object_id) ON DELETE CASCADE,
  receipt_kind TEXT NOT NULL,
  input_hash TEXT NOT NULL,
  output_hash TEXT NOT NULL,
  source_refs_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(source_refs_json) = 'array'),
  lineage_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(lineage_json) = 'object'),
  runtime_decision TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_tenant_context_packets (
  packet_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  scope_kind TEXT NOT NULL CHECK (scope_kind IN ('member', 'cohort', 'community')),
  scope_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  packet_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(packet_json) = 'object'),
  source_refs_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(source_refs_json) = 'array'),
  visibility_policy_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(visibility_policy_json) = 'object'),
  freshness_state TEXT NOT NULL CHECK (freshness_state IN ('fresh', 'stale', 'missing_context')),
  redaction_policy TEXT NOT NULL,
  allowed_actions_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(allowed_actions_json) = 'array'),
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, scope_kind, scope_id, version)
);

CREATE TABLE IF NOT EXISTS public.accelerator_tool_connections (
  connection_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  tool_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  auth_mode TEXT NOT NULL,
  credential_ref TEXT NOT NULL,
  mcp_server_url TEXT NOT NULL,
  capability_grant_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(capability_grant_ids_json) = 'array'),
  health_status TEXT NOT NULL CHECK (health_status IN ('connected', 'needs_reauth', 'degraded', 'callback_failed', 'revoked')),
  last_successful_call_at TIMESTAMPTZ,
  last_callback_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, tool_id)
);

CREATE TABLE IF NOT EXISTS public.accelerator_tool_capability_grants (
  grant_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL,
  tool_id TEXT NOT NULL,
  capability_scopes_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(capability_scopes_json) = 'array'),
  resource_filters_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(resource_filters_json) = 'object'),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_mcp_audit_receipts (
  receipt_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL,
  tool_id TEXT NOT NULL,
  grant_id TEXT NOT NULL,
  capability_scope TEXT NOT NULL,
  resource_accessed TEXT NOT NULL,
  input_hash TEXT NOT NULL,
  output_hash TEXT NOT NULL,
  source_refs_used_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(source_refs_used_json) = 'array'),
  action_requested TEXT,
  runtime_decision TEXT NOT NULL CHECK (runtime_decision IN ('allowed', 'denied')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_tool_sessions (
  session_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL,
  tool_id TEXT NOT NULL,
  grant_id TEXT NOT NULL REFERENCES public.accelerator_tool_capability_grants(grant_id) ON DELETE RESTRICT,
  scope_kind TEXT NOT NULL CHECK (scope_kind IN ('member', 'cohort', 'community')),
  scope_id TEXT NOT NULL,
  selected_context_packet_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(selected_context_packet_ids_json) = 'array'),
  status TEXT NOT NULL CHECK (status IN ('running', 'output_received', 'proposal_pending', 'ended', 'failed')),
  returned_output_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(returned_output_ids_json) = 'array'),
  receipt_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(receipt_ids_json) = 'array'),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.accelerator_tool_session_outputs (
  output_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL REFERENCES public.accelerator_tool_sessions(session_id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL,
  tool_id TEXT NOT NULL,
  output_kind TEXT NOT NULL CHECK (output_kind IN ('proposal', 'deliverable_request', 'source_attachment')),
  output_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(output_json) = 'object'),
  source_refs_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(source_refs_json) = 'array'),
  input_hash TEXT NOT NULL,
  output_hash TEXT NOT NULL,
  receipt_id TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_managed_object_runtime_proposals (
  proposal_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  managed_object_id TEXT NOT NULL REFERENCES public.accelerator_managed_objects(managed_object_id) ON DELETE CASCADE,
  session_id TEXT NOT NULL REFERENCES public.accelerator_tool_sessions(session_id) ON DELETE CASCADE,
  output_id TEXT NOT NULL REFERENCES public.accelerator_tool_session_outputs(output_id) ON DELETE CASCADE,
  proposal_kind TEXT NOT NULL CHECK (proposal_kind IN ('runtime_action', 'deliverable_request', 'source_attachment')),
  requested_action TEXT NOT NULL,
  target_state TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending_review', 'approved', 'rejected', 'superseded')),
  review_required BOOLEAN NOT NULL DEFAULT true,
  policy_decision_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(policy_decision_json) = 'object'),
  lineage_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(lineage_json) = 'object'),
  receipt_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by TEXT
);

CREATE TABLE IF NOT EXISTS public.accelerator_managed_object_runtime_executions (
  execution_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  tenant_uuid UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  proposal_id TEXT NOT NULL REFERENCES public.accelerator_managed_object_runtime_proposals(proposal_id) ON DELETE CASCADE,
  managed_object_id TEXT NOT NULL REFERENCES public.accelerator_managed_objects(managed_object_id) ON DELETE CASCADE,
  session_id TEXT NOT NULL REFERENCES public.accelerator_tool_sessions(session_id) ON DELETE CASCADE,
  output_id TEXT NOT NULL REFERENCES public.accelerator_tool_session_outputs(output_id) ON DELETE CASCADE,
  execution_kind TEXT NOT NULL CHECK (execution_kind IN ('deliverable', 'questionnaire', 'portal_update', 'writeback')),
  status TEXT NOT NULL CHECK (status IN ('emitted', 'failed')),
  temporal_workflow_id TEXT NOT NULL,
  input_hash TEXT NOT NULL,
  output_hash TEXT NOT NULL,
  emission_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(emission_json) = 'object'),
  receipt_id TEXT NOT NULL,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  failed_at TIMESTAMPTZ,
  failure_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(failure_json) = 'object'),
  UNIQUE (proposal_id)
);

CREATE INDEX IF NOT EXISTS accelerator_managed_objects_tenant_archetype_idx
  ON public.accelerator_managed_objects (tenant_id, archetype_id, current_state, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_context_packets_tenant_scope_idx
  ON public.accelerator_tenant_context_packets (tenant_id, scope_kind, scope_id, generated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_tool_connections_tenant_idx
  ON public.accelerator_tool_connections (tenant_id, health_status);

CREATE INDEX IF NOT EXISTS accelerator_tool_grants_tenant_tool_idx
  ON public.accelerator_tool_capability_grants (tenant_id, tool_id, expires_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_mcp_receipts_tenant_tool_idx
  ON public.accelerator_mcp_audit_receipts (tenant_id, tool_id, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_tool_sessions_tenant_tool_idx
  ON public.accelerator_tool_sessions (tenant_id, tool_id, status, started_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_runtime_proposals_tenant_status_idx
  ON public.accelerator_managed_object_runtime_proposals (tenant_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_runtime_executions_tenant_kind_idx
  ON public.accelerator_managed_object_runtime_executions (tenant_id, execution_kind, executed_at DESC);

CREATE OR REPLACE FUNCTION public.review_accelerator_managed_object_runtime_proposal(
  p_tenant_id TEXT,
  p_proposal_id TEXT,
  p_action TEXT,
  p_reviewer_actor_id TEXT,
  p_review_note TEXT,
  p_reviewed_at TIMESTAMPTZ,
  p_receipt_id TEXT,
  p_input_hash TEXT,
  p_output_hash TEXT,
  p_runtime_decision TEXT,
  p_review_lineage JSONB,
  p_next_status TEXT
) RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_proposal public.accelerator_managed_object_runtime_proposals%ROWTYPE;
  v_session public.accelerator_tool_sessions%ROWTYPE;
  v_output public.accelerator_tool_session_outputs%ROWTYPE;
  v_object public.accelerator_managed_objects%ROWTYPE;
  v_history JSONB;
  v_updated_lineage JSONB;
  v_updated_count INTEGER;
BEGIN
  IF p_action NOT IN ('approve', 'reject', 'request_replay', 'escalate') THEN
    RAISE EXCEPTION 'Unsupported Production Console runtime proposal review action: %', p_action;
  END IF;

  IF p_next_status NOT IN ('pending_review', 'approved', 'rejected', 'superseded') THEN
    RAISE EXCEPTION 'Unsupported runtime proposal status: %', p_next_status;
  END IF;

  IF p_action <> 'escalate' AND p_next_status = 'pending_review' THEN
    RAISE EXCEPTION 'Terminal runtime proposal review action % cannot leave the proposal pending.', p_action;
  END IF;

  IF p_action = 'escalate' AND p_next_status <> 'pending_review' THEN
    RAISE EXCEPTION 'Escalated runtime proposal reviews must remain pending.';
  END IF;

  SELECT *
    INTO v_proposal
    FROM public.accelerator_managed_object_runtime_proposals
    WHERE tenant_id = p_tenant_id
      AND proposal_id = p_proposal_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Runtime proposal % was not found.', p_proposal_id;
  END IF;

  IF v_proposal.status <> 'pending_review' THEN
    RAISE EXCEPTION 'Runtime proposal % is not pending review; current status is %.', p_proposal_id, v_proposal.status;
  END IF;

  SELECT *
    INTO v_session
    FROM public.accelerator_tool_sessions
    WHERE tenant_id = p_tenant_id
      AND session_id = v_proposal.session_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tool session % was not found for runtime proposal review.', v_proposal.session_id;
  END IF;

  IF v_session.status <> 'proposal_pending' THEN
    RAISE EXCEPTION 'Runtime proposal review requires a proposal-pending tool session; current status is %.', v_session.status;
  END IF;

  SELECT *
    INTO v_output
    FROM public.accelerator_tool_session_outputs
    WHERE tenant_id = p_tenant_id
      AND output_id = v_proposal.output_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tool output % was not found for runtime proposal review.', v_proposal.output_id;
  END IF;

  SELECT *
    INTO v_object
    FROM public.accelerator_managed_objects
    WHERE tenant_id = p_tenant_id
      AND managed_object_id = v_proposal.managed_object_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Managed object % was not found for runtime proposal review.', v_proposal.managed_object_id;
  END IF;

  IF v_output.session_id <> v_session.session_id THEN
    RAISE EXCEPTION 'Runtime proposal output is not bound to the recorded tool session.';
  END IF;

  IF v_object.tenant_uuid <> v_proposal.tenant_uuid
    OR v_session.tenant_uuid <> v_proposal.tenant_uuid
    OR v_output.tenant_uuid <> v_proposal.tenant_uuid THEN
    RAISE EXCEPTION 'Runtime proposal tenant lineage is inconsistent.';
  END IF;

  v_history := CASE
    WHEN jsonb_typeof(v_proposal.lineage_json -> 'productionConsoleReviewHistory') = 'array'
      THEN v_proposal.lineage_json -> 'productionConsoleReviewHistory'
    ELSE '[]'::jsonb
  END;
  v_updated_lineage := v_proposal.lineage_json || jsonb_build_object(
    'productionConsoleReview', p_review_lineage,
    'productionConsoleReviewHistory', v_history || jsonb_build_array(p_review_lineage)
  );

  UPDATE public.accelerator_managed_object_runtime_proposals
     SET status = p_next_status,
         reviewed_at = CASE WHEN p_action = 'escalate' THEN reviewed_at ELSE p_reviewed_at END,
         reviewed_by = CASE WHEN p_action = 'escalate' THEN reviewed_by ELSE p_reviewer_actor_id END,
         lineage_json = v_updated_lineage
   WHERE tenant_id = p_tenant_id
     AND proposal_id = p_proposal_id
     AND status = 'pending_review';

  GET DIAGNOSTICS v_updated_count = ROW_COUNT;
  IF v_updated_count <> 1 THEN
    RAISE EXCEPTION 'Failed to claim pending runtime proposal for Production Console review.';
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
    p_receipt_id,
    v_proposal.tenant_id,
    v_proposal.tenant_uuid,
    v_proposal.managed_object_id,
    'runtime_proposal_review',
    p_input_hash,
    p_output_hash,
    COALESCE(v_object.source_refs_json, '[]'::jsonb) || COALESCE(v_output.source_refs_json, '[]'::jsonb),
    p_review_lineage,
    p_runtime_decision,
    p_reviewed_at
  );

  IF p_action <> 'escalate' THEN
    UPDATE public.accelerator_tool_sessions
       SET status = 'output_received',
           receipt_ids_json = CASE
             WHEN receipt_ids_json ? p_receipt_id THEN receipt_ids_json
             ELSE receipt_ids_json || to_jsonb(p_receipt_id)
           END
     WHERE tenant_id = p_tenant_id
       AND session_id = v_session.session_id
       AND status = 'proposal_pending';

    GET DIAGNOSTICS v_updated_count = ROW_COUNT;
    IF v_updated_count <> 1 THEN
      RAISE EXCEPTION 'Failed to close reviewed tool session after Production Console proposal review.';
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'proposalId', p_proposal_id,
    'receiptId', p_receipt_id,
    'runtimeDecision', p_runtime_decision,
    'status', p_next_status
  );
END;
$$;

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
  v_review JSONB;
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
    p_receipt_id,
    v_proposal.tenant_id,
    v_proposal.tenant_uuid,
    v_proposal.managed_object_id,
    'runtime_proposal_execution',
    p_input_hash,
    p_output_hash,
    COALESCE(v_object.source_refs_json, '[]'::jsonb) || COALESCE(v_output.source_refs_json, '[]'::jsonb),
    p_emission_json,
    'emitted',
    p_executed_at
  )
  ON CONFLICT (receipt_id) DO UPDATE SET
    output_hash = EXCLUDED.output_hash,
    lineage_json = EXCLUDED.lineage_json,
    runtime_decision = EXCLUDED.runtime_decision,
    created_at = EXCLUDED.created_at;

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
    p_input_hash,
    p_output_hash,
    p_emission_json,
    p_receipt_id,
    p_executed_at
  )
  ON CONFLICT (execution_id) DO UPDATE SET
    status = EXCLUDED.status,
    temporal_workflow_id = EXCLUDED.temporal_workflow_id,
    output_hash = EXCLUDED.output_hash,
    emission_json = EXCLUDED.emission_json,
    receipt_id = EXCLUDED.receipt_id,
    executed_at = EXCLUDED.executed_at,
    failed_at = NULL,
    failure_json = '{}'::jsonb;

  RETURN jsonb_build_object(
    'executionId', p_execution_id,
    'executionKind', p_execution_kind,
    'proposalId', p_proposal_id,
    'receiptId', p_receipt_id,
    'status', 'emitted'
  );
END;
$$;

ALTER TABLE public.accelerator_synthetic_demo_cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_managed_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_managed_object_state_transitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_managed_object_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_managed_object_activity_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_managed_object_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_tenant_context_packets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_tool_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_tool_capability_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_mcp_audit_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_tool_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_tool_session_outputs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_managed_object_runtime_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_managed_object_runtime_executions ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_managed_objects FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_managed_object_state_transitions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_managed_object_runs FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_managed_object_activity_records FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_managed_object_receipts FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_tenant_context_packets FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_tool_connections FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_tool_capability_grants FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_mcp_audit_receipts FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_tool_sessions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_tool_session_outputs FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_managed_object_runtime_proposals FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_managed_object_runtime_executions FROM anon, authenticated;

COMMENT ON TABLE public.accelerator_managed_objects IS
  'Internal CoArray managed-object records. Tenants may see emitted context/status surfaces, not this production runtime control plane.';
