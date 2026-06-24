-- Live Deal Room V1 verification queries
-- Replace the UUID in the target CTE with the engagement you want to inspect.

WITH target AS (
  SELECT '00000000-0000-0000-0000-000000000000'::uuid AS engagement_id
)
SELECT
  e.id,
  e.slug,
  e.name,
  e.phase,
  e.updated_at,
  e.portal_state -> 'liveSignals' AS live_signals,
  e.portal_state -> 'documentGeneration' AS document_generation
FROM engagements e
JOIN target t ON t.engagement_id = e.id;

WITH target AS (
  SELECT '00000000-0000-0000-0000-000000000000'::uuid AS engagement_id
)
SELECT
  (SELECT count(*) FROM consent_grants cg JOIN target t ON t.engagement_id = cg.engagement_id) AS consent_grants,
  (SELECT count(*) FROM engagement_observation_sources eos JOIN target t ON t.engagement_id = eos.engagement_id) AS observation_sources,
  (SELECT count(*) FROM raw_observations ro JOIN target t ON t.engagement_id = ro.engagement_id) AS raw_observations,
  (SELECT count(*) FROM intelligence_signals s JOIN target t ON t.engagement_id = s.engagement_id) AS intelligence_signals,
  (SELECT count(*) FROM document_generation_runs dgr JOIN target t ON t.engagement_id = dgr.engagement_id) AS document_generation_runs;

WITH target AS (
  SELECT '00000000-0000-0000-0000-000000000000'::uuid AS engagement_id
)
SELECT
  ro.id,
  ro.observation_type,
  ro.provider,
  ro.external_id,
  ro.status,
  ro.occurred_at,
  ro.received_at,
  ro.updated_at,
  ro.processing_error
FROM raw_observations ro
JOIN target t ON t.engagement_id = ro.engagement_id
ORDER BY ro.created_at DESC
LIMIT 20;

WITH target AS (
  SELECT '00000000-0000-0000-0000-000000000000'::uuid AS engagement_id
)
SELECT
  s.signal_type,
  s.status,
  count(*) AS count
FROM intelligence_signals s
JOIN target t ON t.engagement_id = s.engagement_id
GROUP BY s.signal_type, s.status
ORDER BY s.signal_type, s.status;

WITH target AS (
  SELECT '00000000-0000-0000-0000-000000000000'::uuid AS engagement_id
)
SELECT
  s.id,
  s.signal_type,
  s.status,
  s.confidence,
  s.title,
  s.body,
  s.created_at
FROM intelligence_signals s
JOIN target t ON t.engagement_id = s.engagement_id
ORDER BY s.created_at DESC
LIMIT 20;

WITH target AS (
  SELECT '00000000-0000-0000-0000-000000000000'::uuid AS engagement_id
)
SELECT
  dgr.id,
  dgr.provider_kind,
  dgr.output_kind,
  dgr.status,
  dgr.created_at,
  dgr.completed_at,
  dgr.approved_at,
  dgr.error
FROM document_generation_runs dgr
JOIN target t ON t.engagement_id = dgr.engagement_id
ORDER BY dgr.created_at DESC
LIMIT 20;

-- Duplicate observation fingerprint check
SELECT
  source_id,
  raw_content_hash,
  count(*) AS duplicate_count
FROM raw_observations
GROUP BY source_id, raw_content_hash
HAVING count(*) > 1
ORDER BY duplicate_count DESC;

-- Stuck work-item check
SELECT
  'raw_observations' AS source,
  ro.id,
  ro.engagement_id,
  ro.status,
  ro.updated_at
FROM raw_observations ro
WHERE ro.status = 'processing'
  AND ro.updated_at < now() - interval '15 minutes'
UNION ALL
SELECT
  'document_generation_runs' AS source,
  dgr.id,
  dgr.engagement_id,
  dgr.status,
  dgr.updated_at
FROM document_generation_runs dgr
WHERE dgr.status = 'running'
  AND dgr.updated_at < now() - interval '15 minutes'
ORDER BY updated_at ASC;
