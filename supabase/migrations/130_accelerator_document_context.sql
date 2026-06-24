CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS accelerator_document_contexts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  portal_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  file_ref text NOT NULL,
  label text NOT NULL,
  content_type text NULL,
  document_classification text NULL,
  portal_group text NULL,
  content_origin text NULL,
  source_kind text NULL,
  extracted_title text NULL,
  extracted_text text NULL,
  content_hash text NULL,
  chunk_count integer NOT NULL DEFAULT 0,
  processing_status text NOT NULL DEFAULT 'pending',
  processed_at timestamptz NULL,
  last_error text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT accelerator_document_contexts_portal_file_ref_key UNIQUE (portal_id, file_ref),
  CONSTRAINT accelerator_document_contexts_processing_status_check CHECK (
    processing_status IN ('pending', 'processing', 'ready', 'unsupported', 'error')
  ),
  CONSTRAINT accelerator_document_contexts_portal_group_check CHECK (
    portal_group IS NULL OR portal_group IN ('pitch_investor', 'pilot_results', 'reference')
  ),
  CONSTRAINT accelerator_document_contexts_content_origin_check CHECK (
    content_origin IS NULL OR content_origin IN ('upload', 'external')
  ),
  CONSTRAINT accelerator_document_contexts_source_kind_check CHECK (
    source_kind IS NULL OR source_kind IN ('pdf', 'html', 'text', 'unsupported')
  )
);

CREATE INDEX IF NOT EXISTS accelerator_document_contexts_tenant_idx
  ON accelerator_document_contexts (tenant_id, portal_id);

CREATE INDEX IF NOT EXISTS accelerator_document_contexts_status_idx
  ON accelerator_document_contexts (portal_id, processing_status, updated_at DESC);

CREATE TABLE IF NOT EXISTS accelerator_document_context_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  context_id uuid NOT NULL REFERENCES accelerator_document_contexts(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  portal_id uuid NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  chunk_index integer NOT NULL,
  content text NOT NULL,
  token_count integer NULL,
  content_hash text NOT NULL,
  embedding vector(1536) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT accelerator_document_context_chunks_context_index_key UNIQUE (context_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS accelerator_document_context_chunks_context_idx
  ON accelerator_document_context_chunks (context_id, chunk_index);

CREATE INDEX IF NOT EXISTS accelerator_document_context_chunks_portal_idx
  ON accelerator_document_context_chunks (portal_id, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_document_context_chunks_embedding_idx
  ON accelerator_document_context_chunks
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

CREATE OR REPLACE FUNCTION accelerator_touch_document_context_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS accelerator_document_contexts_touch_updated_at
  ON accelerator_document_contexts;
CREATE TRIGGER accelerator_document_contexts_touch_updated_at
BEFORE UPDATE ON accelerator_document_contexts
FOR EACH ROW
EXECUTE FUNCTION accelerator_touch_document_context_updated_at();

DROP TRIGGER IF EXISTS accelerator_document_context_chunks_touch_updated_at
  ON accelerator_document_context_chunks;
CREATE TRIGGER accelerator_document_context_chunks_touch_updated_at
BEFORE UPDATE ON accelerator_document_context_chunks
FOR EACH ROW
EXECUTE FUNCTION accelerator_touch_document_context_updated_at();

CREATE OR REPLACE FUNCTION accelerator_match_document_context_chunks(
  p_portal_id uuid,
  p_query_embedding vector(1536),
  p_match_count integer DEFAULT 5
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
  similarity double precision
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
    1 - (chunks.embedding <=> p_query_embedding) AS similarity
  FROM accelerator_document_context_chunks chunks
  INNER JOIN accelerator_document_contexts contexts
    ON contexts.id = chunks.context_id
  WHERE contexts.portal_id = p_portal_id
    AND contexts.processing_status = 'ready'
  ORDER BY chunks.embedding <=> p_query_embedding
  LIMIT GREATEST(1, LEAST(COALESCE(p_match_count, 5), 12));
$$;
