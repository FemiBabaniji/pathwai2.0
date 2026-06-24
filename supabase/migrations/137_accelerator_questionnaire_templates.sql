-- ============================================================================
-- 137: Durable accelerator questionnaire templates
-- ============================================================================
-- Adds first-class operator-managed questionnaire templates for public intake,
-- recurring founder check-ins, and triggered portal request flows.

CREATE TABLE IF NOT EXISTS public.accelerator_questionnaire_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  questionnaire_slug TEXT NOT NULL,
  kind TEXT NOT NULL
    CHECK (kind IN ('public_intake', 'recurring_check_in', 'triggered_survey', 'goal_completion')),
  delivery_mode TEXT NOT NULL
    CHECK (delivery_mode IN ('public_link', 'portal_request')),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'live', 'archived')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sections_json JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(sections_json) = 'array'),
  distribution_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(distribution_json) = 'object'),
  integration_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(integration_json) = 'object'),
  ui_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(ui_json) = 'object'),
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT accelerator_questionnaire_templates_slug_unique UNIQUE (tenant_id, questionnaire_slug),
  CHECK (length(trim(questionnaire_slug)) > 0),
  CHECK (length(trim(title)) > 0)
);

CREATE INDEX IF NOT EXISTS accelerator_questionnaire_templates_tenant_status_idx
  ON public.accelerator_questionnaire_templates (tenant_id, status, updated_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS accelerator_questionnaire_templates_one_live_public_intake_idx
  ON public.accelerator_questionnaire_templates (tenant_id)
  WHERE kind = 'public_intake' AND status = 'live';

DROP TRIGGER IF EXISTS accelerator_questionnaire_templates_updated_at
  ON public.accelerator_questionnaire_templates;
CREATE TRIGGER accelerator_questionnaire_templates_updated_at
  BEFORE UPDATE ON public.accelerator_questionnaire_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_questionnaire_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_questionnaire_templates_select_access
  ON public.accelerator_questionnaire_templates;
CREATE POLICY accelerator_questionnaire_templates_select_access
  ON public.accelerator_questionnaire_templates
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_questionnaire_templates_insert_access
  ON public.accelerator_questionnaire_templates;
CREATE POLICY accelerator_questionnaire_templates_insert_access
  ON public.accelerator_questionnaire_templates
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR created_by = auth.uid()
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_questionnaire_templates_update_access
  ON public.accelerator_questionnaire_templates;
CREATE POLICY accelerator_questionnaire_templates_update_access
  ON public.accelerator_questionnaire_templates
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR created_by = auth.uid()
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );
