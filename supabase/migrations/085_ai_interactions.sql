-- ============================================================================
-- 083: AI interactions audit + budget support
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.ai_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  provider TEXT,
  model TEXT,
  purpose TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('succeeded', 'failed', 'blocked_opt_out', 'blocked_budget')),
  tokens_in INTEGER NOT NULL DEFAULT 0 CHECK (tokens_in >= 0),
  tokens_out INTEGER NOT NULL DEFAULT 0 CHECK (tokens_out >= 0),
  cost_usd NUMERIC(12, 6) NOT NULL DEFAULT 0 CHECK (cost_usd >= 0),
  budget_limit_usd NUMERIC(12, 6),
  budget_spend_before_usd NUMERIC(12, 6) NOT NULL DEFAULT 0 CHECK (budget_spend_before_usd >= 0),
  budget_spend_after_usd NUMERIC(12, 6) NOT NULL DEFAULT 0 CHECK (budget_spend_after_usd >= 0),
  soft_alert_triggered BOOLEAN NOT NULL DEFAULT false,
  error_message TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_interactions_tenant_created_idx
  ON public.ai_interactions (tenant_id, created_at DESC);

ALTER TABLE public.ai_interactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ai_interactions_select_access ON public.ai_interactions;
CREATE POLICY ai_interactions_select_access ON public.ai_interactions
  FOR SELECT
  USING (
    public.is_platform_admin()
    OR (
      tenant_id IS NOT NULL
      AND public.user_has_tenant_access(tenant_id)
    )
  );

DROP POLICY IF EXISTS ai_interactions_insert_service_role_only ON public.ai_interactions;
CREATE POLICY ai_interactions_insert_service_role_only ON public.ai_interactions
  FOR INSERT
  WITH CHECK (auth.role() = 'service_role');
