-- ============================================================================
-- 215: Scope accelerator document context ingestion to managed objects/members
-- ============================================================================
-- Document Layer uploads are integration inputs, not browser-local files. These
-- columns let the source event, durable asset, context row, chunk rows, Temporal
-- workflow, and retrieval citation point at the same member/managed-object scope.

CREATE TABLE IF NOT EXISTS public.accelerator_document_assets (
  document_asset_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  managed_object_id TEXT REFERENCES public.accelerator_managed_objects(managed_object_id) ON DELETE SET NULL,
  member_id TEXT,
  storage_path TEXT NOT NULL,
  file_ref TEXT NOT NULL,
  processing_file_ref TEXT,
  file_name TEXT NOT NULL,
  content_type TEXT,
  file_size BIGINT,
  content_hash TEXT,
  source_event_id TEXT REFERENCES public.accelerator_source_events(source_event_id) ON DELETE SET NULL,
  temporal_workflow_id TEXT,
  temporal_workflow_run_id TEXT,
  context_id UUID REFERENCES public.accelerator_document_contexts(id) ON DELETE SET NULL,
  chunk_count INTEGER,
  processing_status TEXT NOT NULL DEFAULT 'uploaded'
    CHECK (processing_status IN ('uploaded', 'queued', 'processing', 'ready', 'unsupported', 'error')),
  parser_version TEXT NOT NULL DEFAULT 'coarray.document_parser.2026-05-22.1',
  chunking_version TEXT NOT NULL DEFAULT 'coarray.chunking.2026-05-22.1',
  embedding_model TEXT,
  embedding_dim INTEGER,
  access_policy_snapshot JSONB NOT NULL DEFAULT jsonb_build_object(
    'schema', 'coarray.document_context.access_policy_snapshot',
    'version', 1,
    'scope', 'managed_object'
  ),
  uploaded_by_actor_id TEXT,
  uploaded_by_actor_type TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, storage_path)
);

