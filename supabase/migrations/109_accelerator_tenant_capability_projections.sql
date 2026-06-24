-- ============================================================================
-- 109: Accelerator tenant capability projections
-- ============================================================================
-- Persists durable tenant-controller capability outputs so founder-network and
-- operator surfaces can prefer stored match/intelligence outputs instead of
-- recomputing them on every request.

CREATE TABLE IF NOT EXISTS public.accelerator_tenant_capability_projections (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  index_generated_at TIMESTAMPTZ,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  record_count INTEGER NOT NULL DEFAULT 0,
  match_edge_count INTEGER NOT NULL DEFAULT 0,
  insight_count INTEGER NOT NULL DEFAULT 0,
  recommendation_count INTEGER NOT NULL DEFAULT 0,
  match_edges_json JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(match_edges_json) = 'array'),
  insights_json JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(insights_json) = 'array'),
  recommendations_json JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(recommendations_json) = 'array'),
  last_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CHECK (record_count >= 0),
  CHECK (match_edge_count >= 0),
  CHECK (insight_count >= 0),
  CHECK (recommendation_count >= 0)
);

CREATE INDEX IF NOT EXISTS accelerator_tenant_capability_projections_generated_idx
  ON public.accelerator_tenant_capability_projections (generated_at DESC);

DROP TRIGGER IF EXISTS accelerator_tenant_capability_projections_updated_at
  ON public.accelerator_tenant_capability_projections;
CREATE TRIGGER accelerator_tenant_capability_projections_updated_at
  BEFORE UPDATE ON public.accelerator_tenant_capability_projections
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_tenant_capability_projections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_tenant_capability_projections_select_access
  ON public.accelerator_tenant_capability_projections;
CREATE POLICY accelerator_tenant_capability_projections_select_access
  ON public.accelerator_tenant_capability_projections
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_capability_projections_insert_access
  ON public.accelerator_tenant_capability_projections;
CREATE POLICY accelerator_tenant_capability_projections_insert_access
  ON public.accelerator_tenant_capability_projections
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_capability_projections_update_access
  ON public.accelerator_tenant_capability_projections;
CREATE POLICY accelerator_tenant_capability_projections_update_access
  ON public.accelerator_tenant_capability_projections
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );
