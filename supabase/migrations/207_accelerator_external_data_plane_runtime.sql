-- External data-plane runtime spine.
-- This breaks the hidden runtime == portal equivalence while preserving
-- portal_id as an optional projection target for existing portal outputs.

CREATE TABLE IF NOT EXISTS public.accelerator_customer_data_planes (
  data_plane_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  custody_mode TEXT NOT NULL DEFAULT 'customer_owned' CHECK (custody_mode IN ('customer_owned', 'coarray_managed')),
  default_retention_mode TEXT NOT NULL DEFAULT 'hash_ref_only' CHECK (
    default_retention_mode IN ('hash_ref_only', 'redacted_summary', 'coarray_managed_copy')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_external_systems (
  external_system_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  data_plane_id TEXT NOT NULL REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE CASCADE,
  system_kind TEXT NOT NULL,
  display_name TEXT NOT NULL,
  authority_mode TEXT NOT NULL DEFAULT 'source_of_truth' CHECK (
    authority_mode IN ('source_of_truth', 'derived_target', 'bidirectional_with_policy')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_runtime_scopes (
  runtime_scope_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  data_plane_id TEXT NOT NULL REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE CASCADE,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL,
  default_retention_mode TEXT NOT NULL DEFAULT 'hash_ref_only' CHECK (
    default_retention_mode IN ('hash_ref_only', 'redacted_summary', 'coarray_managed_copy')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_writeback_approval_policies (
  policy_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  data_plane_id TEXT NOT NULL REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE CASCADE,
  runtime_scope_id TEXT NOT NULL REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE CASCADE,
  target_system_id TEXT NOT NULL REFERENCES public.accelerator_external_systems(external_system_id) ON DELETE CASCADE,
  approval_mode TEXT NOT NULL CHECK (
    approval_mode IN ('operator_approved', 'auto_approved_by_policy')
  ),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  allowed_actor_classes_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(allowed_actor_classes_json) = 'array'),
  allowed_actor_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(allowed_actor_ids_json) = 'array'),
  allowed_patch_fields_json JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(allowed_patch_fields_json) = 'array'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, data_plane_id, runtime_scope_id, target_system_id, approval_mode, policy_id)
);

CREATE TABLE IF NOT EXISTS public.accelerator_runtime_scope_projection_targets (
  projection_target_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  runtime_scope_id TEXT NOT NULL REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE CASCADE,
  target_kind TEXT NOT NULL CHECK (
    target_kind IN (
      'portal_projection',
      'app_runtime',
      'mcp_resource',
      'vector_index',
      'report_artifact',
      'workflow_task',
      'notification',
      'external_writeback',
      'customer_app_state'
    )
  ),
  target_system_id TEXT REFERENCES public.accelerator_external_systems(external_system_id) ON DELETE SET NULL,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  required_citation_policy TEXT NOT NULL DEFAULT 'strict' CHECK (required_citation_policy IN ('strict')),
  required_policy_class TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.accelerator_source_events
  ALTER COLUMN portal_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS data_plane_id TEXT REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS runtime_scope_id TEXT REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS external_authority_ref JSONB,
  ADD COLUMN IF NOT EXISTS payload_storage_policy TEXT NOT NULL DEFAULT 'coarray_managed_copy' CHECK (
    payload_storage_policy IN ('hash_ref_only', 'redacted_summary', 'coarray_managed_copy')
  ),
  ADD COLUMN IF NOT EXISTS redacted_payload_preview JSONB,
  ADD COLUMN IF NOT EXISTS customer_raw_payload_ref TEXT,
  ADD COLUMN IF NOT EXISTS customer_raw_payload_hash TEXT;

ALTER TABLE public.accelerator_portal_objects
  ALTER COLUMN portal_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS data_plane_id TEXT REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS runtime_scope_id TEXT REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS external_authority_ref JSONB;

ALTER TABLE public.accelerator_portal_object_events
  ALTER COLUMN portal_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS data_plane_id TEXT REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS runtime_scope_id TEXT REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE SET NULL;

ALTER TABLE public.accelerator_object_projections
  ALTER COLUMN portal_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS data_plane_id TEXT REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS runtime_scope_id TEXT REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS projection_target_id TEXT REFERENCES public.accelerator_runtime_scope_projection_targets(projection_target_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS projection_target_kind TEXT;

ALTER TABLE public.accelerator_runtime_state_transitions
  ALTER COLUMN portal_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS data_plane_id TEXT REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS runtime_scope_id TEXT REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE SET NULL;

ALTER TABLE public.accelerator_projection_outbox
  ALTER COLUMN portal_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS data_plane_id TEXT REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS runtime_scope_id TEXT REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS projection_target_id TEXT REFERENCES public.accelerator_runtime_scope_projection_targets(projection_target_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS projection_target_kind TEXT;

ALTER TABLE public.accelerator_release_graph
  ALTER COLUMN portal_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS data_plane_id TEXT REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS runtime_scope_id TEXT REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE SET NULL;

ALTER TABLE public.accelerator_primitive_runs
  ADD COLUMN IF NOT EXISTS data_plane_id TEXT REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS runtime_scope_id TEXT REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS projection_target_id TEXT REFERENCES public.accelerator_runtime_scope_projection_targets(projection_target_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS projection_target_kind TEXT;

CREATE TABLE IF NOT EXISTS public.accelerator_external_object_bindings (
  binding_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  data_plane_id TEXT NOT NULL REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE CASCADE,
  runtime_scope_id TEXT NOT NULL REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE CASCADE,
  external_system_id TEXT NOT NULL REFERENCES public.accelerator_external_systems(external_system_id) ON DELETE CASCADE,
  external_system_kind TEXT NOT NULL,
  external_object_id TEXT NOT NULL,
  object_id TEXT NOT NULL REFERENCES public.accelerator_portal_objects(object_id) ON DELETE CASCADE,
  object_class TEXT NOT NULL,
  source_event_id TEXT NOT NULL REFERENCES public.accelerator_source_events(source_event_id) ON DELETE CASCADE,
  authority_ref JSONB NOT NULL,
  field_authority_rule_set_id TEXT NOT NULL,
  conflict_policy TEXT NOT NULL DEFAULT 'external_wins' CHECK (
    conflict_policy IN ('external_wins', 'manual_review', 'coarray_can_write_with_ack')
  ),
  writeback_policy TEXT NOT NULL DEFAULT 'proposal_required' CHECK (
    writeback_policy IN ('proposal_required', 'auto_dispatch_allowed', 'writeback_blocked')
  ),
  last_seen_source_event_id TEXT NOT NULL,
  last_seen_payload_hash TEXT NOT NULL,
  bound_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, runtime_scope_id, external_system_id, external_object_id, object_class)
);

CREATE TABLE IF NOT EXISTS public.accelerator_external_field_authority_rules (
  rule_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  data_plane_id TEXT NOT NULL REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE CASCADE,
  runtime_scope_id TEXT NOT NULL REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE CASCADE,
  external_system_id TEXT NOT NULL REFERENCES public.accelerator_external_systems(external_system_id) ON DELETE CASCADE,
  object_class TEXT NOT NULL,
  field_path TEXT NOT NULL,
  authority TEXT NOT NULL CHECK (authority IN ('external_system', 'coarray_derived_cache', 'operator_review')),
  source_priority TEXT[] NOT NULL DEFAULT '{}',
  writeback_allowed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_source_payload_refs (
  payload_ref_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  data_plane_id TEXT NOT NULL REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE CASCADE,
  runtime_scope_id TEXT NOT NULL REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE CASCADE,
  source_event_id TEXT NOT NULL REFERENCES public.accelerator_source_events(source_event_id) ON DELETE CASCADE,
  external_system_id TEXT NOT NULL REFERENCES public.accelerator_external_systems(external_system_id) ON DELETE CASCADE,
  external_object_id TEXT NOT NULL,
  storage_policy TEXT NOT NULL CHECK (storage_policy IN ('hash_ref_only', 'redacted_summary', 'coarray_managed_copy')),
  payload_hash TEXT NOT NULL,
  customer_raw_payload_ref TEXT NOT NULL,
  redacted_payload_preview JSONB,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_output_routes (
  output_route_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  data_plane_id TEXT NOT NULL REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE CASCADE,
  runtime_scope_id TEXT NOT NULL REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE CASCADE,
  projection_target_id TEXT REFERENCES public.accelerator_runtime_scope_projection_targets(projection_target_id) ON DELETE SET NULL,
  target_kind TEXT NOT NULL,
  target_system_id TEXT REFERENCES public.accelerator_external_systems(external_system_id) ON DELETE SET NULL,
  required_citation_policy TEXT NOT NULL DEFAULT 'strict' CHECK (required_citation_policy IN ('strict')),
  required_policy_class TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_output_materialization_receipts (
  receipt_id TEXT PRIMARY KEY,
  receipt_hash TEXT NOT NULL,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  data_plane_id TEXT NOT NULL REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE CASCADE,
  runtime_scope_id TEXT NOT NULL REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE CASCADE,
  output_route_id TEXT NOT NULL REFERENCES public.accelerator_output_routes(output_route_id) ON DELETE CASCADE,
  target_kind TEXT NOT NULL,
  target_system_id TEXT REFERENCES public.accelerator_external_systems(external_system_id) ON DELETE SET NULL,
  projection_target_id TEXT REFERENCES public.accelerator_runtime_scope_projection_targets(projection_target_id) ON DELETE SET NULL,
  projection_id TEXT NOT NULL REFERENCES public.accelerator_object_projections(projection_id) ON DELETE CASCADE,
  source_event_id TEXT NOT NULL REFERENCES public.accelerator_source_events(source_event_id) ON DELETE CASCADE,
  object_id TEXT NOT NULL REFERENCES public.accelerator_portal_objects(object_id) ON DELETE CASCADE,
  primitive_run_id TEXT NOT NULL,
  policy_decision_id TEXT NOT NULL,
  required_citation_policy TEXT NOT NULL DEFAULT 'strict' CHECK (required_citation_policy IN ('strict')),
  required_policy_class TEXT NOT NULL,
  materialization_status TEXT NOT NULL CHECK (materialization_status IN ('materialized', 'blocked')),
  citation_packet JSONB NOT NULL,
  output_ref TEXT NOT NULL,
  materialized_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_writeback_proposals (
  proposal_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  data_plane_id TEXT NOT NULL REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE CASCADE,
  runtime_scope_id TEXT NOT NULL REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE CASCADE,
  target_system_id TEXT NOT NULL REFERENCES public.accelerator_external_systems(external_system_id) ON DELETE CASCADE,
  external_object_id TEXT NOT NULL,
  proposed_patch JSONB NOT NULL,
  proposed_patch_hash TEXT NOT NULL,
  policy_decision_id TEXT NOT NULL,
  primitive_run_id TEXT NOT NULL,
  projection_id TEXT NOT NULL REFERENCES public.accelerator_object_projections(projection_id) ON DELETE CASCADE,
  output_receipt_id TEXT NOT NULL REFERENCES public.accelerator_output_materialization_receipts(receipt_id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL,
  status TEXT NOT NULL CHECK (
    status IN ('proposed', 'validated', 'dispatch_ready', 'dispatched', 'acknowledged', 'failed', 'compensated')
  ),
  proposed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, runtime_scope_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.accelerator_writeback_dispatches (
  dispatch_id TEXT PRIMARY KEY,
  proposal_id TEXT NOT NULL REFERENCES public.accelerator_writeback_proposals(proposal_id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL,
  dispatch_status TEXT NOT NULL CHECK (dispatch_status IN ('dispatched', 'failed')),
  dispatched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  failure_class TEXT,
  UNIQUE (proposal_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.accelerator_writeback_validations (
  validation_id TEXT PRIMARY KEY,
  proposal_id TEXT NOT NULL REFERENCES public.accelerator_writeback_proposals(proposal_id) ON DELETE CASCADE,
  dry_run_hash TEXT NOT NULL,
  policy_decision_id TEXT NOT NULL,
  allowed BOOLEAN NOT NULL,
  approval_mode TEXT NOT NULL DEFAULT 'auto_approved_by_policy' CHECK (
    approval_mode IN ('operator_approved', 'auto_approved_by_policy')
  ),
  approved_by_actor_id TEXT,
  approval_policy_id TEXT NOT NULL DEFAULT 'accelerator.writeback.policy.auto_approval.v1',
  approved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  validated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.accelerator_writeback_receipts (
  receipt_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  data_plane_id TEXT NOT NULL REFERENCES public.accelerator_customer_data_planes(data_plane_id) ON DELETE CASCADE,
  runtime_scope_id TEXT NOT NULL REFERENCES public.accelerator_runtime_scopes(runtime_scope_id) ON DELETE CASCADE,
  proposal_id TEXT NOT NULL REFERENCES public.accelerator_writeback_proposals(proposal_id) ON DELETE CASCADE,
  dispatch_id TEXT NOT NULL REFERENCES public.accelerator_writeback_dispatches(dispatch_id) ON DELETE CASCADE,
  target_system_id TEXT NOT NULL REFERENCES public.accelerator_external_systems(external_system_id) ON DELETE CASCADE,
  external_object_id TEXT NOT NULL,
  external_ack_id TEXT,
  external_version_after TEXT,
  status TEXT NOT NULL CHECK (status IN ('acknowledged', 'failed')),
  failure_class TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (target_system_id, external_ack_id)
);

CREATE TABLE IF NOT EXISTS public.accelerator_writeback_compensations (
  compensation_id TEXT PRIMARY KEY,
  proposal_id TEXT NOT NULL REFERENCES public.accelerator_writeback_proposals(proposal_id) ON DELETE CASCADE,
  receipt_id TEXT REFERENCES public.accelerator_writeback_receipts(receipt_id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (action IN ('retry', 'reconcile', 'quarantine')),
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accelerator_runtime_scopes_tenant_idx
  ON public.accelerator_runtime_scopes (tenant_id, data_plane_id, runtime_scope_id);
CREATE INDEX IF NOT EXISTS accelerator_writeback_approval_policies_scope_idx
  ON public.accelerator_writeback_approval_policies (tenant_id, data_plane_id, runtime_scope_id, target_system_id);
CREATE INDEX IF NOT EXISTS accelerator_source_events_runtime_scope_idx
  ON public.accelerator_source_events (tenant_id, data_plane_id, runtime_scope_id, accepted_at DESC);
CREATE INDEX IF NOT EXISTS accelerator_portal_objects_runtime_scope_idx
  ON public.accelerator_portal_objects (tenant_id, data_plane_id, runtime_scope_id, object_class, updated_at DESC);
CREATE INDEX IF NOT EXISTS accelerator_projection_outbox_runtime_scope_idx
  ON public.accelerator_projection_outbox (tenant_id, data_plane_id, runtime_scope_id, release_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS accelerator_release_graph_runtime_scope_idx
  ON public.accelerator_release_graph (tenant_id, data_plane_id, runtime_scope_id, release_id);
CREATE INDEX IF NOT EXISTS accelerator_primitive_runs_runtime_scope_idx
  ON public.accelerator_primitive_runs (tenant_id, data_plane_id, runtime_scope_id, primitive_id, started_at DESC);
CREATE INDEX IF NOT EXISTS accelerator_output_receipts_runtime_scope_idx
  ON public.accelerator_output_materialization_receipts (tenant_id, data_plane_id, runtime_scope_id, materialized_at DESC);
CREATE INDEX IF NOT EXISTS accelerator_writeback_receipts_proposal_idx
  ON public.accelerator_writeback_receipts (proposal_id, received_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS accelerator_writeback_receipts_ack_unique_idx
  ON public.accelerator_writeback_receipts (target_system_id, external_ack_id)
  WHERE external_ack_id IS NOT NULL;

ALTER TABLE public.accelerator_customer_data_planes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_external_systems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_runtime_scopes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_writeback_approval_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_runtime_scope_projection_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_external_object_bindings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_external_field_authority_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_source_payload_refs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_output_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_output_materialization_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_writeback_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_writeback_validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_writeback_dispatches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_writeback_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_writeback_compensations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_data_plane_select_access ON public.accelerator_customer_data_planes;
CREATE POLICY accelerator_data_plane_select_access
  ON public.accelerator_customer_data_planes FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_data_plane_write_access ON public.accelerator_customer_data_planes;
CREATE POLICY accelerator_data_plane_write_access
  ON public.accelerator_customer_data_planes FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS accelerator_external_systems_select_access ON public.accelerator_external_systems;
CREATE POLICY accelerator_external_systems_select_access
  ON public.accelerator_external_systems FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_runtime_scopes_select_access ON public.accelerator_runtime_scopes;
CREATE POLICY accelerator_runtime_scopes_select_access
  ON public.accelerator_runtime_scopes FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_writeback_approval_policies_select_access ON public.accelerator_writeback_approval_policies;
CREATE POLICY accelerator_writeback_approval_policies_select_access
  ON public.accelerator_writeback_approval_policies FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_runtime_targets_select_access ON public.accelerator_runtime_scope_projection_targets;
CREATE POLICY accelerator_runtime_targets_select_access
  ON public.accelerator_runtime_scope_projection_targets FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_external_authority_select_access ON public.accelerator_external_object_bindings;
CREATE POLICY accelerator_external_authority_select_access
  ON public.accelerator_external_object_bindings FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_external_field_rules_select_access ON public.accelerator_external_field_authority_rules;
CREATE POLICY accelerator_external_field_rules_select_access
  ON public.accelerator_external_field_authority_rules FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_source_payload_refs_select_access ON public.accelerator_source_payload_refs;
CREATE POLICY accelerator_source_payload_refs_select_access
  ON public.accelerator_source_payload_refs FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_output_routes_select_access ON public.accelerator_output_routes;
CREATE POLICY accelerator_output_routes_select_access
  ON public.accelerator_output_routes FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_output_receipts_select_access ON public.accelerator_output_materialization_receipts;
CREATE POLICY accelerator_output_receipts_select_access
  ON public.accelerator_output_materialization_receipts FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_writeback_proposals_select_access ON public.accelerator_writeback_proposals;
CREATE POLICY accelerator_writeback_proposals_select_access
  ON public.accelerator_writeback_proposals FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_writeback_receipts_select_access ON public.accelerator_writeback_receipts;
CREATE POLICY accelerator_writeback_receipts_select_access
  ON public.accelerator_writeback_receipts FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

-- Writes for external systems, authority, output receipts, and writebacks are worker/provisioning paths.
-- Normal customer/member reads stay tenant-scoped instead of relying on service-role read bypasses.
DO $$
DECLARE
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'accelerator_external_systems',
    'accelerator_runtime_scopes',
    'accelerator_writeback_approval_policies',
    'accelerator_runtime_scope_projection_targets',
    'accelerator_external_object_bindings',
    'accelerator_external_field_authority_rules',
    'accelerator_source_payload_refs',
    'accelerator_output_routes',
    'accelerator_output_materialization_receipts',
    'accelerator_writeback_proposals',
    'accelerator_writeback_validations',
    'accelerator_writeback_dispatches',
    'accelerator_writeback_receipts',
    'accelerator_writeback_compensations'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', table_name || '_worker_writes', table_name);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL USING (false) WITH CHECK (false)',
      table_name || '_worker_writes',
      table_name
    );
  END LOOP;
END $$;
