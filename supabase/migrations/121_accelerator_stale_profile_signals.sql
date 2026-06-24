-- ============================================================================
-- 121: Accelerator stale profile signals
-- ============================================================================
-- Persists recurring stale-profile scan results so operator and campaign
-- surfaces can consume a durable attention signal instead of inferring
-- staleness ad hoc in UI paths.

CREATE TABLE IF NOT EXISTS public.accelerator_stale_profile_signals (
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  portal_slug TEXT NOT NULL,
  founder_name TEXT,
  founder_email TEXT,
  startup_name TEXT NOT NULL,
  status TEXT NOT NULL
    CHECK (status IN ('current', 'stale')),
  severity TEXT NOT NULL
    CHECK (severity IN ('low', 'medium', 'high')),
  target_widget_id TEXT,
  summary TEXT NOT NULL,
  rationale TEXT NOT NULL,
  last_activity_at TIMESTAMPTZ,
  stale_since TIMESTAMPTZ,
  stale_days INTEGER NOT NULL DEFAULT 0,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  detected_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  last_reason TEXT,
  last_trigger_event_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (tenant_id, portal_id),
  CHECK (length(trim(portal_slug)) > 0),
  CHECK (length(trim(startup_name)) > 0),
  CHECK (length(trim(summary)) > 0),
  CHECK (length(trim(rationale)) > 0),
  CHECK (stale_days >= 0)
);

CREATE INDEX IF NOT EXISTS accelerator_stale_profile_signals_status_idx
  ON public.accelerator_stale_profile_signals (tenant_id, status, severity, stale_days DESC);

CREATE INDEX IF NOT EXISTS accelerator_stale_profile_signals_generated_idx
  ON public.accelerator_stale_profile_signals (generated_at DESC);

DROP TRIGGER IF EXISTS accelerator_stale_profile_signals_updated_at
  ON public.accelerator_stale_profile_signals;
CREATE TRIGGER accelerator_stale_profile_signals_updated_at
  BEFORE UPDATE ON public.accelerator_stale_profile_signals
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_stale_profile_signals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_stale_profile_signals_select_access
  ON public.accelerator_stale_profile_signals;
CREATE POLICY accelerator_stale_profile_signals_select_access
  ON public.accelerator_stale_profile_signals
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_stale_profile_signals_insert_access
  ON public.accelerator_stale_profile_signals;
CREATE POLICY accelerator_stale_profile_signals_insert_access
  ON public.accelerator_stale_profile_signals
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_stale_profile_signals_update_access
  ON public.accelerator_stale_profile_signals;
CREATE POLICY accelerator_stale_profile_signals_update_access
  ON public.accelerator_stale_profile_signals
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );
