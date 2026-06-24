-- Durable Accelerator solution design sessions.
-- A Solutions UI can edit draft client-portal configuration here while the
-- runtime continues to publish through release graphs, primitive runs, and
-- portal instances instead of page-local state.

CREATE TABLE IF NOT EXISTS public.accelerator_solution_design_sessions (
  solution_design_session_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  solution_id TEXT NOT NULL,
  solution_slug TEXT NOT NULL,
  title TEXT NOT NULL,
  solution_type TEXT NOT NULL CHECK (solution_type IN ('client_portal')),
  object_class TEXT NOT NULL CHECK (object_class IN ('client')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
    'draft',
    'validated',
    'published',
    'instantiated',
    'failed',
    'archived'
  )),
  portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  blueprint_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  source_mappings_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  function_bindings_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  connector_bindings_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  blueprint_release_json JSONB,
  portal_instance_json JSONB,
  release_graph_json JSONB,
  last_validation_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, solution_slug),
  CHECK (length(trim(solution_id)) > 0),
  CHECK (length(trim(solution_slug)) > 0),
  CHECK (length(trim(title)) > 0)
);

CREATE INDEX IF NOT EXISTS accelerator_solution_design_sessions_tenant_status_idx
  ON public.accelerator_solution_design_sessions (tenant_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_solution_design_sessions_portal_idx
  ON public.accelerator_solution_design_sessions (tenant_id, portal_id)
  WHERE portal_id IS NOT NULL;

ALTER TABLE public.accelerator_solution_design_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_solution_design_sessions_select_access
  ON public.accelerator_solution_design_sessions;
CREATE POLICY accelerator_solution_design_sessions_select_access
  ON public.accelerator_solution_design_sessions FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_solution_design_sessions_write_access
  ON public.accelerator_solution_design_sessions;
CREATE POLICY accelerator_solution_design_sessions_write_access
  ON public.accelerator_solution_design_sessions FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));
