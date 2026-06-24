-- ============================================================================
-- 111: Accelerator portfolio proposal projections
-- ============================================================================
-- Mirrors founder proposal lifecycle state into a durable accelerator-scoped
-- projection so founder/operator review surfaces do not have to depend only on
-- embedded portal_state reads.

CREATE TABLE IF NOT EXISTS public.accelerator_portfolio_proposal_projections (
  proposal_id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  source_submission_id UUID,
  status TEXT NOT NULL
    CHECK (status IN ('proposed', 'edited', 'confirmed', 'rejected', 'reverted')),
  widget_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  summary TEXT NOT NULL,
  input_kind TEXT NOT NULL
    CHECK (input_kind IN ('text', 'document', 'context', 'update')),
  proposal_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(proposal_json) = 'object'),
  source_submission_json JSONB
    CHECK (
      source_submission_json IS NULL
      OR jsonb_typeof(source_submission_json) = 'object'
    ),
  proposal_created_at TIMESTAMPTZ NOT NULL,
  proposal_confirmed_at TIMESTAMPTZ,
  projected_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  last_reason TEXT,
  last_trigger_event_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CHECK (length(trim(summary)) > 0)
);

CREATE INDEX IF NOT EXISTS accelerator_portfolio_proposal_projections_tenant_portal_idx
  ON public.accelerator_portfolio_proposal_projections (tenant_id, portal_id, proposal_created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_portfolio_proposal_projections_status_idx
  ON public.accelerator_portfolio_proposal_projections (tenant_id, status, proposal_created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_portfolio_proposal_projections_submission_idx
  ON public.accelerator_portfolio_proposal_projections (source_submission_id);

DROP TRIGGER IF EXISTS accelerator_portfolio_proposal_projections_updated_at
  ON public.accelerator_portfolio_proposal_projections;
CREATE TRIGGER accelerator_portfolio_proposal_projections_updated_at
  BEFORE UPDATE ON public.accelerator_portfolio_proposal_projections
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_portfolio_proposal_projections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_portfolio_proposal_projections_select_access
  ON public.accelerator_portfolio_proposal_projections;
CREATE POLICY accelerator_portfolio_proposal_projections_select_access
  ON public.accelerator_portfolio_proposal_projections
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_portfolio_proposal_projections_insert_access
  ON public.accelerator_portfolio_proposal_projections;
CREATE POLICY accelerator_portfolio_proposal_projections_insert_access
  ON public.accelerator_portfolio_proposal_projections
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_portfolio_proposal_projections_update_access
  ON public.accelerator_portfolio_proposal_projections;
CREATE POLICY accelerator_portfolio_proposal_projections_update_access
  ON public.accelerator_portfolio_proposal_projections
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );
