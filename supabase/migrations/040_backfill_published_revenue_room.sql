-- Backfill published revenue-room snapshots for already-published portals.
-- This keeps older published portals working with the new published-only
-- public route without requiring a manual republish.

UPDATE engagements
SET portal_state = jsonb_set(
  jsonb_set(
    portal_state,
    '{publishedRevenueRoom}',
    COALESCE(portal_state->'revenueRoom', 'null'::jsonb),
    true
  ),
  '{publishedRevenueRoomPresentation}',
  COALESCE(portal_state->'revenueRoomPresentation', 'null'::jsonb),
  true
)
WHERE portal_state IS NOT NULL
  AND jsonb_typeof(portal_state) = 'object'
  AND portal_state ? 'publishedAt'
  AND COALESCE(portal_state->>'publishedAt', '') <> ''
  AND NOT (portal_state ? 'publishedRevenueRoom');