CREATE INDEX IF NOT EXISTS accelerator_document_assets_scope_idx
  ON public.accelerator_document_assets (tenant_id, portal_id, managed_object_id, member_id, uploaded_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_document_assets_status_idx
  ON public.accelerator_document_assets (tenant_id, processing_status, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_document_assets_source_event_idx
  ON public.accelerator_document_assets (source_event_id);

ALTER TABLE public.accelerator_document_contexts
  ADD COLUMN IF NOT EXISTS document_asset_id TEXT REFERENCES public.accelerator_document_assets(document_asset_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS managed_object_id TEXT REFERENCES public.accelerator_managed_objects(managed_object_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS member_id TEXT,
  ADD COLUMN IF NOT EXISTS source_event_id TEXT REFERENCES public.accelerator_source_events(source_event_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS temporal_workflow_id TEXT,
  ADD COLUMN IF NOT EXISTS temporal_workflow_run_id TEXT,
  ADD COLUMN IF NOT EXISTS parser_version TEXT NOT NULL DEFAULT 'coarray.document_parser.2026-05-22.1',
  ADD COLUMN IF NOT EXISTS chunking_version TEXT NOT NULL DEFAULT 'coarray.chunking.2026-05-22.1',
  ADD COLUMN IF NOT EXISTS access_policy_snapshot JSONB NOT NULL DEFAULT jsonb_build_object(
    'schema', 'coarray.document_context.access_policy_snapshot',
    'version', 1,
    'scope', 'portal'
  );

ALTER TABLE public.accelerator_document_context_chunks
  ADD COLUMN IF NOT EXISTS document_asset_id TEXT REFERENCES public.accelerator_document_assets(document_asset_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS managed_object_id TEXT,
  ADD COLUMN IF NOT EXISTS member_id TEXT,
  ADD COLUMN IF NOT EXISTS source_event_id TEXT REFERENCES public.accelerator_source_events(source_event_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS parser_version TEXT NOT NULL DEFAULT 'coarray.document_parser.2026-05-22.1',
  ADD COLUMN IF NOT EXISTS chunking_version TEXT NOT NULL DEFAULT 'coarray.chunking.2026-05-22.1',
  ADD COLUMN IF NOT EXISTS access_policy_snapshot JSONB NOT NULL DEFAULT jsonb_build_object(
    'schema', 'coarray.document_context.access_policy_snapshot',
    'version', 1,
    'scope', 'portal'
  );

CREATE INDEX IF NOT EXISTS accelerator_document_contexts_member_scope_idx
  ON public.accelerator_document_contexts (tenant_id, portal_id, managed_object_id, member_id, processing_status);

CREATE INDEX IF NOT EXISTS accelerator_document_contexts_asset_idx
  ON public.accelerator_document_contexts (document_asset_id);

CREATE INDEX IF NOT EXISTS accelerator_document_context_chunks_member_scope_idx
  ON public.accelerator_document_context_chunks (
    portal_id,
    managed_object_id,
    member_id,
    embedding_model,
    embedding_dim,
    chunk_target_words,
    chunk_overlap_words
  );

DROP FUNCTION IF EXISTS public.accelerator_match_document_context_chunks(
  uuid,
  vector,
  integer,
  uuid,
  uuid,
  boolean,
  text,
  integer,
  integer,
  integer
);

CREATE OR REPLACE FUNCTION public.accelerator_match_document_context_chunks(
  p_portal_id uuid,
  p_query_embedding vector,
  p_match_count integer DEFAULT 5,
  p_matter_id uuid DEFAULT NULL,
  p_person_id uuid DEFAULT NULL,
  p_include_matter_wide boolean DEFAULT true,
  p_embedding_model text DEFAULT NULL,
  p_embedding_dim integer DEFAULT NULL,
  p_chunk_target_words integer DEFAULT NULL,
  p_chunk_overlap_words integer DEFAULT NULL,
  p_managed_object_id text DEFAULT NULL,
  p_member_id text DEFAULT NULL,
  p_include_portal_wide boolean DEFAULT false
)
RETURNS TABLE (
  context_id uuid,
  chunk_id uuid,
  label text,
  file_ref text,
  source_kind text,
  portal_group text,
  document_classification text,
  chunk_index integer,
  content text,
  similarity double precision,
  matter_id uuid,
  person_id uuid,
  source_document_id uuid,
  document_asset_id text,
  managed_object_id text,
  member_id text,
  source_event_id text
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  IF p_member_id IS NOT NULL AND COALESCE(p_include_portal_wide, false) = false THEN
    p_include_matter_wide := false;
  END IF;

  IF COALESCE(p_embedding_dim, 0) = 3072 THEN
    RETURN QUERY
      SELECT
        contexts.id AS context_id,
        chunks.id AS chunk_id,
        contexts.label,
        contexts.file_ref,
        contexts.source_kind,
        contexts.portal_group,
        contexts.document_classification,
        chunks.chunk_index,
        chunks.content,
        1 - (chunks.embedding::halfvec(3072) <=> p_query_embedding::halfvec(3072)) AS similarity,
        contexts.matter_id,
        contexts.person_id,
        contexts.source_document_id,
        contexts.document_asset_id,
        contexts.managed_object_id,
        contexts.member_id,
        contexts.source_event_id
      FROM public.accelerator_document_context_chunks chunks
      INNER JOIN public.accelerator_document_contexts contexts
        ON contexts.id = chunks.context_id
      WHERE contexts.portal_id = p_portal_id
        AND contexts.processing_status = 'ready'
        AND (p_embedding_model IS NULL OR chunks.embedding_model = p_embedding_model)
        AND (p_embedding_dim IS NULL OR chunks.embedding_dim = p_embedding_dim)
        AND (p_chunk_target_words IS NULL OR chunks.chunk_target_words = p_chunk_target_words)
        AND (p_chunk_overlap_words IS NULL OR chunks.chunk_overlap_words = p_chunk_overlap_words)
        AND (
          p_matter_id IS NULL
          OR contexts.matter_id = p_matter_id
          OR (COALESCE(p_include_matter_wide, true) AND contexts.matter_id IS NULL)
        )
        AND (
          p_person_id IS NULL
          OR contexts.person_id = p_person_id
          OR (COALESCE(p_include_matter_wide, true) AND contexts.person_id IS NULL)
        )
        AND (
          (
            p_managed_object_id IS NOT NULL
            AND p_member_id IS NOT NULL
            AND contexts.managed_object_id = p_managed_object_id
            AND contexts.member_id = p_member_id
          )
          OR (
            p_managed_object_id IS NOT NULL
            AND p_member_id IS NULL
            AND contexts.managed_object_id = p_managed_object_id
          )
          OR (
            p_managed_object_id IS NULL
            AND p_member_id IS NOT NULL
            AND contexts.member_id = p_member_id
          )
          OR (
            p_managed_object_id IS NULL
            AND p_member_id IS NULL
            AND COALESCE(p_include_portal_wide, false)
            AND contexts.managed_object_id IS NULL
            AND contexts.member_id IS NULL
          )
        )
      ORDER BY
        CASE
          WHEN p_managed_object_id IS NOT NULL AND contexts.managed_object_id = p_managed_object_id THEN 0
          WHEN contexts.managed_object_id IS NULL THEN 1
          ELSE 2
        END,
        CASE
          WHEN p_member_id IS NOT NULL AND contexts.member_id = p_member_id THEN 0
          WHEN contexts.member_id IS NULL THEN 1
          ELSE 2
        END,
        chunks.embedding::halfvec(3072) <=> p_query_embedding::halfvec(3072)
      LIMIT GREATEST(1, LEAST(COALESCE(p_match_count, 5), 12));
    RETURN;
  END IF;

  IF COALESCE(p_embedding_dim, 0) = 1536 THEN
    RETURN QUERY
      SELECT
        contexts.id AS context_id,
        chunks.id AS chunk_id,
        contexts.label,
        contexts.file_ref,
        contexts.source_kind,
        contexts.portal_group,
        contexts.document_classification,
        chunks.chunk_index,
        chunks.content,
        1 - (chunks.embedding::vector(1536) <=> p_query_embedding::vector(1536)) AS similarity,
        contexts.matter_id,
        contexts.person_id,
        contexts.source_document_id,
        contexts.document_asset_id,
        contexts.managed_object_id,
        contexts.member_id,
        contexts.source_event_id
      FROM public.accelerator_document_context_chunks chunks
      INNER JOIN public.accelerator_document_contexts contexts
        ON contexts.id = chunks.context_id
      WHERE contexts.portal_id = p_portal_id
        AND contexts.processing_status = 'ready'
        AND (p_embedding_model IS NULL OR chunks.embedding_model = p_embedding_model)
        AND (p_embedding_dim IS NULL OR chunks.embedding_dim = p_embedding_dim)
        AND (p_chunk_target_words IS NULL OR chunks.chunk_target_words = p_chunk_target_words)
        AND (p_chunk_overlap_words IS NULL OR chunks.chunk_overlap_words = p_chunk_overlap_words)
        AND (
          p_matter_id IS NULL
          OR contexts.matter_id = p_matter_id
          OR (COALESCE(p_include_matter_wide, true) AND contexts.matter_id IS NULL)
        )
        AND (
          p_person_id IS NULL
          OR contexts.person_id = p_person_id
          OR (COALESCE(p_include_matter_wide, true) AND contexts.person_id IS NULL)
        )
        AND (
          (
            p_managed_object_id IS NOT NULL
            AND p_member_id IS NOT NULL
            AND contexts.managed_object_id = p_managed_object_id
            AND contexts.member_id = p_member_id
          )
          OR (
            p_managed_object_id IS NOT NULL
            AND p_member_id IS NULL
            AND contexts.managed_object_id = p_managed_object_id
          )
          OR (
            p_managed_object_id IS NULL
            AND p_member_id IS NOT NULL
            AND contexts.member_id = p_member_id
          )
          OR (
            p_managed_object_id IS NULL
            AND p_member_id IS NULL
            AND COALESCE(p_include_portal_wide, false)
            AND contexts.managed_object_id IS NULL
            AND contexts.member_id IS NULL
          )
        )
      ORDER BY
        CASE
          WHEN p_managed_object_id IS NOT NULL AND contexts.managed_object_id = p_managed_object_id THEN 0
          WHEN contexts.managed_object_id IS NULL THEN 1
          ELSE 2
        END,
        CASE
          WHEN p_member_id IS NOT NULL AND contexts.member_id = p_member_id THEN 0
          WHEN contexts.member_id IS NULL THEN 1
          ELSE 2
        END,
        chunks.embedding::vector(1536) <=> p_query_embedding::vector(1536)
      LIMIT GREATEST(1, LEAST(COALESCE(p_match_count, 5), 12));
    RETURN;
  END IF;

  RETURN QUERY
    SELECT
      contexts.id AS context_id,
      chunks.id AS chunk_id,
      contexts.label,
      contexts.file_ref,
      contexts.source_kind,
      contexts.portal_group,
      contexts.document_classification,
      chunks.chunk_index,
      chunks.content,
      1 - (chunks.embedding <=> p_query_embedding) AS similarity,
      contexts.matter_id,
      contexts.person_id,
      contexts.source_document_id,
      contexts.document_asset_id,
      contexts.managed_object_id,
      contexts.member_id,
      contexts.source_event_id
    FROM public.accelerator_document_context_chunks chunks
    INNER JOIN public.accelerator_document_contexts contexts
      ON contexts.id = chunks.context_id
    WHERE contexts.portal_id = p_portal_id
      AND contexts.processing_status = 'ready'
      AND (p_embedding_model IS NULL OR chunks.embedding_model = p_embedding_model)
      AND (p_embedding_dim IS NULL OR chunks.embedding_dim = p_embedding_dim)
      AND (p_chunk_target_words IS NULL OR chunks.chunk_target_words = p_chunk_target_words)
      AND (p_chunk_overlap_words IS NULL OR chunks.chunk_overlap_words = p_chunk_overlap_words)
      AND (
        p_matter_id IS NULL
        OR contexts.matter_id = p_matter_id
        OR (COALESCE(p_include_matter_wide, true) AND contexts.matter_id IS NULL)
      )
      AND (
        p_person_id IS NULL
        OR contexts.person_id = p_person_id
        OR (COALESCE(p_include_matter_wide, true) AND contexts.person_id IS NULL)
      )
      AND (
        (
          p_managed_object_id IS NOT NULL
          AND p_member_id IS NOT NULL
          AND contexts.managed_object_id = p_managed_object_id
          AND contexts.member_id = p_member_id
        )
        OR (
          p_managed_object_id IS NOT NULL
          AND p_member_id IS NULL
          AND contexts.managed_object_id = p_managed_object_id
        )
        OR (
          p_managed_object_id IS NULL
          AND p_member_id IS NOT NULL
          AND contexts.member_id = p_member_id
        )
        OR (
          p_managed_object_id IS NULL
          AND p_member_id IS NULL
          AND COALESCE(p_include_portal_wide, false)
          AND contexts.managed_object_id IS NULL
          AND contexts.member_id IS NULL
        )
      )
    ORDER BY
      CASE
        WHEN p_managed_object_id IS NOT NULL AND contexts.managed_object_id = p_managed_object_id THEN 0
        WHEN contexts.managed_object_id IS NULL THEN 1
        ELSE 2
      END,
      CASE
        WHEN p_member_id IS NOT NULL AND contexts.member_id = p_member_id THEN 0
        WHEN contexts.member_id IS NULL THEN 1
        ELSE 2
      END,
      chunks.embedding <=> p_query_embedding
    LIMIT GREATEST(1, LEAST(COALESCE(p_match_count, 5), 12));
END;
$$;

ALTER TABLE public.accelerator_document_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_document_assets_select_access
  ON public.accelerator_document_assets;
CREATE POLICY accelerator_document_assets_select_access
  ON public.accelerator_document_assets
  FOR SELECT
  USING (
    (
      public.user_has_tenant_access(tenant_id)
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.engagements AS portal
      WHERE portal.id = accelerator_document_assets.portal_id
        AND portal.tenant_id = accelerator_document_assets.tenant_id
    )
  );

DROP POLICY IF EXISTS accelerator_document_assets_write_access
  ON public.accelerator_document_assets;
CREATE POLICY accelerator_document_assets_write_access
  ON public.accelerator_document_assets
  FOR ALL
  USING (
    (
      public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.engagements AS portal
      WHERE portal.id = accelerator_document_assets.portal_id
        AND portal.tenant_id = accelerator_document_assets.tenant_id
    )
  )
  WITH CHECK (
    (
      public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
      OR public.is_platform_admin()
    )
    AND EXISTS (
      SELECT 1
      FROM public.engagements AS portal
      WHERE portal.id = accelerator_document_assets.portal_id
        AND portal.tenant_id = accelerator_document_assets.tenant_id
    )
  );
