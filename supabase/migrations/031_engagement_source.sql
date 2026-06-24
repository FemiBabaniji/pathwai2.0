-- ============================================================================
-- 031: Engagement Source
-- ============================================================================
-- Persists CRM / lead source on the engagement itself so it can drive
-- gallery search, filtering, and analytics instead of living only in events.

ALTER TABLE engagements
  ADD COLUMN IF NOT EXISTS source TEXT;

CREATE INDEX IF NOT EXISTS engagements_source_idx ON engagements(source);

CREATE OR REPLACE VIEW engagement_summary AS
SELECT
  e.id,
  e.slug,
  e.name,
  e.phase,
  e.value,
  e.currency,
  e.start_date,
  e.end_date,
  e.owner_id,
  e.created_at,
  e.updated_at,
  c.id AS client_id,
  c.name AS client_name,
  c.logo_url AS client_logo_url,
  (SELECT COUNT(*) FROM engagement_rooms er WHERE er.engagement_id = e.id) AS room_count,
  (SELECT COUNT(*) FROM engagement_participants ep WHERE ep.engagement_id = e.id) AS participant_count,
  (SELECT MAX(ee.created_at) FROM engagement_events ee WHERE ee.engagement_id = e.id) AS last_activity_at,
  e.source
FROM engagements e
LEFT JOIN clients c ON e.client_id = c.id;
