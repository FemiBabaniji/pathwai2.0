ALTER TABLE engagement_renders
  ADD COLUMN IF NOT EXISTS family_key TEXT;

ALTER TABLE engagement_renders
  ADD COLUMN IF NOT EXISTS version_number INTEGER NOT NULL DEFAULT 1;

ALTER TABLE engagement_renders
  ADD COLUMN IF NOT EXISTS latest_in_family BOOLEAN NOT NULL DEFAULT true;

UPDATE engagement_renders
SET family_key = COALESCE(family_key, intent || ':' || COALESCE(forked_from_template::text, 'default'))
WHERE family_key IS NULL;

WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY engagement_id, family_key
      ORDER BY created_at DESC, id DESC
    ) AS reverse_rank,
    ROW_NUMBER() OVER (
      PARTITION BY engagement_id, family_key
      ORDER BY created_at ASC, id ASC
    ) AS version_rank
  FROM engagement_renders
)
UPDATE engagement_renders er
SET
  version_number = ranked.version_rank,
  latest_in_family = ranked.reverse_rank = 1
FROM ranked
WHERE ranked.id = er.id;

CREATE INDEX IF NOT EXISTS idx_engagement_renders_family_key
  ON engagement_renders(engagement_id, family_key, latest_in_family);
