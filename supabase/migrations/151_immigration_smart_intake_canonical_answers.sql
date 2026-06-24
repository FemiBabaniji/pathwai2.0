CREATE TABLE IF NOT EXISTS public.immigration_canonical_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  person_id UUID REFERENCES public.immigration_people(id) ON DELETE SET NULL,
  request_id UUID REFERENCES public.immigration_requests(id) ON DELETE SET NULL,
  source_submission_id UUID REFERENCES public.immigration_questionnaire_submissions(id) ON DELETE SET NULL,
  source_document_id UUID REFERENCES public.immigration_documents(id) ON DELETE SET NULL,
  source_key TEXT NOT NULL,
  source_kind TEXT NOT NULL
    CHECK (source_kind IN ('questionnaire_submission', 'document_extraction', 'consultant_override', 'system_backfill')),
  question_id TEXT,
  canonical_path TEXT NOT NULL,
  answer_json JSONB NOT NULL DEFAULT 'null'::jsonb,
  confirmation_state TEXT NOT NULL DEFAULT 'unconfirmed'
    CHECK (confirmation_state IN ('unconfirmed', 'confirmed_by_client', 'confirmed_by_rcic')),
  extracted_confidence NUMERIC(5,2),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_written_by_actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  last_written_by_actor_type TEXT NOT NULL DEFAULT 'system',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (matter_id, source_key),
  CHECK (jsonb_typeof(metadata) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_canonical_answers_matter_path_idx
  ON public.immigration_canonical_answers (matter_id, canonical_path, updated_at DESC);

CREATE INDEX IF NOT EXISTS immigration_canonical_answers_submission_idx
  ON public.immigration_canonical_answers (source_submission_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS immigration_canonical_answers_document_idx
  ON public.immigration_canonical_answers (source_document_id, updated_at DESC);

ALTER TABLE public.immigration_canonical_answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS immigration_canonical_answers_tenant_select ON public.immigration_canonical_answers;
CREATE POLICY immigration_canonical_answers_tenant_select
  ON public.immigration_canonical_answers
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_canonical_answers.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

DROP TRIGGER IF EXISTS immigration_canonical_answers_updated_at ON public.immigration_canonical_answers;
CREATE TRIGGER immigration_canonical_answers_updated_at
  BEFORE UPDATE ON public.immigration_canonical_answers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
