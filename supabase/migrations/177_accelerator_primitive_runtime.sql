-- Accelerator primitive runtime, releases, workflow runs, and projection status.
-- Makes Retool-like platform objects durable without making portal pages the
-- source of truth.

CREATE TABLE IF NOT EXISTS public.accelerator_primitive_releases (
  id TEXT PRIMARY KEY,
  runtime_family TEXT NOT NULL DEFAULT 'accelerator' CHECK (runtime_family IN ('accelerator', 'immigration')),
  manifest_hash TEXT NOT NULL,
  primitive_manifest JSONB NOT NULL DEFAULT '{}'::jsonb,
  resource_versions JSONB NOT NULL DEFAULT '{}'::jsonb,
  workflow_versions JSONB NOT NULL DEFAULT '{}'::jsonb,
  workflow_state_model JSONB NOT NULL DEFAULT '{}'::jsonb,
  ai_model_policies JSONB NOT NULL DEFAULT '{}'::jsonb,
  widget_projection_version TEXT,
  vector_schema_version TEXT,
  mcp_schema_version TEXT,
  policy_version TEXT,
  migration_notes TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(id)) > 0),
  CHECK (length(trim(manifest_hash)) > 0)
);

CREATE TABLE IF NOT EXISTS public.accelerator_primitive_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  primitive_id TEXT NOT NULL,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE CASCADE,
  actor_id TEXT,
  actor_class TEXT NOT NULL,
  requested_surface TEXT NOT NULL,
  release_id TEXT,
  input_hash TEXT NOT NULL,
  output_hash TEXT,
  response_summary JSONB,
  idempotency_key TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('started', 'succeeded', 'failed')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  error_class TEXT CHECK (error_class IS NULL OR error_class IN (
    'validation',
    'policy',
    'conflict',
    'resource',
    'timeout',
    'projection',
    'vector',
    'mcp',
    'unknown'
  )),
  error_message TEXT,
  cache_tags TEXT[] NOT NULL DEFAULT '{}',
  resource_handles JSONB NOT NULL DEFAULT '[]'::jsonb,
  policy_decision JSONB NOT NULL DEFAULT '{}'::jsonb,
  observability_context JSONB NOT NULL DEFAULT '{}'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(primitive_id)) > 0),
  CHECK (length(trim(input_hash)) > 0),
  CHECK (length(trim(idempotency_key)) > 0),
  CHECK (status <> 'succeeded' OR completed_at IS NOT NULL),
  CHECK (status <> 'failed' OR completed_at IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS accelerator_primitive_runs_tenant_idempotency_idx
  ON public.accelerator_primitive_runs (tenant_id, idempotency_key);

CREATE INDEX IF NOT EXISTS accelerator_primitive_runs_portal_started_idx
  ON public.accelerator_primitive_runs (portal_id, started_at DESC)
  WHERE portal_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS accelerator_primitive_runs_status_idx
  ON public.accelerator_primitive_runs (tenant_id, primitive_id, status, started_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_workflow_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_definition_id TEXT NOT NULL,
  workflow_release_id TEXT NOT NULL,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE CASCADE,
  actor_id TEXT,
  actor_class TEXT NOT NULL,
  source_event_id TEXT,
  occurred_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL CHECK (status IN ('started', 'succeeded', 'failed')),
  error JSONB,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(workflow_definition_id)) > 0),
  CHECK (length(trim(workflow_release_id)) > 0)
);

CREATE INDEX IF NOT EXISTS accelerator_workflow_runs_portal_occurred_idx
  ON public.accelerator_workflow_runs (portal_id, occurred_at DESC)
  WHERE portal_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.accelerator_workflow_block_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_run_id UUID NOT NULL REFERENCES public.accelerator_workflow_runs(id) ON DELETE CASCADE,
  primitive_run_id UUID REFERENCES public.accelerator_primitive_runs(id) ON DELETE SET NULL,
  primitive_id TEXT NOT NULL,
  block_type TEXT NOT NULL,
  input_hash TEXT NOT NULL,
  output_hash TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  occurred_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('started', 'succeeded', 'failed', 'skipped')),
  error JSONB,
  parent_block_run_ids UUID[] NOT NULL DEFAULT '{}',
  parent_pocket_ref TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(primitive_id)) > 0),
  CHECK (length(trim(block_type)) > 0),
  CHECK (length(trim(input_hash)) > 0)
);

CREATE INDEX IF NOT EXISTS accelerator_workflow_block_runs_workflow_idx
  ON public.accelerator_workflow_block_runs (workflow_run_id, started_at ASC);

CREATE INDEX IF NOT EXISTS accelerator_workflow_block_runs_primitive_idx
  ON public.accelerator_workflow_block_runs (primitive_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_projection_statuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE CASCADE,
  source_primitive_run_id UUID REFERENCES public.accelerator_primitive_runs(id) ON DELETE SET NULL,
  source_workflow_run_id UUID REFERENCES public.accelerator_workflow_runs(id) ON DELETE SET NULL,
  source_event_id TEXT,
  release_id TEXT,
  projection_kind TEXT NOT NULL CHECK (projection_kind IN ('pack', 'widget', 'vector', 'mcp', 'records')),
  projection_key TEXT NOT NULL,
  resource_id TEXT,
  input_hash TEXT,
  output_hash TEXT,
  error_class TEXT,
  occurred_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  status TEXT NOT NULL CHECK (status IN ('pending', 'applied', 'failed', 'stale')),
  indexed_at TIMESTAMPTZ,
  advertised_at TIMESTAMPTZ,
  stale_reason TEXT,
  last_error TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(projection_key)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS accelerator_projection_statuses_scope_idx
  ON public.accelerator_projection_statuses (tenant_id, COALESCE(portal_id, '00000000-0000-0000-0000-000000000000'::uuid), projection_kind, projection_key);

CREATE INDEX IF NOT EXISTS accelerator_projection_statuses_source_idx
  ON public.accelerator_projection_statuses (source_primitive_run_id)
  WHERE source_primitive_run_id IS NOT NULL;

ALTER TABLE public.accelerator_primitive_releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_primitive_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_workflow_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_workflow_block_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_projection_statuses ENABLE ROW LEVEL SECURITY;
