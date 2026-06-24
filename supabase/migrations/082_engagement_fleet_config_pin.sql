-- ============================================================================
-- 082: Engagement fleet-config pin
-- ============================================================================

ALTER TABLE public.engagements
  ADD COLUMN IF NOT EXISTS fleet_config_pin_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS engagements_tenant_fleet_config_pin_idx
  ON public.engagements (tenant_id, fleet_id, fleet_config_pin_at);
