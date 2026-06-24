-- ============================================================================
-- 108: Accelerator tenant index projections
-- ============================================================================
-- Persists the normalized tenant portfolio index as a durable accelerator
-- projection so refreshes can run in the background and consumers can prefer a
-- projection without inventing a second normalization path.

CREATE TABLE IF NOT EXISTS public.accelerator_tenant_index_projections (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  tenant_slug TEXT NOT NULL,
  tenant_name TEXT NOT NULL,
  tenant_hostname TEXT,
  source TEXT NOT NULL DEFAULT 'controller_projection'
    CHECK (source IN ('published_snapshot', 'controller_projection')),
  record_count INTEGER NOT NULL DEFAULT 0,
  projection_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(projection_json) = 'object'),
  generated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  refreshed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  last_refresh_reason TEXT,
  last_trigger_event_type TEXT,
  last_portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CHECK (length(trim(tenant_slug)) > 0),
  CHECK (length(trim(tenant_name)) > 0),
  CHECK (record_count >= 0)
);

CREATE INDEX IF NOT EXISTS accelerator_tenant_index_projections_slug_idx
  ON public.accelerator_tenant_index_projections (tenant_slug);

CREATE INDEX IF NOT EXISTS accelerator_tenant_index_projections_refreshed_idx
  ON public.accelerator_tenant_index_projections (refreshed_at DESC);

DROP TRIGGER IF EXISTS accelerator_tenant_index_projections_updated_at
  ON public.accelerator_tenant_index_projections;
CREATE TRIGGER accelerator_tenant_index_projections_updated_at
  BEFORE UPDATE ON public.accelerator_tenant_index_projections
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_tenant_index_projections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_tenant_index_projections_select_access
  ON public.accelerator_tenant_index_projections;
CREATE POLICY accelerator_tenant_index_projections_select_access
  ON public.accelerator_tenant_index_projections
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_index_projections_insert_access
  ON public.accelerator_tenant_index_projections;
CREATE POLICY accelerator_tenant_index_projections_insert_access
  ON public.accelerator_tenant_index_projections
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_index_projections_update_access
  ON public.accelerator_tenant_index_projections;
CREATE POLICY accelerator_tenant_index_projections_update_access
  ON public.accelerator_tenant_index_projections
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );
