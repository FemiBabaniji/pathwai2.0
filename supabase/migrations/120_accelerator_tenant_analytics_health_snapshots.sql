-- ============================================================================
-- 120: Accelerator tenant analytics-health snapshots
-- ============================================================================
-- Persists durable tenant-scoped product-health snapshots so operator and
-- product reporting can read stable KPI aggregates instead of rebuilding them
-- ad hoc from request-time state.

CREATE TABLE IF NOT EXISTS public.accelerator_tenant_analytics_health_snapshots (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  tenant_slug TEXT NOT NULL,
  tenant_name TEXT NOT NULL,
  definition_version TEXT NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  refreshed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  active_portal_count INTEGER NOT NULL DEFAULT 0,
  network_ready_count INTEGER NOT NULL DEFAULT 0,
  stale_profile_count INTEGER NOT NULL DEFAULT 0,
  low_signal_profile_count INTEGER NOT NULL DEFAULT 0,
  overall_health_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(snapshot_json) = 'object'),
  last_reason TEXT,
  last_trigger_event_type TEXT,
  last_portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CHECK (length(trim(tenant_slug)) > 0),
  CHECK (length(trim(tenant_name)) > 0),
  CHECK (length(trim(definition_version)) > 0),
  CHECK (active_portal_count >= 0),
  CHECK (network_ready_count >= 0),
  CHECK (stale_profile_count >= 0),
  CHECK (low_signal_profile_count >= 0),
  CHECK (overall_health_score >= 0),
  CHECK (overall_health_score <= 100)
);

CREATE INDEX IF NOT EXISTS accelerator_tenant_analytics_health_snapshots_slug_idx
  ON public.accelerator_tenant_analytics_health_snapshots (tenant_slug);

CREATE INDEX IF NOT EXISTS accelerator_tenant_analytics_health_snapshots_refreshed_idx
  ON public.accelerator_tenant_analytics_health_snapshots (refreshed_at DESC);

DROP TRIGGER IF EXISTS accelerator_tenant_analytics_health_snapshots_updated_at
  ON public.accelerator_tenant_analytics_health_snapshots;
CREATE TRIGGER accelerator_tenant_analytics_health_snapshots_updated_at
  BEFORE UPDATE ON public.accelerator_tenant_analytics_health_snapshots
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_tenant_analytics_health_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_tenant_analytics_health_snapshots_select_access
  ON public.accelerator_tenant_analytics_health_snapshots;
CREATE POLICY accelerator_tenant_analytics_health_snapshots_select_access
  ON public.accelerator_tenant_analytics_health_snapshots
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_analytics_health_snapshots_insert_access
  ON public.accelerator_tenant_analytics_health_snapshots;
CREATE POLICY accelerator_tenant_analytics_health_snapshots_insert_access
  ON public.accelerator_tenant_analytics_health_snapshots
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_analytics_health_snapshots_update_access
  ON public.accelerator_tenant_analytics_health_snapshots;
CREATE POLICY accelerator_tenant_analytics_health_snapshots_update_access
  ON public.accelerator_tenant_analytics_health_snapshots
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );
