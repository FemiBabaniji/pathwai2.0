-- ============================================================================
-- 122: Accelerator rollout controls and bounded automation rules
-- ============================================================================
-- Adds tenant-scoped rollout controls plus constrained operator automation-rule
-- storage for the founder networking portal system.

CREATE TABLE IF NOT EXISTS public.accelerator_tenant_rollout_controls (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  rollout_state TEXT NOT NULL DEFAULT 'enabled'
    CHECK (rollout_state IN ('disabled', 'internal_only', 'pilot', 'enabled', 'paused')),
  enabled_feature_keys TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  paused_feature_keys TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  experiment_controls_json JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(experiment_controls_json) = 'array'),
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_tenant_rollout_controls_state_idx
  ON public.accelerator_tenant_rollout_controls (rollout_state, updated_at DESC);

DROP TRIGGER IF EXISTS accelerator_tenant_rollout_controls_updated_at
  ON public.accelerator_tenant_rollout_controls;
CREATE TRIGGER accelerator_tenant_rollout_controls_updated_at
  BEFORE UPDATE ON public.accelerator_tenant_rollout_controls
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_tenant_rollout_controls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_tenant_rollout_controls_select_access
  ON public.accelerator_tenant_rollout_controls;
CREATE POLICY accelerator_tenant_rollout_controls_select_access
  ON public.accelerator_tenant_rollout_controls
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_rollout_controls_insert_access
  ON public.accelerator_tenant_rollout_controls;
CREATE POLICY accelerator_tenant_rollout_controls_insert_access
  ON public.accelerator_tenant_rollout_controls
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_tenant_rollout_controls_update_access
  ON public.accelerator_tenant_rollout_controls;
CREATE POLICY accelerator_tenant_rollout_controls_update_access
  ON public.accelerator_tenant_rollout_controls
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  );

CREATE TABLE IF NOT EXISTS public.accelerator_operator_automation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  trigger TEXT NOT NULL
    CHECK (trigger IN (
      'profile_became_stale',
      'proposal_pending_too_long',
      'portal_ready',
      'onboarding_step_incomplete',
      'no_match_signals_detected'
    )),
  action TEXT NOT NULL
    CHECK (action IN (
      'send_notification',
      'enqueue_campaign',
      'create_operator_task',
      'request_context_update'
    )),
  audience TEXT NOT NULL DEFAULT 'founder'
    CHECK (audience IN ('founder', 'operator')),
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  cooldown_hours INTEGER NOT NULL DEFAULT 72
    CHECK (cooldown_hours >= 0 AND cooldown_hours <= 24 * 90),
  target_widget_id TEXT,
  experiment_key TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_operator_automation_rules_tenant_enabled_idx
  ON public.accelerator_operator_automation_rules (tenant_id, is_enabled, trigger);

CREATE UNIQUE INDEX IF NOT EXISTS accelerator_operator_automation_rules_unique_rule_idx
  ON public.accelerator_operator_automation_rules (
    tenant_id,
    trigger,
    action,
    audience,
    COALESCE(target_widget_id, '')
  );

DROP TRIGGER IF EXISTS accelerator_operator_automation_rules_updated_at
  ON public.accelerator_operator_automation_rules;
CREATE TRIGGER accelerator_operator_automation_rules_updated_at
  BEFORE UPDATE ON public.accelerator_operator_automation_rules
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_operator_automation_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_operator_automation_rules_select_access
  ON public.accelerator_operator_automation_rules;
CREATE POLICY accelerator_operator_automation_rules_select_access
  ON public.accelerator_operator_automation_rules
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_operator_automation_rules_insert_access
  ON public.accelerator_operator_automation_rules;
CREATE POLICY accelerator_operator_automation_rules_insert_access
  ON public.accelerator_operator_automation_rules
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_operator_automation_rules_update_access
  ON public.accelerator_operator_automation_rules;
CREATE POLICY accelerator_operator_automation_rules_update_access
  ON public.accelerator_operator_automation_rules
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  );
