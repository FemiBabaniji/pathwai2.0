-- ============================================================================
-- 023: Notion Integrations
-- ============================================================================
-- Add Notion as a first-class integration provider and document ingestion source

ALTER TABLE engagement_integrations
  DROP CONSTRAINT IF EXISTS engagement_integrations_integration_type_check;

ALTER TABLE engagement_integrations
  ADD CONSTRAINT engagement_integrations_integration_type_check
  CHECK (integration_type IN ('gmail', 'outlook', 'slack', 'discord', 'meeting', 'notion'));

ALTER TABLE ingestion_queue
  DROP CONSTRAINT IF EXISTS ingestion_queue_source_type_check;

ALTER TABLE ingestion_queue
  ADD CONSTRAINT ingestion_queue_source_type_check
  CHECK (source_type IN ('email', 'meeting', 'slack', 'discord', 'document'));
