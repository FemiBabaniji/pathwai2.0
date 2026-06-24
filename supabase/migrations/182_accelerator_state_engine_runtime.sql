-- Accelerator state-engine runtime tables.
-- These tables make portal instantiation, release graph binding, runtime
-- transitions, and projection outbox materialization first-class data.

CREATE TABLE IF NOT EXISTS public.accelerator_portal_instances (
  portal_instance_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  solution_id TEXT NOT NULL,
  solution_slug TEXT NOT NULL,
  blueprint_id TEXT NOT NULL,
  blueprint_release_id TEXT NOT NULL,
  runtime_state TEXT NOT NULL CHECK (runtime_state IN (
    'draft',
    'instantiated',
    'source_connected',
    'object_flow_active',
    'projection_materializing',
    'published',
    'degraded',
    'suspended'
  )),
  access_mode TEXT NOT NULL DEFAULT 'relationship_tuples' CHECK (access_mode IN (
    'relationship_tuples',
    'selected_users',
    'tenant_members'
  )),
  selected_user_count INTEGER NOT NULL DEFAULT 0 CHECK (selected_user_count >= 0),
  access_policy_json JSONB NOT NULL DEFAULT '{
    "schema": "accelerator.portal_instance_access_policy",
    "version": 1,
    "mode": "relationship_tuples",
    "loginSurface": "member_portal",
    "allowTenantAdmins": true,
    "selectedUserIds": [],
    "requiredRelationship": {
      "relation": "can_read",
      "objectType": "portal_object"
    },
    "createdFrom": "runtime_default"
  }'::jsonb,
  app_runtime_json JSONB,
  instantiated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  instantiated_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, portal_id, blueprint_release_id)
);

CREATE INDEX IF NOT EXISTS accelerator_portal_instances_scope_idx
  ON public.accelerator_portal_instances (tenant_id, portal_id, runtime_state);

CREATE TABLE IF NOT EXISTS public.accelerator_release_graph (
  release_graph_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  release_id TEXT NOT NULL,
  nodes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  bound_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, portal_id, release_id)
);

CREATE INDEX IF NOT EXISTS accelerator_release_graph_scope_idx
  ON public.accelerator_release_graph (tenant_id, portal_id, release_id);

CREATE TABLE IF NOT EXISTS public.accelerator_runtime_state_transitions (
  transition_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  release_id TEXT NOT NULL,
  transition_type TEXT NOT NULL CHECK (transition_type IN (
    'portal.instantiated',
    'source_event.captured',
    'object.candidate_created',
    'object.activated',
    'business_function.started',
    'business_function.completed',
    'projection.queued',
    'projection.materialized',
    'projection.failed',
    'security.denied',
    'operator.review_required'
  )),
  source_event_id TEXT REFERENCES public.accelerator_source_events(source_event_id) ON DELETE SET NULL,
  object_id TEXT REFERENCES public.accelerator_portal_objects(object_id) ON DELETE SET NULL,
  primitive_run_id TEXT,
  occurred_at TIMESTAMPTZ NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accelerator_runtime_state_transitions_scope_idx
  ON public.accelerator_runtime_state_transitions (tenant_id, portal_id, release_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_projection_outbox (
  outbox_item_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  release_id TEXT NOT NULL,
  source_event_id TEXT NOT NULL REFERENCES public.accelerator_source_events(source_event_id) ON DELETE CASCADE,
  object_id TEXT NOT NULL REFERENCES public.accelerator_portal_objects(object_id) ON DELETE CASCADE,
  primitive_run_id TEXT NOT NULL,
  business_function_id TEXT NOT NULL,
  effect_json JSONB NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'materialized', 'failed')),
  created_at TIMESTAMPTZ NOT NULL,
  materialized_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS accelerator_projection_outbox_scope_idx
  ON public.accelerator_projection_outbox (tenant_id, portal_id, release_id, status, created_at DESC);

CREATE OR REPLACE VIEW public.accelerator_runtime_snapshots AS
SELECT
  instances.tenant_id,
  instances.portal_id,
  instances.blueprint_release_id AS release_id,
  instances.portal_instance_id,
  instances.runtime_state,
  instances.access_mode,
  instances.selected_user_count,
  instances.app_runtime_json,
  graphs.release_graph_id,
  graphs.nodes_json AS release_graph_nodes,
  COALESCE(transition_counts.transition_count, 0) AS transition_count,
  COALESCE(object_counts.object_count, 0) AS object_count,
  COALESCE(projection_counts.projection_count, 0) AS projection_count,
  instances.updated_at
FROM public.accelerator_portal_instances instances
LEFT JOIN public.accelerator_release_graph graphs
  ON graphs.tenant_id = instances.tenant_id
  AND graphs.portal_id = instances.portal_id
  AND graphs.release_id = instances.blueprint_release_id
LEFT JOIN LATERAL (
  SELECT count(*)::INTEGER AS transition_count
  FROM public.accelerator_runtime_state_transitions transitions
  WHERE transitions.tenant_id = instances.tenant_id
    AND transitions.portal_id = instances.portal_id
    AND transitions.release_id = instances.blueprint_release_id
) transition_counts ON true
LEFT JOIN LATERAL (
  SELECT count(*)::INTEGER AS object_count
  FROM public.accelerator_portal_objects objects
  WHERE objects.tenant_id = instances.tenant_id
    AND objects.portal_id = instances.portal_id
) object_counts ON true
LEFT JOIN LATERAL (
  SELECT count(*)::INTEGER AS projection_count
  FROM public.accelerator_object_projections projections
  WHERE projections.tenant_id = instances.tenant_id
    AND projections.portal_id = instances.portal_id
    AND projections.release_id = instances.blueprint_release_id
) projection_counts ON true;

ALTER TABLE public.accelerator_portal_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_release_graph ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_runtime_state_transitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_projection_outbox ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_portal_instances_select_access ON public.accelerator_portal_instances;
CREATE POLICY accelerator_portal_instances_select_access
  ON public.accelerator_portal_instances FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_portal_instances_write_access ON public.accelerator_portal_instances;
CREATE POLICY accelerator_portal_instances_write_access
  ON public.accelerator_portal_instances FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS accelerator_release_graph_select_access ON public.accelerator_release_graph;
CREATE POLICY accelerator_release_graph_select_access
  ON public.accelerator_release_graph FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_release_graph_write_access ON public.accelerator_release_graph;
CREATE POLICY accelerator_release_graph_write_access
  ON public.accelerator_release_graph FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS accelerator_runtime_state_transitions_select_access ON public.accelerator_runtime_state_transitions;
CREATE POLICY accelerator_runtime_state_transitions_select_access
  ON public.accelerator_runtime_state_transitions FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_runtime_state_transitions_write_access ON public.accelerator_runtime_state_transitions;
CREATE POLICY accelerator_runtime_state_transitions_write_access
  ON public.accelerator_runtime_state_transitions FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS accelerator_projection_outbox_select_access ON public.accelerator_projection_outbox;
CREATE POLICY accelerator_projection_outbox_select_access
  ON public.accelerator_projection_outbox FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_projection_outbox_write_access ON public.accelerator_projection_outbox;
CREATE POLICY accelerator_projection_outbox_write_access
  ON public.accelerator_projection_outbox FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));
