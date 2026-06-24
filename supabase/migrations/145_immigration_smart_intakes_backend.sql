CREATE TABLE IF NOT EXISTS public.immigration_profile_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  source_submission_id UUID REFERENCES public.immigration_questionnaire_submissions(id) ON DELETE SET NULL,
  base_version_id UUID REFERENCES public.immigration_profile_versions(id) ON DELETE SET NULL,
  profile_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  field_meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  commit_summary TEXT,
  committed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  committed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  audit_chain_position BIGINT,
  audit_prev_hash TEXT,
  audit_hash TEXT,
  CHECK (jsonb_typeof(profile_json) = 'object'),
  CHECK (jsonb_typeof(field_meta_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_profile_versions_matter_committed_idx
  ON public.immigration_profile_versions (matter_id, committed_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_form_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  official_form_code TEXT NOT NULL,
  title TEXT NOT NULL,
  jurisdiction TEXT NOT NULL DEFAULT 'IRCC',
  category TEXT NOT NULL DEFAULT 'immigration',
  description TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (slug),
  CHECK (jsonb_typeof(metadata) = 'object')
);

CREATE TABLE IF NOT EXISTS public.immigration_form_template_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_template_id UUID NOT NULL REFERENCES public.immigration_form_templates(id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  version_label TEXT NOT NULL,
  official_revision TEXT,
  locale TEXT NOT NULL DEFAULT 'en',
  asset_storage_path TEXT,
  asset_file_name TEXT,
  asset_checksum TEXT,
  activation_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (activation_status IN ('draft', 'active', 'retired', 'mapping_only')),
  field_mapping_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  formatter_bindings_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  rule_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  sample_payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (form_template_id, version_label),
  CHECK (jsonb_typeof(field_mapping_json) = 'object'),
  CHECK (jsonb_typeof(formatter_bindings_json) = 'object'),
  CHECK (jsonb_typeof(rule_json) = 'object'),
  CHECK (jsonb_typeof(sample_payload_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_form_template_versions_template_idx
  ON public.immigration_form_template_versions (form_template_id, created_at DESC);

ALTER TABLE public.immigration_form_templates
  ADD COLUMN IF NOT EXISTS current_version_id UUID
    REFERENCES public.immigration_form_template_versions(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.immigration_smart_intake_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  stage_key TEXT NOT NULL CHECK (
    stage_key IN (
      'eligibility_assessment',
      'profile_preparation',
      'pool_active',
      'ita_received',
      'eapr_preparation',
      'submitted_to_ircc',
      'aor_received',
      'medicals_and_biometrics',
      'background_processing',
      'decision_received',
      'copr_and_landing',
      'closed'
    )
  ),
  purpose_copy TEXT,
  default_language TEXT NOT NULL DEFAULT 'en',
  recipient_rules_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  reminder_policy_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  supplemental_questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  form_template_version_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (slug),
  CHECK (jsonb_typeof(recipient_rules_json) = 'object'),
  CHECK (jsonb_typeof(reminder_policy_json) = 'object'),
  CHECK (jsonb_typeof(supplemental_questions_json) = 'array'),
  CHECK (jsonb_typeof(form_template_version_ids) = 'array'),
  CHECK (jsonb_typeof(metadata) = 'object')
);

ALTER TABLE public.immigration_questionnaire_submissions
  ADD COLUMN IF NOT EXISTS submission_language TEXT NOT NULL DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS normalized_answers_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS translation_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (translation_status IN ('pending', 'ready', 'needs_review', 'failed')),
  ADD COLUMN IF NOT EXISTS translation_provider TEXT,
  ADD COLUMN IF NOT EXISTS normalization_version TEXT,
  ADD COLUMN IF NOT EXISTS normalized_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS public.immigration_question_review_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  request_id UUID NOT NULL REFERENCES public.immigration_requests(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.immigration_questionnaire_submissions(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  canonical_path TEXT,
  thread_status TEXT NOT NULL DEFAULT 'open'
    CHECK (thread_status IN ('open', 'flagged', 'resolved', 'reshared', 'dismissed')),
  resolution_note TEXT,
  flagged_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  flagged_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  reshare_count INTEGER NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (request_id, submission_id, question_id),
  CHECK (jsonb_typeof(metadata) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_question_review_threads_request_idx
  ON public.immigration_question_review_threads (request_id, submission_id, thread_status, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_question_review_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  request_id UUID NOT NULL REFERENCES public.immigration_requests(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.immigration_questionnaire_submissions(id) ON DELETE CASCADE,
  question_thread_id UUID NOT NULL REFERENCES public.immigration_question_review_threads(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  author_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_type TEXT NOT NULL DEFAULT 'consultant',
  body TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (jsonb_typeof(metadata) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_question_review_comments_thread_idx
  ON public.immigration_question_review_comments (question_thread_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.immigration_form_render_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  request_group_id UUID REFERENCES public.immigration_request_groups(id) ON DELETE SET NULL,
  request_id UUID REFERENCES public.immigration_requests(id) ON DELETE SET NULL,
  profile_version_id UUID NOT NULL REFERENCES public.immigration_profile_versions(id) ON DELETE RESTRICT,
  intake_template_id UUID REFERENCES public.immigration_smart_intake_templates(id) ON DELETE SET NULL,
  triggered_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'processing', 'completed', 'completed_with_warnings', 'failed')),
  form_template_version_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  output_bundle_manifest_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  warning_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  queued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (jsonb_typeof(form_template_version_ids) = 'array'),
  CHECK (jsonb_typeof(output_bundle_manifest_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_form_render_runs_matter_idx
  ON public.immigration_form_render_runs (matter_id, queued_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_form_render_outputs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  render_run_id UUID NOT NULL REFERENCES public.immigration_form_render_runs(id) ON DELETE CASCADE,
  form_template_version_id UUID REFERENCES public.immigration_form_template_versions(id) ON DELETE SET NULL,
  output_type TEXT NOT NULL CHECK (output_type IN ('pdf', 'manifest', 'field_write_preview', 'zip', 'warning_report')),
  label TEXT NOT NULL,
  storage_path TEXT,
  file_name TEXT,
  content_type TEXT,
  output_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (jsonb_typeof(output_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_form_render_outputs_run_idx
  ON public.immigration_form_render_outputs (render_run_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.immigration_smart_intake_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  request_id UUID REFERENCES public.immigration_requests(id) ON DELETE SET NULL,
  request_group_id UUID REFERENCES public.immigration_request_groups(id) ON DELETE SET NULL,
  submission_id UUID REFERENCES public.immigration_questionnaire_submissions(id) ON DELETE SET NULL,
  render_run_id UUID REFERENCES public.immigration_form_render_runs(id) ON DELETE SET NULL,
  artifact_output_id UUID REFERENCES public.immigration_form_render_outputs(id) ON DELETE SET NULL,
  event_kind TEXT NOT NULL,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_type TEXT NOT NULL DEFAULT 'system',
  summary TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  audit_chain_position BIGINT,
  audit_prev_hash TEXT,
  audit_hash TEXT,
  CHECK (jsonb_typeof(payload_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_smart_intake_audit_events_matter_idx
  ON public.immigration_smart_intake_audit_events (matter_id, created_at DESC);

ALTER TABLE public.immigration_profile_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_form_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_form_template_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_smart_intake_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_question_review_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_question_review_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_form_render_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_form_render_outputs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_smart_intake_audit_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY immigration_profile_versions_tenant_select
  ON public.immigration_profile_versions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_profile_versions.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_form_templates_tenant_select
  ON public.immigration_form_templates
  FOR SELECT
  USING (
    tenant_id IS NULL
    OR EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_form_templates.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_form_template_versions_tenant_select
  ON public.immigration_form_template_versions
  FOR SELECT
  USING (
    tenant_id IS NULL
    OR EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_form_template_versions.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_smart_intake_templates_tenant_select
  ON public.immigration_smart_intake_templates
  FOR SELECT
  USING (
    tenant_id IS NULL
    OR EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_smart_intake_templates.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_question_review_threads_tenant_select
  ON public.immigration_question_review_threads
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_question_review_threads.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_question_review_comments_tenant_select
  ON public.immigration_question_review_comments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_question_review_comments.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_form_render_runs_tenant_select
  ON public.immigration_form_render_runs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_form_render_runs.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_form_render_outputs_tenant_select
  ON public.immigration_form_render_outputs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_form_render_outputs.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_smart_intake_audit_events_tenant_select
  ON public.immigration_smart_intake_audit_events
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_smart_intake_audit_events.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

DROP TRIGGER IF EXISTS immigration_form_templates_updated_at ON public.immigration_form_templates;
CREATE TRIGGER immigration_form_templates_updated_at
  BEFORE UPDATE ON public.immigration_form_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS immigration_form_template_versions_updated_at ON public.immigration_form_template_versions;
CREATE TRIGGER immigration_form_template_versions_updated_at
  BEFORE UPDATE ON public.immigration_form_template_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS immigration_smart_intake_templates_updated_at ON public.immigration_smart_intake_templates;
CREATE TRIGGER immigration_smart_intake_templates_updated_at
  BEFORE UPDATE ON public.immigration_smart_intake_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS immigration_question_review_threads_updated_at ON public.immigration_question_review_threads;
CREATE TRIGGER immigration_question_review_threads_updated_at
  BEFORE UPDATE ON public.immigration_question_review_threads
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS immigration_form_render_runs_updated_at ON public.immigration_form_render_runs;
CREATE TRIGGER immigration_form_render_runs_updated_at
  BEFORE UPDATE ON public.immigration_form_render_runs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.audit_chain_scopes (
  chain_scope,
  table_name,
  created_at_column
)
VALUES
  ('public.immigration_profile_versions', 'immigration_profile_versions', 'created_at'),
  ('public.immigration_smart_intake_audit_events', 'immigration_smart_intake_audit_events', 'created_at')
ON CONFLICT (chain_scope) DO UPDATE
SET
  table_schema = EXCLUDED.table_schema,
  table_name = EXCLUDED.table_name,
  id_column = EXCLUDED.id_column,
  created_at_column = EXCLUDED.created_at_column,
  active = true;

SELECT public.backfill_audit_chain_scope('public.immigration_profile_versions');
SELECT public.backfill_audit_chain_scope('public.immigration_smart_intake_audit_events');

ALTER TABLE public.immigration_profile_versions
  ALTER COLUMN audit_chain_position SET NOT NULL,
  ALTER COLUMN audit_prev_hash SET NOT NULL,
  ALTER COLUMN audit_hash SET NOT NULL;

ALTER TABLE public.immigration_smart_intake_audit_events
  ALTER COLUMN audit_chain_position SET NOT NULL,
  ALTER COLUMN audit_prev_hash SET NOT NULL,
  ALTER COLUMN audit_hash SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS immigration_profile_versions_audit_chain_position_idx
  ON public.immigration_profile_versions (audit_chain_position);

CREATE UNIQUE INDEX IF NOT EXISTS immigration_smart_intake_audit_events_audit_chain_position_idx
  ON public.immigration_smart_intake_audit_events (audit_chain_position);

DROP TRIGGER IF EXISTS apply_immigration_profile_versions_audit_chain ON public.immigration_profile_versions;
CREATE TRIGGER apply_immigration_profile_versions_audit_chain
  BEFORE INSERT ON public.immigration_profile_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.apply_audit_chain_columns();

DROP TRIGGER IF EXISTS apply_immigration_smart_intake_audit_events_audit_chain ON public.immigration_smart_intake_audit_events;
CREATE TRIGGER apply_immigration_smart_intake_audit_events_audit_chain
  BEFORE INSERT ON public.immigration_smart_intake_audit_events
  FOR EACH ROW
  EXECUTE FUNCTION public.apply_audit_chain_columns();

DROP TRIGGER IF EXISTS aa_immigration_profile_versions_append_only ON public.immigration_profile_versions;
CREATE TRIGGER aa_immigration_profile_versions_append_only
  BEFORE UPDATE OR DELETE ON public.immigration_profile_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_audit_append_only();

DROP TRIGGER IF EXISTS aa_immigration_smart_intake_audit_events_append_only ON public.immigration_smart_intake_audit_events;
CREATE TRIGGER aa_immigration_smart_intake_audit_events_append_only
  BEFORE UPDATE OR DELETE ON public.immigration_smart_intake_audit_events
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_audit_append_only();

REVOKE UPDATE, DELETE, TRUNCATE ON TABLE
  public.immigration_profile_versions,
  public.immigration_question_review_comments,
  public.immigration_form_render_outputs,
  public.immigration_smart_intake_audit_events
FROM PUBLIC, anon, authenticated, service_role;
