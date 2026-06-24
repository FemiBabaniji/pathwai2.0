-- ============================================================================
-- 128: Accelerator founder campaign Discord channel support
-- ============================================================================
-- Expands founder campaign deliveries so the audited delivery log can record
-- Discord-agent sends alongside email sends.

ALTER TABLE public.accelerator_founder_campaign_deliveries
  DROP CONSTRAINT IF EXISTS accelerator_founder_campaign_deliveries_channel_check;

ALTER TABLE public.accelerator_founder_campaign_deliveries
  ADD CONSTRAINT accelerator_founder_campaign_deliveries_channel_check
    CHECK (channel IN ('email', 'discord'));
