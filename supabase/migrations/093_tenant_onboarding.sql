-- ============================================================================
-- 093: Tenant onboarding progress
-- ============================================================================
-- Adds:
-- - tenant_onboarding_progress, one row per tenant tracking which "first 5
--   minutes" steps have been explicitly completed by the owner. Some steps
--   (team_invited, first_engagement) derive from system state at read time;
--   others (workspace_named, branding_set, integration_connected) are
--   explicit checklist toggles.
-- - dismissed_banner_at lets owners hide the persistent "complete your setup"
--   CTA on the dashboard without forcing checklist completion.
-- - RLS scoped to tenant owner/admin; service-role can write from cron jobs
--   (no auto-completion currently, but future).
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.tenant_onboarding_progress (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  dismissed_banner_at TIMESTAMPTZ,
  completed_step_keys JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT tenant_onboarding_progress_completed_step_keys_is_array
    CHECK (jsonb_typeof(completed_step_keys) = 'array')
);

CREATE INDEX IF NOT EXISTS tenant_onboarding_progress_completed_at_idx
  ON public.tenant_onboarding_progress(completed_at)
  WHERE completed_at IS NULL;

ALTER TABLE public.tenant_onboarding_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_onboarding_progress_select_managers ON public.tenant_onboarding_progress;
CREATE POLICY tenant_onboarding_progress_select_managers ON public.tenant_onboarding_progress
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.tenants
      WHERE tenants.id = tenant_onboarding_progress.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.tenant_members
      WHERE tenant_members.tenant_id = tenant_onboarding_progress.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  );

DROP POLICY IF EXISTS tenant_onboarding_progress_upsert_managers ON public.tenant_onboarding_progress;
CREATE POLICY tenant_onboarding_progress_upsert_managers ON public.tenant_onboarding_progress
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenants
      WHERE tenants.id = tenant_onboarding_progress.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.tenant_members
      WHERE tenant_members.tenant_id = tenant_onboarding_progress.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  );

DROP POLICY IF EXISTS tenant_onboarding_progress_update_managers ON public.tenant_onboarding_progress;
CREATE POLICY tenant_onboarding_progress_update_managers ON public.tenant_onboarding_progress
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.tenants
      WHERE tenants.id = tenant_onboarding_progress.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.tenant_members
      WHERE tenant_members.tenant_id = tenant_onboarding_progress.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  );

CREATE OR REPLACE FUNCTION public.tenant_onboarding_progress_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tenant_onboarding_progress_set_updated_at ON public.tenant_onboarding_progress;
CREATE TRIGGER tenant_onboarding_progress_set_updated_at
  BEFORE UPDATE ON public.tenant_onboarding_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.tenant_onboarding_progress_set_updated_at();

-- Seed progress rows for existing tenants so the UI has something to read
-- against on day-one. Owners of these tenants already finished their initial
-- setup — mark all required steps complete and stamp completed_at.
INSERT INTO public.tenant_onboarding_progress (
  tenant_id,
  started_at,
  completed_at,
  completed_step_keys
)
SELECT
  t.id,
  COALESCE(t.created_at, now()),
  COALESCE(t.created_at, now()),
  '["workspace_named","branding_set","team_invited","first_engagement"]'::jsonb
FROM public.tenants t
WHERE NOT EXISTS (
  SELECT 1 FROM public.tenant_onboarding_progress p
  WHERE p.tenant_id = t.id
)
ON CONFLICT (tenant_id) DO NOTHING;
