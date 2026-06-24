ALTER TABLE public.accelerator_document_contexts
  ADD COLUMN IF NOT EXISTS uploaded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS actor_type TEXT
    CHECK (actor_type IS NULL OR length(btrim(actor_type)) > 0);

UPDATE public.accelerator_document_contexts
SET
  uploaded_at = COALESCE(uploaded_at, processed_at, created_at),
  actor_type = COALESCE(
    actor_type,
    CASE
      WHEN content_origin = 'upload' THEN 'user'
      WHEN content_origin = 'external' THEN 'system'
      ELSE NULL
    END
  )
WHERE uploaded_at IS NULL OR actor_type IS NULL;

ALTER TABLE public.accelerator_document_context_chunks
  ADD COLUMN IF NOT EXISTS document_classification TEXT,
  ADD COLUMN IF NOT EXISTS source_kind TEXT,
  ADD COLUMN IF NOT EXISTS content_origin TEXT,
  ADD COLUMN IF NOT EXISTS uploaded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS actor_type TEXT
    CHECK (actor_type IS NULL OR length(btrim(actor_type)) > 0);

UPDATE public.accelerator_document_context_chunks AS chunks
SET
  document_classification = contexts.document_classification,
  source_kind = contexts.source_kind,
  content_origin = CASE
    WHEN contexts.content_origin = 'external' THEN 'external_url'
    ELSE contexts.content_origin
  END,
  uploaded_at = contexts.uploaded_at,
  actor_type = contexts.actor_type
FROM public.accelerator_document_contexts AS contexts
WHERE contexts.id = chunks.context_id
  AND (
    chunks.document_classification IS NULL
    OR chunks.source_kind IS NULL
    OR chunks.content_origin IS NULL
    OR chunks.uploaded_at IS NULL
    OR chunks.actor_type IS NULL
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
  p_chunk_overlap_words integer DEFAULT NULL
)
RETURNS TABLE (
  context_id uuid,
  chunk_id uuid,
  label text,
  file_ref text,
  source_kind text,
  portal_group text,
  document_classification text,
  content_origin text,
  uploaded_at timestamptz,
  actor_type text,
  chunk_index integer,
  content text,
  similarity double precision,
  matter_id uuid,
  person_id uuid,
  source_document_id uuid
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  IF COALESCE(p_embedding_dim, 0) = 3072 THEN
    RETURN QUERY
      SELECT
        contexts.id AS context_id,
        chunks.id AS chunk_id,
        contexts.label,
        contexts.file_ref,
        COALESCE(chunks.source_kind, contexts.source_kind) AS source_kind,
        contexts.portal_group,
        COALESCE(chunks.document_classification, contexts.document_classification) AS document_classification,
        COALESCE(chunks.content_origin, contexts.content_origin) AS content_origin,
        COALESCE(chunks.uploaded_at, contexts.uploaded_at, contexts.processed_at, contexts.created_at) AS uploaded_at,
        COALESCE(chunks.actor_type, contexts.actor_type) AS actor_type,
        chunks.chunk_index,
        chunks.content,
        1 - (chunks.embedding::halfvec(3072) <=> p_query_embedding::halfvec(3072)) AS similarity,
        contexts.matter_id,
        contexts.person_id,
        contexts.source_document_id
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
      ORDER BY
        CASE
          WHEN p_person_id IS NOT NULL AND contexts.person_id = p_person_id THEN 0
          WHEN contexts.person_id IS NULL THEN 1
          ELSE 2
        END,
        CASE
          WHEN p_matter_id IS NOT NULL AND contexts.matter_id = p_matter_id THEN 0
          WHEN contexts.matter_id IS NULL THEN 1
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
        COALESCE(chunks.source_kind, contexts.source_kind) AS source_kind,
        contexts.portal_group,
        COALESCE(chunks.document_classification, contexts.document_classification) AS document_classification,
        COALESCE(chunks.content_origin, contexts.content_origin) AS content_origin,
        COALESCE(chunks.uploaded_at, contexts.uploaded_at, contexts.processed_at, contexts.created_at) AS uploaded_at,
        COALESCE(chunks.actor_type, contexts.actor_type) AS actor_type,
        chunks.chunk_index,
        chunks.content,
        1 - (chunks.embedding::vector(1536) <=> p_query_embedding::vector(1536)) AS similarity,
        contexts.matter_id,
        contexts.person_id,
        contexts.source_document_id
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
      ORDER BY
        CASE
          WHEN p_person_id IS NOT NULL AND contexts.person_id = p_person_id THEN 0
          WHEN contexts.person_id IS NULL THEN 1
          ELSE 2
        END,
        CASE
          WHEN p_matter_id IS NOT NULL AND contexts.matter_id = p_matter_id THEN 0
          WHEN contexts.matter_id IS NULL THEN 1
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
      COALESCE(chunks.source_kind, contexts.source_kind) AS source_kind,
      contexts.portal_group,
      COALESCE(chunks.document_classification, contexts.document_classification) AS document_classification,
      COALESCE(chunks.content_origin, contexts.content_origin) AS content_origin,
      COALESCE(chunks.uploaded_at, contexts.uploaded_at, contexts.processed_at, contexts.created_at) AS uploaded_at,
      COALESCE(chunks.actor_type, contexts.actor_type) AS actor_type,
      chunks.chunk_index,
      chunks.content,
      1 - (chunks.embedding <=> p_query_embedding) AS similarity,
      contexts.matter_id,
      contexts.person_id,
      contexts.source_document_id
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
    ORDER BY
      CASE
        WHEN p_person_id IS NOT NULL AND contexts.person_id = p_person_id THEN 0
        WHEN contexts.person_id IS NULL THEN 1
        ELSE 2
      END,
      CASE
        WHEN p_matter_id IS NOT NULL AND contexts.matter_id = p_matter_id THEN 0
        WHEN contexts.matter_id IS NULL THEN 1
        ELSE 2
      END,
      chunks.embedding <=> p_query_embedding
    LIMIT GREATEST(1, LEAST(COALESCE(p_match_count, 5), 12));
END;
$$;
