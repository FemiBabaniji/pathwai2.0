-- ============================================================================
-- 139: Accelerator founder campaign portal delivery channel
-- ============================================================================
-- Expands founder campaign templates and deliveries to support portal-native
-- questionnaire requests in addition to email and Discord delivery.

ALTER TABLE public.accelerator_founder_campaign_deliveries
  DROP CONSTRAINT IF EXISTS accelerator_founder_campaign_deliveries_channel_check;

ALTER TABLE public.accelerator_founder_campaign_deliveries
  ADD CONSTRAINT accelerator_founder_campaign_deliveries_channel_check
    CHECK (channel IN ('email', 'discord', 'portal'));

ALTER TABLE public.accelerator_founder_campaign_templates
  DROP CONSTRAINT IF EXISTS accelerator_founder_campaign_templates_delivery_channel_check;

ALTER TABLE public.accelerator_founder_campaign_templates
  ADD CONSTRAINT accelerator_founder_campaign_templates_delivery_channel_check
    CHECK (delivery_channel IN ('email', 'discord', 'portal'));
