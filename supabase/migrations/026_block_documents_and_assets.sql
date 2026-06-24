-- ============================================================================
-- 026: Block Documents and Assets
-- ============================================================================
-- Turns engagement blocks into document-backed units with attachments metadata.

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS title TEXT;

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS preview_text TEXT;

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS editor_doc JSONB NOT NULL DEFAULT '{"type":"doc","nodes":[]}'::jsonb;

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS source_mode TEXT NOT NULL DEFAULT 'manual'
  CHECK (source_mode IN ('manual', 'ingestion', 'mixed'));

ALTER TABLE engagement_block_versions
  ADD COLUMN IF NOT EXISTS title TEXT;

ALTER TABLE engagement_block_versions
  ADD COLUMN IF NOT EXISTS preview_text TEXT;

ALTER TABLE engagement_block_versions
  ADD COLUMN IF NOT EXISTS editor_doc JSONB NOT NULL DEFAULT '{"type":"doc","nodes":[]}'::jsonb;

ALTER TABLE engagement_block_versions
  ADD COLUMN IF NOT EXISTS source_mode TEXT NOT NULL DEFAULT 'manual'
  CHECK (source_mode IN ('manual', 'ingestion', 'mixed'));

CREATE TABLE IF NOT EXISTS engagement_block_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id UUID NOT NULL REFERENCES engagement_blocks(id) ON DELETE CASCADE,
  version_id UUID REFERENCES engagement_block_versions(id) ON DELETE SET NULL,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('image', 'document', 'file', 'link')),
  label TEXT NOT NULL,
  url TEXT,
  storage_path TEXT,
  mime_type TEXT,
  file_name TEXT,
  file_size BIGINT,
  metadata JSONB DEFAULT '{}'::jsonb,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_engagement_block_assets_block_id
  ON engagement_block_assets(block_id, order_index);

CREATE OR REPLACE FUNCTION archive_block_version()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.title IS DISTINCT FROM NEW.title
    OR OLD.content IS DISTINCT FROM NEW.content
    OR OLD.preview_text IS DISTINCT FROM NEW.preview_text
    OR OLD.editor_doc IS DISTINCT FROM NEW.editor_doc
    OR OLD.metadata IS DISTINCT FROM NEW.metadata
    OR OLD.source_mode IS DISTINCT FROM NEW.source_mode THEN
    INSERT INTO engagement_block_versions (
      block_id,
      version,
      title,
      content,
      preview_text,
      editor_doc,
      metadata,
      source_mode,
      changed_by,
      changed_by_type,
      changed_at
    )
    VALUES (
      OLD.id,
      OLD.version,
      OLD.title,
      OLD.content,
      OLD.preview_text,
      OLD.editor_doc,
      OLD.metadata,
      OLD.source_mode,
      OLD.updated_by,
      OLD.updated_by_type,
      OLD.updated_at
    );
  END IF;

  NEW.version := OLD.version + 1;
  NEW.updated_at := now();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

ALTER TABLE engagement_blocks
DROP CONSTRAINT IF EXISTS valid_block_type;

ALTER TABLE engagement_blocks
ADD CONSTRAINT valid_block_type CHECK (
  block_type IN (
    'text',
    'decision',
    'file',
    'outcome',
    'transcript',
    'channel_message',
    'note',
    'summary',
    'metric',
    'milestone',
    'risk',
    'status',
    'deliverable'
  )
);

ALTER TABLE engagement_block_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS engagement_block_assets_access ON engagement_block_assets;
CREATE POLICY engagement_block_assets_access ON engagement_block_assets
  FOR ALL USING (
    block_id IN (
      SELECT eb.id
      FROM engagement_blocks eb
      JOIN engagement_rooms er ON eb.room_id = er.id
      WHERE public.user_has_engagement_access(er.engagement_id)
    )
  );
