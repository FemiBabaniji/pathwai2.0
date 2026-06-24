DROP INDEX IF EXISTS public.accelerator_document_context_chunks_embedding_idx;

ALTER TABLE public.accelerator_document_context_chunks
  ADD COLUMN IF NOT EXISTS embedding_model text,
  ADD COLUMN IF NOT EXISTS embedding_dim integer,
  ADD COLUMN IF NOT EXISTS chunk_target_words integer,
  ADD COLUMN IF NOT EXISTS chunk_overlap_words integer;

UPDATE public.accelerator_document_context_chunks
SET
  embedding_model = COALESCE(embedding_model, 'text-embedding-3-small'),
  embedding_dim = COALESCE(embedding_dim, 1536),
  chunk_target_words = COALESCE(chunk_target_words, 220),
  chunk_overlap_words = COALESCE(chunk_overlap_words, 40)
WHERE
  embedding_model IS NULL
  OR embedding_dim IS NULL
  OR chunk_target_words IS NULL
  OR chunk_overlap_words IS NULL;

ALTER TABLE public.accelerator_document_context_chunks
  ALTER COLUMN embedding_model SET DEFAULT 'text-embedding-3-small',
  ALTER COLUMN embedding_model SET NOT NULL,
  ALTER COLUMN embedding_dim SET DEFAULT 1536,
  ALTER COLUMN embedding_dim SET NOT NULL,
  ALTER COLUMN chunk_target_words SET DEFAULT 220,
  ALTER COLUMN chunk_target_words SET NOT NULL,
  ALTER COLUMN chunk_overlap_words SET DEFAULT 40,
  ALTER COLUMN chunk_overlap_words SET NOT NULL,
  ALTER COLUMN embedding TYPE vector USING embedding::vector;

ALTER TABLE public.accelerator_document_context_chunks
  DROP CONSTRAINT IF EXISTS accelerator_document_context_chunks_embedding_dim_check,
  DROP CONSTRAINT IF EXISTS accelerator_document_context_chunks_chunk_target_words_check,
  DROP CONSTRAINT IF EXISTS accelerator_document_context_chunks_chunk_overlap_words_check;

ALTER TABLE public.accelerator_document_context_chunks
  ADD CONSTRAINT accelerator_document_context_chunks_embedding_dim_check
    CHECK (embedding_dim > 0),
  ADD CONSTRAINT accelerator_document_context_chunks_chunk_target_words_check
    CHECK (chunk_target_words > 0),
  ADD CONSTRAINT accelerator_document_context_chunks_chunk_overlap_words_check
    CHECK (chunk_overlap_words >= 0 AND chunk_overlap_words < chunk_target_words);

CREATE INDEX IF NOT EXISTS accelerator_document_context_chunks_context_version_idx
  ON public.accelerator_document_context_chunks (
    context_id,
    embedding_model,
    embedding_dim,
    chunk_target_words,
    chunk_overlap_words,
    chunk_index
  );

CREATE INDEX IF NOT EXISTS accelerator_document_context_chunks_search_scope_idx
  ON public.accelerator_document_context_chunks (
    portal_id,
    embedding_model,
    embedding_dim,
    chunk_target_words,
    chunk_overlap_words
  );

CREATE INDEX IF NOT EXISTS accelerator_document_context_chunks_embedding_1536_idx
  ON public.accelerator_document_context_chunks
  USING ivfflat ((embedding::vector(1536)) vector_cosine_ops)
  WITH (lists = 100)
  WHERE embedding_dim = 1536;

-- ivfflat/hnsw cap the `vector` type at 2000 dims, so 3072-dim embeddings
-- (text-embedding-3-large) are indexed via halfvec, which supports up to 4000.
CREATE INDEX IF NOT EXISTS accelerator_document_context_chunks_embedding_3072_idx
  ON public.accelerator_document_context_chunks
  USING hnsw ((embedding::halfvec(3072)) halfvec_cosine_ops)
  WHERE embedding_dim = 3072;

DROP FUNCTION IF EXISTS public.accelerator_match_document_context_chunks(uuid, vector, integer);
DROP FUNCTION IF EXISTS public.accelerator_match_document_context_chunks(uuid, vector, integer, uuid, uuid, boolean);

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
        contexts.source_kind,
        contexts.portal_group,
        contexts.document_classification,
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
        contexts.source_kind,
        contexts.portal_group,
        contexts.document_classification,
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
      contexts.source_kind,
      contexts.portal_group,
      contexts.document_classification,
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
