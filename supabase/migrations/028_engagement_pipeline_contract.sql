-- ============================================================================
-- 028: Engagement Pipeline Contract
-- ============================================================================
-- Adds explicit candidate resolution, block drafts/nodes/revisions,
-- and render build dependency tracking.

-- --------------------------------------------------------------------------
-- 1. Candidate / queue decision records
-- --------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS extraction_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  engagement_id UUID NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  integration_id UUID REFERENCES engagement_integrations(id) ON DELETE SET NULL,
  source_item_revision_id TEXT NOT NULL,
  candidate_hash TEXT NOT NULL,
  suggested_room_key TEXT,
  suggested_block_type TEXT,
  proposed_title TEXT,
  proposed_summary TEXT,
  proposed_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved_new', 'approved_merge', 'rejected', 'superseded', 'reverted')),
  superseded_by_candidate_id UUID REFERENCES extraction_candidates(id) ON DELETE SET NULL,
  resolved_block_id UUID REFERENCES engagement_blocks(id) ON DELETE SET NULL,
  resolved_revision_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_extraction_candidates_engagement
  ON extraction_candidates(engagement_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_extraction_candidates_status
  ON extraction_candidates(status, engagement_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_extraction_candidates_hash
  ON extraction_candidates(engagement_id, source_item_revision_id, candidate_hash);

CREATE TABLE IF NOT EXISTS candidate_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES extraction_candidates(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_candidate_events_candidate
  ON candidate_events(candidate_id, created_at DESC);

-- --------------------------------------------------------------------------
-- 2. Canonical block metadata for authoring/render state
-- --------------------------------------------------------------------------

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS semantic_summary TEXT;

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS plain_text TEXT;

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS asset_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS has_unpublished_changes BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS render_state_version INTEGER NOT NULL DEFAULT 1;

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS archived_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS current_draft_id UUID;

ALTER TABLE engagement_blocks
  ADD COLUMN IF NOT EXISTS current_revision_id UUID;

-- --------------------------------------------------------------------------
-- 3. Mutable authoring drafts
-- --------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS engagement_block_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id UUID NOT NULL REFERENCES engagement_blocks(id) ON DELETE CASCADE,
  base_revision_id UUID,
  editor_schema_version INTEGER NOT NULL DEFAULT 1,
  plain_text TEXT,
  preview_text TEXT,
  node_count INTEGER NOT NULL DEFAULT 0,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_block_drafts_block_id
  ON engagement_block_drafts(block_id);

CREATE TABLE IF NOT EXISTS engagement_block_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id UUID NOT NULL REFERENCES engagement_block_drafts(id) ON DELETE CASCADE,
  parent_node_id UUID REFERENCES engagement_block_nodes(id) ON DELETE CASCADE,
  node_type TEXT NOT NULL,
  rank TEXT NOT NULL,
  text_content TEXT,
  props JSONB NOT NULL DEFAULT '{}'::jsonb,
  asset_id UUID REFERENCES engagement_block_assets(id) ON DELETE SET NULL,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_block_nodes_draft_rank
  ON engagement_block_nodes(draft_id, rank);

CREATE INDEX IF NOT EXISTS idx_block_nodes_parent
  ON engagement_block_nodes(parent_node_id);

-- --------------------------------------------------------------------------
-- 4. Immutable block revisions
-- --------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS engagement_block_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id UUID NOT NULL REFERENCES engagement_blocks(id) ON DELETE CASCADE,
  draft_id UUID REFERENCES engagement_block_drafts(id) ON DELETE SET NULL,
  revision_number INTEGER NOT NULL,
  reason TEXT NOT NULL DEFAULT 'checkpoint',
  editor_schema_version INTEGER NOT NULL DEFAULT 1,
  title TEXT,
  semantic_summary TEXT,
  plain_text TEXT,
  preview_text TEXT,
  source_mode TEXT NOT NULL DEFAULT 'manual'
    CHECK (source_mode IN ('manual', 'ingestion', 'mixed')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(block_id, revision_number)
);

CREATE INDEX IF NOT EXISTS idx_block_revisions_block
  ON engagement_block_revisions(block_id, revision_number DESC);

CREATE TABLE IF NOT EXISTS engagement_block_revision_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  revision_id UUID NOT NULL REFERENCES engagement_block_revisions(id) ON DELETE CASCADE,
  source_node_id UUID,
  parent_source_node_id UUID,
  node_type TEXT NOT NULL,
  rank TEXT NOT NULL,
  text_content TEXT,
  props JSONB NOT NULL DEFAULT '{}'::jsonb,
  asset_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_block_revision_nodes_revision
  ON engagement_block_revision_nodes(revision_id, rank);

CREATE TABLE IF NOT EXISTS engagement_block_revision_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  revision_id UUID NOT NULL REFERENCES engagement_block_revisions(id) ON DELETE CASCADE,
  source_asset_id UUID,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('image', 'document', 'file', 'link')),
  label TEXT NOT NULL,
  url TEXT,
  storage_path TEXT,
  mime_type TEXT,
  file_name TEXT,
  file_size BIGINT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_block_revision_assets_revision
  ON engagement_block_revision_assets(revision_id, order_index);

-- --------------------------------------------------------------------------
-- 5. Render builds and dependency graph
-- --------------------------------------------------------------------------

ALTER TABLE engagement_renders
  ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'live'
  CHECK (mode IN ('live', 'frozen'));

ALTER TABLE engagement_renders
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'fresh'
  CHECK (status IN ('fresh', 'stale', 'building', 'failed'));

ALTER TABLE engagement_renders
  ADD COLUMN IF NOT EXISTS stale_since TIMESTAMPTZ;

ALTER TABLE engagement_renders
  ADD COLUMN IF NOT EXISTS current_build_id UUID;

ALTER TABLE engagement_renders
  ADD COLUMN IF NOT EXISTS published_build_id UUID;

CREATE TABLE IF NOT EXISTS render_builds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  render_id UUID NOT NULL REFERENCES engagement_renders(id) ON DELETE CASCADE,
  build_number INTEGER NOT NULL,
  template_version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'building'
    CHECK (status IN ('building', 'fresh', 'failed')),
  output_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  output_html TEXT,
  based_on_revision_set_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  UNIQUE(render_id, build_number)
);

CREATE INDEX IF NOT EXISTS idx_render_builds_render
  ON render_builds(render_id, build_number DESC);

CREATE TABLE IF NOT EXISTS render_dependencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  build_id UUID NOT NULL REFERENCES render_builds(id) ON DELETE CASCADE,
  render_id UUID NOT NULL REFERENCES engagement_renders(id) ON DELETE CASCADE,
  room_id UUID REFERENCES engagement_rooms(id) ON DELETE SET NULL,
  block_id UUID NOT NULL REFERENCES engagement_blocks(id) ON DELETE CASCADE,
  block_revision_id UUID NOT NULL REFERENCES engagement_block_revisions(id) ON DELETE CASCADE,
  dependency_role TEXT NOT NULL DEFAULT 'primary'
    CHECK (dependency_role IN ('primary', 'supporting', 'featured')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_render_dependencies_render
  ON render_dependencies(render_id, block_id);

CREATE INDEX IF NOT EXISTS idx_render_dependencies_build
  ON render_dependencies(build_id, block_revision_id);

-- Add circular FKs after tables exist
DO $$
BEGIN
  ALTER TABLE engagement_blocks
    ADD CONSTRAINT engagement_blocks_current_draft_fk
    FOREIGN KEY (current_draft_id) REFERENCES engagement_block_drafts(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE engagement_blocks
    ADD CONSTRAINT engagement_blocks_current_revision_fk
    FOREIGN KEY (current_revision_id) REFERENCES engagement_block_revisions(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE engagement_renders
    ADD CONSTRAINT engagement_renders_current_build_fk
    FOREIGN KEY (current_build_id) REFERENCES render_builds(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE engagement_renders
    ADD CONSTRAINT engagement_renders_published_build_fk
    FOREIGN KEY (published_build_id) REFERENCES render_builds(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- --------------------------------------------------------------------------
-- 6. RLS
-- --------------------------------------------------------------------------

ALTER TABLE extraction_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE engagement_block_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE engagement_block_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE engagement_block_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE engagement_block_revision_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE engagement_block_revision_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE render_builds ENABLE ROW LEVEL SECURITY;
ALTER TABLE render_dependencies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS extraction_candidates_access ON extraction_candidates;
CREATE POLICY extraction_candidates_access ON extraction_candidates
  FOR ALL USING (public.user_has_engagement_access(engagement_id));

DROP POLICY IF EXISTS candidate_events_access ON candidate_events;
CREATE POLICY candidate_events_access ON candidate_events
  FOR ALL USING (
    candidate_id IN (
      SELECT id FROM extraction_candidates ec
      WHERE public.user_has_engagement_access(ec.engagement_id)
    )
  );

DROP POLICY IF EXISTS engagement_block_drafts_access ON engagement_block_drafts;
CREATE POLICY engagement_block_drafts_access ON engagement_block_drafts
  FOR ALL USING (
    block_id IN (
      SELECT eb.id
      FROM engagement_blocks eb
      JOIN engagement_rooms er ON eb.room_id = er.id
      WHERE public.user_has_engagement_access(er.engagement_id)
    )
  );

DROP POLICY IF EXISTS engagement_block_nodes_access ON engagement_block_nodes;
CREATE POLICY engagement_block_nodes_access ON engagement_block_nodes
  FOR ALL USING (
    draft_id IN (
      SELECT draft.id
      FROM engagement_block_drafts draft
      JOIN engagement_blocks eb ON draft.block_id = eb.id
      JOIN engagement_rooms er ON eb.room_id = er.id
      WHERE public.user_has_engagement_access(er.engagement_id)
    )
  );

DROP POLICY IF EXISTS engagement_block_revisions_access ON engagement_block_revisions;
CREATE POLICY engagement_block_revisions_access ON engagement_block_revisions
  FOR ALL USING (
    block_id IN (
      SELECT eb.id
      FROM engagement_blocks eb
      JOIN engagement_rooms er ON eb.room_id = er.id
      WHERE public.user_has_engagement_access(er.engagement_id)
    )
  );

DROP POLICY IF EXISTS engagement_block_revision_nodes_access ON engagement_block_revision_nodes;
CREATE POLICY engagement_block_revision_nodes_access ON engagement_block_revision_nodes
  FOR ALL USING (
    revision_id IN (
      SELECT revision.id
      FROM engagement_block_revisions revision
      JOIN engagement_blocks eb ON revision.block_id = eb.id
      JOIN engagement_rooms er ON eb.room_id = er.id
      WHERE public.user_has_engagement_access(er.engagement_id)
    )
  );

DROP POLICY IF EXISTS engagement_block_revision_assets_access ON engagement_block_revision_assets;
CREATE POLICY engagement_block_revision_assets_access ON engagement_block_revision_assets
  FOR ALL USING (
    revision_id IN (
      SELECT revision.id
      FROM engagement_block_revisions revision
      JOIN engagement_blocks eb ON revision.block_id = eb.id
      JOIN engagement_rooms er ON eb.room_id = er.id
      WHERE public.user_has_engagement_access(er.engagement_id)
    )
  );

DROP POLICY IF EXISTS render_builds_access ON render_builds;
CREATE POLICY render_builds_access ON render_builds
  FOR ALL USING (
    render_id IN (
      SELECT render.id
      FROM engagement_renders render
      JOIN engagements e ON render.engagement_id = e.id
      WHERE public.user_has_engagement_access(e.id)
    )
  );

DROP POLICY IF EXISTS render_dependencies_access ON render_dependencies;
CREATE POLICY render_dependencies_access ON render_dependencies
  FOR ALL USING (
    render_id IN (
      SELECT render.id
      FROM engagement_renders render
      JOIN engagements e ON render.engagement_id = e.id
      WHERE public.user_has_engagement_access(e.id)
    )
  );
