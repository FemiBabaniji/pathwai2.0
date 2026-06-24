ALTER TABLE public.immigration_form_templates
  DROP CONSTRAINT IF EXISTS immigration_form_templates_slug_key;

ALTER TABLE public.immigration_form_templates
  ADD CONSTRAINT immigration_form_templates_tenant_slug_key
  UNIQUE (tenant_id, slug);

ALTER TABLE public.immigration_smart_intake_templates
  DROP CONSTRAINT IF EXISTS immigration_smart_intake_templates_slug_key;

ALTER TABLE public.immigration_smart_intake_templates
  ADD CONSTRAINT immigration_smart_intake_templates_tenant_slug_key
  UNIQUE (tenant_id, slug);

CREATE TABLE IF NOT EXISTS public.immigration_bank_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  canonical_identifier TEXT NOT NULL,
  domain_key TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, canonical_identifier),
  CHECK (jsonb_typeof(metadata_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_bank_questions_tenant_domain_idx
  ON public.immigration_bank_questions (tenant_id, domain_key, created_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_bank_question_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.immigration_bank_questions(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL CHECK (version_number > 0),
  status TEXT NOT NULL CHECK (status IN ('draft', 'proposed', 'published', 'archived')),
  prompt TEXT NOT NULL,
  help_text TEXT,
  input_type TEXT NOT NULL,
  validation_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  options_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  visibility_rule_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  requirement_rule_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  ai_provenance_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  change_summary TEXT,
  published_at TIMESTAMPTZ,
  published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  supersedes_version_id UUID REFERENCES public.immigration_bank_question_versions(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (question_id, version_number),
  CHECK (jsonb_typeof(validation_json) = 'object'),
  CHECK (jsonb_typeof(options_json) = 'array'),
  CHECK (jsonb_typeof(visibility_rule_json) = 'object'),
  CHECK (jsonb_typeof(requirement_rule_json) = 'object'),
  CHECK (jsonb_typeof(ai_provenance_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_bank_question_versions_question_status_idx
  ON public.immigration_bank_question_versions (question_id, status, version_number DESC);

CREATE INDEX IF NOT EXISTS immigration_bank_question_versions_tenant_published_idx
  ON public.immigration_bank_question_versions (tenant_id, status, published_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_bank_form_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  form_template_version_id UUID NOT NULL REFERENCES public.immigration_form_template_versions(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.immigration_bank_questions(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 1000,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (form_template_version_id, question_id),
  CHECK (jsonb_typeof(metadata_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_bank_form_requirements_form_idx
  ON public.immigration_bank_form_requirements (form_template_version_id, sort_order, created_at ASC);

CREATE TABLE IF NOT EXISTS public.immigration_bank_form_field_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  form_template_version_id UUID NOT NULL REFERENCES public.immigration_form_template_versions(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.immigration_bank_questions(id) ON DELETE CASCADE,
  formatter_key TEXT,
  mapping_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (form_template_version_id, question_id),
  CHECK (jsonb_typeof(mapping_json) = 'object'),
  CHECK (jsonb_typeof(metadata_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_bank_form_field_mappings_form_idx
  ON public.immigration_bank_form_field_mappings (form_template_version_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.immigration_profile_update_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  request_id UUID REFERENCES public.immigration_requests(id) ON DELETE SET NULL,
  source_submission_id UUID REFERENCES public.immigration_questionnaire_submissions(id) ON DELETE SET NULL,
  proposal_status TEXT NOT NULL CHECK (proposal_status IN ('draft', 'proposed', 'approved', 'rejected', 'committed')),
  proposed_patch_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  proposed_field_meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  rationale TEXT,
  ai_provenance_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  approved_profile_version_id UUID REFERENCES public.immigration_profile_versions(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (jsonb_typeof(proposed_patch_json) = 'object'),
  CHECK (jsonb_typeof(proposed_field_meta_json) = 'object'),
  CHECK (jsonb_typeof(ai_provenance_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_profile_update_proposals_matter_status_idx
  ON public.immigration_profile_update_proposals (matter_id, proposal_status, created_at DESC);

ALTER TABLE public.immigration_bank_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_bank_question_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_bank_form_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_bank_form_field_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_profile_update_proposals ENABLE ROW LEVEL SECURITY;

CREATE POLICY immigration_bank_questions_tenant_select
  ON public.immigration_bank_questions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_bank_questions.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_bank_question_versions_tenant_select
  ON public.immigration_bank_question_versions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_bank_question_versions.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_bank_form_requirements_tenant_select
  ON public.immigration_bank_form_requirements
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_bank_form_requirements.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_bank_form_field_mappings_tenant_select
  ON public.immigration_bank_form_field_mappings
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_bank_form_field_mappings.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_profile_update_proposals_tenant_select
  ON public.immigration_profile_update_proposals
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_profile_update_proposals.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

DROP TRIGGER IF EXISTS immigration_bank_questions_updated_at ON public.immigration_bank_questions;
CREATE TRIGGER immigration_bank_questions_updated_at
  BEFORE UPDATE ON public.immigration_bank_questions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS immigration_bank_question_versions_updated_at ON public.immigration_bank_question_versions;
CREATE TRIGGER immigration_bank_question_versions_updated_at
  BEFORE UPDATE ON public.immigration_bank_question_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS immigration_bank_form_requirements_updated_at ON public.immigration_bank_form_requirements;
CREATE TRIGGER immigration_bank_form_requirements_updated_at
  BEFORE UPDATE ON public.immigration_bank_form_requirements
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS immigration_bank_form_field_mappings_updated_at ON public.immigration_bank_form_field_mappings;
CREATE TRIGGER immigration_bank_form_field_mappings_updated_at
  BEFORE UPDATE ON public.immigration_bank_form_field_mappings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS immigration_profile_update_proposals_updated_at ON public.immigration_profile_update_proposals;
CREATE TRIGGER immigration_profile_update_proposals_updated_at
  BEFORE UPDATE ON public.immigration_profile_update_proposals
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
