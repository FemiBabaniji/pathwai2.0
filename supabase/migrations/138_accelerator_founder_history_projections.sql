-- ============================================================================
-- 138: Accelerator founder history projections
-- ============================================================================
-- Persists durable per-founder temporal projections so operator tooling can
-- answer longitudinal questions and score founder-intro freshness from more
-- than the latest normalized snapshot.

CREATE TABLE IF NOT EXISTS public.accelerator_founder_history_projections (
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  portal_slug TEXT NOT NULL,
  founder_name TEXT,
  startup_name TEXT NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  refreshed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  last_event_at TIMESTAMPTZ,
  timeline_event_count INTEGER NOT NULL DEFAULT 0,
  history_depth_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  projection_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(projection_json) = 'object'),
  last_reason TEXT,
  last_trigger_event_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (tenant_id, portal_id),
  CHECK (length(trim(portal_slug)) > 0),
  CHECK (length(trim(startup_name)) > 0),
  CHECK (timeline_event_count >= 0),
  CHECK (history_depth_score >= 0)
);

CREATE INDEX IF NOT EXISTS accelerator_founder_history_projections_slug_idx
  ON public.accelerator_founder_history_projections (tenant_id, portal_slug);

CREATE INDEX IF NOT EXISTS accelerator_founder_history_projections_event_idx
  ON public.accelerator_founder_history_projections (tenant_id, last_event_at DESC NULLS LAST);

DROP TRIGGER IF EXISTS accelerator_founder_history_projections_updated_at
  ON public.accelerator_founder_history_projections;
CREATE TRIGGER accelerator_founder_history_projections_updated_at
  BEFORE UPDATE ON public.accelerator_founder_history_projections
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_founder_history_projections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_founder_history_projections_select_access
  ON public.accelerator_founder_history_projections;
CREATE POLICY accelerator_founder_history_projections_select_access
  ON public.accelerator_founder_history_projections
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_history_projections_insert_access
  ON public.accelerator_founder_history_projections;
CREATE POLICY accelerator_founder_history_projections_insert_access
  ON public.accelerator_founder_history_projections
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_history_projections_update_access
  ON public.accelerator_founder_history_projections;
CREATE POLICY accelerator_founder_history_projections_update_access
  ON public.accelerator_founder_history_projections
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );
