-- ============================================================================
-- 124: Extend accelerator rollout automation request lifecycle statuses
-- ============================================================================
-- Keeps existing environments in sync with the expanded request lifecycle used
-- by the shared rollout automation runtime and operator workspace.

ALTER TABLE public.accelerator_rollout_automation_requests
  DROP CONSTRAINT IF EXISTS accelerator_rollout_automation_requests_status_check;

ALTER TABLE public.accelerator_rollout_automation_requests
  ADD CONSTRAINT accelerator_rollout_automation_requests_status_check
  CHECK (status IN (
    'requested',
    'campaign_drafted',
    'acknowledged',
    'completed',
    'dismissed'
  ));
