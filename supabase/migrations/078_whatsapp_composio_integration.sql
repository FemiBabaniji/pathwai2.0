ALTER TABLE engagement_integrations
  DROP CONSTRAINT IF EXISTS engagement_integrations_integration_type_check;

ALTER TABLE engagement_integrations
  ADD CONSTRAINT engagement_integrations_integration_type_check
  CHECK (integration_type IN ('gmail', 'outlook', 'slack', 'discord', 'meeting', 'whatsapp', 'notion'));
