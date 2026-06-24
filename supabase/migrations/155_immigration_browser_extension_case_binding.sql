ALTER TABLE public.immigration_browser_extension_sessions
  ALTER COLUMN connected_output_id DROP NOT NULL;

ALTER TABLE public.accelerator_document_contexts
  ADD COLUMN IF NOT EXISTS matter_id UUID REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS person_id UUID REFERENCES public.immigration_people(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS source_document_id UUID REFERENCES public.immigration_documents(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS accelerator_document_contexts_matter_person_idx
  ON public.accelerator_document_contexts (portal_id, matter_id, person_id, processing_status);

CREATE INDEX IF NOT EXISTS accelerator_document_contexts_source_document_idx
  ON public.accelerator_document_contexts (source_document_id);

DROP FUNCTION IF EXISTS public.accelerator_match_document_context_chunks(uuid, vector, integer);

CREATE OR REPLACE FUNCTION public.accelerator_match_document_context_chunks(
  p_portal_id uuid,
  p_query_embedding vector(1536),
  p_match_count integer DEFAULT 5,
  p_matter_id uuid DEFAULT NULL,
  p_person_id uuid DEFAULT NULL,
  p_include_matter_wide boolean DEFAULT true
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
LANGUAGE sql
STABLE
AS $$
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
$$;
