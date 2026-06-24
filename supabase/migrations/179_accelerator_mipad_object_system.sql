-- Durable Accelerator object-system storage for first-client portal builds.
-- MiPad uses these tables to prove tenant -> portal -> source event -> object
-- -> primitive run -> projection -> MCP hierarchy without page-local state.

CREATE TABLE IF NOT EXISTS public.accelerator_solution_releases (
  id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  solution_id TEXT NOT NULL,
  solution_type TEXT NOT NULL,
  release_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(solution_id)) > 0),
  CHECK (length(trim(solution_type)) > 0)
);

CREATE INDEX IF NOT EXISTS accelerator_solution_releases_tenant_idx
  ON public.accelerator_solution_releases (tenant_id, published_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_solution_connector_bindings (
  binding_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  solution_id TEXT NOT NULL,
  source_kind TEXT NOT NULL,
  display_name TEXT NOT NULL,
  mode TEXT NOT NULL,
  connection_state TEXT NOT NULL CHECK (connection_state IN ('connected', 'needs_credentials', 'disabled')),
  credentials_ref TEXT,
  primitive_route TEXT NOT NULL,
  health_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  accepted_payloads TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accelerator_solution_connector_bindings_scope_idx
  ON public.accelerator_solution_connector_bindings (tenant_id, portal_id, solution_id);

CREATE TABLE IF NOT EXISTS public.accelerator_source_events (
  source_event_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  source_kind TEXT NOT NULL,
  source_connector_id TEXT NOT NULL,
  source_connector_version TEXT NOT NULL,
  external_id TEXT,
  occurred_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL,
  payload_hash TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  raw_payload_ref TEXT,
  normalized_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS accelerator_source_events_portal_occurred_idx
  ON public.accelerator_source_events (portal_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_portal_objects (
  object_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  object_class TEXT NOT NULL,
  lifecycle_state TEXT NOT NULL,
  source_identities JSONB NOT NULL DEFAULT '[]'::jsonb,
  canonical_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  derived_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  version INTEGER NOT NULL DEFAULT 1,
  head_hash TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accelerator_portal_objects_scope_idx
  ON public.accelerator_portal_objects (tenant_id, portal_id, object_class, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_portal_object_events (
  object_event_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  object_id TEXT NOT NULL REFERENCES public.accelerator_portal_objects(object_id) ON DELETE CASCADE,
  object_class TEXT NOT NULL,
  event_type TEXT NOT NULL,
  source_event_id TEXT NOT NULL REFERENCES public.accelerator_source_events(source_event_id) ON DELETE CASCADE,
  primitive_run_id TEXT,
  release_id TEXT NOT NULL,
  previous_head_hash TEXT,
  next_head_hash TEXT NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL,
  patch JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accelerator_portal_object_events_object_idx
  ON public.accelerator_portal_object_events (object_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_object_projections (
  projection_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  channel TEXT NOT NULL,
  source_event_id TEXT NOT NULL REFERENCES public.accelerator_source_events(source_event_id) ON DELETE CASCADE,
  object_id TEXT NOT NULL REFERENCES public.accelerator_portal_objects(object_id) ON DELETE CASCADE,
  primitive_run_id TEXT NOT NULL,
  release_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'succeeded', 'stale', 'failed')),
  freshness_at TIMESTAMPTZ NOT NULL,
  stale_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  stale_reason TEXT,
  output_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accelerator_object_projections_scope_idx
  ON public.accelerator_object_projections (tenant_id, portal_id, release_id, channel, freshness_at DESC);

ALTER TABLE public.accelerator_solution_releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_solution_connector_bindings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_source_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_portal_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_portal_object_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_object_projections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_solution_releases_select_access ON public.accelerator_solution_releases;
CREATE POLICY accelerator_solution_releases_select_access
  ON public.accelerator_solution_releases FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_solution_releases_write_access ON public.accelerator_solution_releases;
CREATE POLICY accelerator_solution_releases_write_access
  ON public.accelerator_solution_releases FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS accelerator_solution_connector_bindings_select_access ON public.accelerator_solution_connector_bindings;
CREATE POLICY accelerator_solution_connector_bindings_select_access
  ON public.accelerator_solution_connector_bindings FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_solution_connector_bindings_write_access ON public.accelerator_solution_connector_bindings;
CREATE POLICY accelerator_solution_connector_bindings_write_access
  ON public.accelerator_solution_connector_bindings FOR ALL
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS accelerator_source_events_select_access ON public.accelerator_source_events;
CREATE POLICY accelerator_source_events_select_access
  ON public.accelerator_source_events FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_source_events_write_access ON public.accelerator_source_events;
CREATE POLICY accelerator_source_events_write_access
  ON public.accelerator_source_events FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS accelerator_portal_objects_select_access ON public.accelerator_portal_objects;
CREATE POLICY accelerator_portal_objects_select_access
  ON public.accelerator_portal_objects FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_portal_objects_write_access ON public.accelerator_portal_objects;
CREATE POLICY accelerator_portal_objects_write_access
  ON public.accelerator_portal_objects FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS accelerator_portal_object_events_select_access ON public.accelerator_portal_object_events;
CREATE POLICY accelerator_portal_object_events_select_access
  ON public.accelerator_portal_object_events FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_portal_object_events_write_access ON public.accelerator_portal_object_events;
CREATE POLICY accelerator_portal_object_events_write_access
  ON public.accelerator_portal_object_events FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS accelerator_object_projections_select_access ON public.accelerator_object_projections;
CREATE POLICY accelerator_object_projections_select_access
  ON public.accelerator_object_projections FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_object_projections_write_access ON public.accelerator_object_projections;
CREATE POLICY accelerator_object_projections_write_access
  ON public.accelerator_object_projections FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));
