-- ============================================================================
-- 123: Accelerator rollout automation requests
-- ============================================================================
-- Persists bounded rollout-automation requests so background jobs can respect
-- cooldown windows and operators can audit what the rollout runtime created.

CREATE TABLE IF NOT EXISTS public.accelerator_rollout_automation_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  rule_id TEXT NOT NULL,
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
  audience TEXT NOT NULL
    CHECK (audience IN ('founder', 'operator')),
  portal_id UUID REFERENCES public.engagements(id) ON DELETE CASCADE,
  target_widget_id TEXT,
  summary TEXT NOT NULL,
  rationale TEXT NOT NULL,
  dedupe_key TEXT NOT NULL,
  experiment_key TEXT,
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'campaign_drafted', 'acknowledged', 'completed', 'dismissed')),
  campaign_id UUID REFERENCES public.accelerator_founder_notification_campaigns(id) ON DELETE SET NULL,
  trigger_count INTEGER NOT NULL DEFAULT 1 CHECK (trigger_count >= 1),
  last_triggered_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CHECK (length(trim(rule_id)) > 0),
  CHECK (length(trim(summary)) > 0),
  CHECK (length(trim(rationale)) > 0),
  CHECK (length(trim(dedupe_key)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS accelerator_rollout_automation_requests_tenant_dedupe_idx
  ON public.accelerator_rollout_automation_requests (tenant_id, dedupe_key);

CREATE INDEX IF NOT EXISTS accelerator_rollout_automation_requests_tenant_status_idx
  ON public.accelerator_rollout_automation_requests (tenant_id, status, last_triggered_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_rollout_automation_requests_portal_idx
  ON public.accelerator_rollout_automation_requests (portal_id, last_triggered_at DESC);

DROP TRIGGER IF EXISTS accelerator_rollout_automation_requests_updated_at
  ON public.accelerator_rollout_automation_requests;
CREATE TRIGGER accelerator_rollout_automation_requests_updated_at
  BEFORE UPDATE ON public.accelerator_rollout_automation_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_rollout_automation_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_rollout_automation_requests_select_access
  ON public.accelerator_rollout_automation_requests;
CREATE POLICY accelerator_rollout_automation_requests_select_access
  ON public.accelerator_rollout_automation_requests
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_rollout_automation_requests_insert_access
  ON public.accelerator_rollout_automation_requests;
CREATE POLICY accelerator_rollout_automation_requests_insert_access
  ON public.accelerator_rollout_automation_requests
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_rollout_automation_requests_update_access
  ON public.accelerator_rollout_automation_requests;
CREATE POLICY accelerator_rollout_automation_requests_update_access
  ON public.accelerator_rollout_automation_requests
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );
