-- ============================================================================
-- 030: Engagement References
-- ============================================================================
-- Stores curated evidence references separately from promotion/truth creation.

CREATE TABLE IF NOT EXISTS engagement_reference_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  engagement_id UUID NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  evidence_item_id UUID NOT NULL REFERENCES ingestion_queue(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (engagement_id, evidence_item_id)
);

CREATE INDEX IF NOT EXISTS idx_engagement_reference_items_engagement
  ON engagement_reference_items(engagement_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_engagement_reference_items_evidence
  ON engagement_reference_items(evidence_item_id);

ALTER TABLE engagement_reference_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS engagement_reference_items_access ON engagement_reference_items;
CREATE POLICY engagement_reference_items_access
  ON engagement_reference_items
  FOR ALL
  USING (true)
  WITH CHECK (true);
