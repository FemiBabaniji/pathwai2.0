-- PR 27: Document generation pipeline
-- Tracks each generated document, the template that produced it, and the
-- Supabase Storage path for the binary. Document runs link generation
-- attempts (success or failure) for audit + retry.

CREATE TABLE IF NOT EXISTS public.generated_documents (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  template_id     TEXT NOT NULL,
  template_version TEXT NOT NULL,
  subject_kind    TEXT NOT NULL,
  subject_id      TEXT NOT NULL,
  storage_path    TEXT NOT NULL,
  storage_bucket  TEXT NOT NULL DEFAULT 'documents',
  content_hash    TEXT NOT NULL,
  byte_size       BIGINT NOT NULL CHECK (byte_size > 0),
  format          TEXT NOT NULL DEFAULT 'pdf' CHECK (format IN ('pdf')),
  generated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  generated_by    UUID REFERENCES auth.users(id),
  payload_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
  superseded_by   UUID REFERENCES public.generated_documents(id),
  superseded_at   TIMESTAMPTZ,
  CONSTRAINT generated_documents_supersede_consistent
    CHECK ((superseded_by IS NULL) = (superseded_at IS NULL))
);

CREATE INDEX IF NOT EXISTS generated_documents_tenant_subject_idx
  ON public.generated_documents(tenant_id, subject_kind, subject_id, generated_at DESC);

CREATE INDEX IF NOT EXISTS generated_documents_template_idx
  ON public.generated_documents(template_id, generated_at DESC);

CREATE INDEX IF NOT EXISTS generated_documents_active_idx
  ON public.generated_documents(tenant_id, subject_kind, subject_id)
  WHERE superseded_at IS NULL;

ALTER TABLE public.generated_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY generated_documents_tenant_select
  ON public.generated_documents
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = generated_documents.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

-- Generation attempts (one row per attempt — success or failure — for audit)
CREATE TABLE IF NOT EXISTS public.hospitality_document_runs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  template_id     TEXT NOT NULL,
  template_version TEXT NOT NULL,
  subject_kind    TEXT NOT NULL,
  subject_id      TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('queued', 'in_progress', 'success', 'failed')),
  document_id     UUID REFERENCES public.generated_documents(id) ON DELETE SET NULL,
  triggered_by    UUID REFERENCES auth.users(id),
  triggered_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  duration_ms     INTEGER,
  error_message   TEXT,
  payload_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  provider        TEXT NOT NULL DEFAULT 'puppeteer'
);

CREATE INDEX IF NOT EXISTS hospitality_document_runs_tenant_status_idx
  ON public.hospitality_document_runs(tenant_id, status, triggered_at DESC);

ALTER TABLE public.hospitality_document_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY hospitality_document_runs_tenant_select
  ON public.hospitality_document_runs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = hospitality_document_runs.tenant_id
        AND tm.user_id = auth.uid()
    )
  );
