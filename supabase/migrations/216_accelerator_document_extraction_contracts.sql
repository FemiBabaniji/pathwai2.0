-- ============================================================================
-- 216: Persist Document Layer extraction and surface integration contracts
-- ============================================================================
-- Document Layer is an integration substrate. A document asset becomes useful
-- only when downstream systems can rely on a persisted extraction schema,
-- extraction run, and surface binding contract scoped to a member/object.

ALTER TABLE public.accelerator_document_assets
  DROP CONSTRAINT IF EXISTS accelerator_document_assets_processing_status_check;

ALTER TABLE public.accelerator_document_assets
  ADD CONSTRAINT accelerator_document_assets_processing_status_check
  CHECK (processing_status IN (
    'uploaded',
    'queued',
    'processing',
    'ready',
    'unsupported',
    'error',
    'stale',
    'duplicate'
  ));

CREATE TABLE IF NOT EXISTS public.accelerator_document_extraction_schemas (
  extraction_schema_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  managed_object_id TEXT REFERENCES public.accelerator_managed_objects(managed_object_id) ON DELETE CASCADE,
  member_id TEXT,
  name TEXT NOT NULL DEFAULT 'Extract schema',
  schema_version INTEGER NOT NULL DEFAULT 1,
  requested_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('draft', 'active', 'archived')),
  created_by_actor_id TEXT,
  created_by_actor_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS accelerator_document_extraction_schemas_active_scope_idx
  ON public.accelerator_document_extraction_schemas (tenant_id, portal_id, managed_object_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS accelerator_document_extraction_schemas_member_idx
  ON public.accelerator_document_extraction_schemas (tenant_id, portal_id, member_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_document_surface_bindings (
  surface_binding_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  managed_object_id TEXT REFERENCES public.accelerator_managed_objects(managed_object_id) ON DELETE CASCADE,
  member_id TEXT,
  extraction_schema_id TEXT NOT NULL REFERENCES public.accelerator_document_extraction_schemas(extraction_schema_id) ON DELETE CASCADE,
  surface_kind TEXT NOT NULL,
  surface_key TEXT NOT NULL,
  display_name TEXT NOT NULL,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  sync_policy TEXT NOT NULL DEFAULT 'approved_extraction_only'
    CHECK (sync_policy IN ('approved_extraction_only', 'manual_only')),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'error', 'archived')),
  last_sync_status TEXT,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, extraction_schema_id, surface_key)
);

ALTER TABLE public.accelerator_document_surface_bindings
  ADD COLUMN IF NOT EXISTS sync_policy TEXT NOT NULL DEFAULT 'approved_extraction_only',
  ADD COLUMN IF NOT EXISTS last_sync_status TEXT;

ALTER TABLE public.accelerator_document_surface_bindings
  DROP CONSTRAINT IF EXISTS accelerator_document_surface_bindings_sync_policy_check,
  ADD CONSTRAINT accelerator_document_surface_bindings_sync_policy_check
    CHECK (sync_policy IN ('approved_extraction_only', 'manual_only'));

CREATE INDEX IF NOT EXISTS accelerator_document_surface_bindings_scope_idx
  ON public.accelerator_document_surface_bindings (tenant_id, portal_id, managed_object_id, status);

CREATE TABLE IF NOT EXISTS public.accelerator_document_extraction_runs (
  extraction_run_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  managed_object_id TEXT REFERENCES public.accelerator_managed_objects(managed_object_id) ON DELETE SET NULL,
  member_id TEXT,
  document_asset_id TEXT NOT NULL REFERENCES public.accelerator_document_assets(document_asset_id) ON DELETE CASCADE,
  extraction_schema_id TEXT NOT NULL REFERENCES public.accelerator_document_extraction_schemas(extraction_schema_id) ON DELETE CASCADE,
  source_event_id TEXT REFERENCES public.accelerator_source_events(source_event_id) ON DELETE SET NULL,
  idempotency_key TEXT,
  input_hash TEXT,
  output_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
  source_asset_ref TEXT,
  temporal_workflow_id TEXT,
  temporal_workflow_run_id TEXT,
  schema_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  extracted_elements JSONB NOT NULL DEFAULT '[]'::jsonb,
  review_decision_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'running', 'review_required', 'approved', 'rejected', 'completed', 'error', 'stale')),
  review_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (review_status IN ('pending', 'review_required', 'approved', 'rejected', 'not_required', 'stale')),
  error TEXT,
  failure_class TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  requested_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  review_required_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  reviewed_by_actor_id TEXT,
  created_by_actor_id TEXT,
  created_by_actor_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.accelerator_document_extraction_runs
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
  ADD COLUMN IF NOT EXISTS input_hash TEXT,
  ADD COLUMN IF NOT EXISTS output_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS source_asset_ref TEXT,
  ADD COLUMN IF NOT EXISTS review_status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS review_decision_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS failure_class TEXT,
  ADD COLUMN IF NOT EXISTS retry_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS requested_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS review_required_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reviewed_by_actor_id TEXT;

ALTER TABLE public.accelerator_document_extraction_runs
  DROP CONSTRAINT IF EXISTS accelerator_document_extraction_runs_status_check,
  ADD CONSTRAINT accelerator_document_extraction_runs_status_check
    CHECK (status IN ('requested', 'running', 'review_required', 'approved', 'rejected', 'completed', 'error', 'stale')),
  DROP CONSTRAINT IF EXISTS accelerator_document_extraction_runs_review_status_check,
  ADD CONSTRAINT accelerator_document_extraction_runs_review_status_check
    CHECK (review_status IN ('pending', 'review_required', 'approved', 'rejected', 'not_required', 'stale'));

CREATE INDEX IF NOT EXISTS accelerator_document_extraction_runs_asset_idx
  ON public.accelerator_document_extraction_runs (tenant_id, document_asset_id, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_document_extraction_runs_scope_idx
  ON public.accelerator_document_extraction_runs (tenant_id, portal_id, managed_object_id, status, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS accelerator_document_extraction_runs_idempotency_idx
  ON public.accelerator_document_extraction_runs (tenant_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS accelerator_document_extraction_runs_review_idx
  ON public.accelerator_document_extraction_runs (tenant_id, portal_id, managed_object_id, review_status, updated_at DESC);

ALTER TABLE public.accelerator_document_extraction_schemas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_document_surface_bindings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_document_extraction_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_document_extraction_schemas_access
  ON public.accelerator_document_extraction_schemas;
CREATE POLICY accelerator_document_extraction_schemas_access
  ON public.accelerator_document_extraction_schemas
  FOR ALL
  USING (
    public.is_platform_admin()
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
  );

DROP POLICY IF EXISTS accelerator_document_surface_bindings_access
  ON public.accelerator_document_surface_bindings;
CREATE POLICY accelerator_document_surface_bindings_access
  ON public.accelerator_document_surface_bindings
  FOR ALL
  USING (
    public.is_platform_admin()
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
  );

DROP POLICY IF EXISTS accelerator_document_extraction_runs_access
  ON public.accelerator_document_extraction_runs;
CREATE POLICY accelerator_document_extraction_runs_access
  ON public.accelerator_document_extraction_runs
  FOR ALL
  USING (
    public.is_platform_admin()
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
  );
