-- ============================================================================
-- 131: Accelerator operator systems become durable runtime controls
-- ============================================================================
-- Adds durable intake-review, mentor-recommendation, and campaign-template
-- storage so operator controls map to persisted runtime behavior.

CREATE TABLE IF NOT EXISTS public.accelerator_founder_campaign_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  template_key TEXT NOT NULL,
  purpose TEXT NOT NULL
    CHECK (purpose IN ('portal_ready', 'update_request', 'context_refresh', 'stale_profile_nudge')),
  audience TEXT NOT NULL
    CHECK (audience IN ('all_founders', 'segment', 'specific_portals')),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  delivery_channel TEXT NOT NULL DEFAULT 'email'
    CHECK (delivery_channel IN ('email', 'discord')),
  target_portal_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  questionnaire_json JSONB,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT accelerator_founder_campaign_templates_key_unique UNIQUE (tenant_id, template_key),
  CONSTRAINT accelerator_founder_campaign_templates_questionnaire_json_check
    CHECK (questionnaire_json IS NULL OR jsonb_typeof(questionnaire_json) = 'object'),
  CHECK (length(trim(template_key)) > 0),
  CHECK (length(trim(title)) > 0),
  CHECK (length(trim(subject)) > 0),
  CHECK (length(trim(body)) > 0)
);

CREATE INDEX IF NOT EXISTS accelerator_founder_campaign_templates_tenant_status_idx
  ON public.accelerator_founder_campaign_templates (tenant_id, status, updated_at DESC);

DROP TRIGGER IF EXISTS accelerator_founder_campaign_templates_updated_at
  ON public.accelerator_founder_campaign_templates;
CREATE TRIGGER accelerator_founder_campaign_templates_updated_at
  BEFORE UPDATE ON public.accelerator_founder_campaign_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_founder_campaign_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_founder_campaign_templates_select_access
  ON public.accelerator_founder_campaign_templates;
CREATE POLICY accelerator_founder_campaign_templates_select_access
  ON public.accelerator_founder_campaign_templates
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_campaign_templates_insert_access
  ON public.accelerator_founder_campaign_templates;
CREATE POLICY accelerator_founder_campaign_templates_insert_access
  ON public.accelerator_founder_campaign_templates
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR created_by = auth.uid()
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_campaign_templates_update_access
  ON public.accelerator_founder_campaign_templates;
CREATE POLICY accelerator_founder_campaign_templates_update_access
  ON public.accelerator_founder_campaign_templates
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

CREATE TABLE IF NOT EXISTS public.accelerator_portal_intake_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  status TEXT NOT NULL
    CHECK (status IN ('pending', 'approved', 'needs_changes', 'rejected')),
  source_kind TEXT NOT NULL DEFAULT 'airtable_ingestion',
  source_record_id TEXT,
  review_note TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT accelerator_portal_intake_reviews_unique_portal UNIQUE (tenant_id, portal_id),
  CHECK (length(trim(source_kind)) > 0)
);

CREATE INDEX IF NOT EXISTS accelerator_portal_intake_reviews_tenant_status_idx
  ON public.accelerator_portal_intake_reviews (tenant_id, status, updated_at DESC);

DROP TRIGGER IF EXISTS accelerator_portal_intake_reviews_updated_at
  ON public.accelerator_portal_intake_reviews;
CREATE TRIGGER accelerator_portal_intake_reviews_updated_at
  BEFORE UPDATE ON public.accelerator_portal_intake_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_portal_intake_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_portal_intake_reviews_select_access
  ON public.accelerator_portal_intake_reviews;
CREATE POLICY accelerator_portal_intake_reviews_select_access
  ON public.accelerator_portal_intake_reviews
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_portal_intake_reviews_insert_access
  ON public.accelerator_portal_intake_reviews;
CREATE POLICY accelerator_portal_intake_reviews_insert_access
  ON public.accelerator_portal_intake_reviews
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_portal_intake_reviews_update_access
  ON public.accelerator_portal_intake_reviews;
CREATE POLICY accelerator_portal_intake_reviews_update_access
  ON public.accelerator_portal_intake_reviews
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

CREATE TABLE IF NOT EXISTS public.accelerator_mentor_assignment_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'dismissed')),
  source TEXT NOT NULL DEFAULT 'intake_review',
  rationale TEXT,
  recommended_mentors_json JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(recommended_mentors_json) = 'array'),
  accepted_mentor_id UUID REFERENCES public.accelerator_tenant_mentors(id) ON DELETE SET NULL,
  assignment_id UUID REFERENCES public.accelerator_tenant_mentor_assignments(id) ON DELETE SET NULL,
  resolution_note TEXT,
  resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT accelerator_mentor_assignment_recommendations_unique_portal UNIQUE (tenant_id, portal_id),
  CHECK (length(trim(source)) > 0)
);

CREATE INDEX IF NOT EXISTS accelerator_mentor_assignment_recommendations_tenant_status_idx
  ON public.accelerator_mentor_assignment_recommendations (tenant_id, status, updated_at DESC);

DROP TRIGGER IF EXISTS accelerator_mentor_assignment_recommendations_updated_at
  ON public.accelerator_mentor_assignment_recommendations;
CREATE TRIGGER accelerator_mentor_assignment_recommendations_updated_at
  BEFORE UPDATE ON public.accelerator_mentor_assignment_recommendations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_mentor_assignment_recommendations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_mentor_assignment_recommendations_select_access
  ON public.accelerator_mentor_assignment_recommendations;
CREATE POLICY accelerator_mentor_assignment_recommendations_select_access
  ON public.accelerator_mentor_assignment_recommendations
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_mentor_assignment_recommendations_insert_access
  ON public.accelerator_mentor_assignment_recommendations;
CREATE POLICY accelerator_mentor_assignment_recommendations_insert_access
  ON public.accelerator_mentor_assignment_recommendations
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_mentor_assignment_recommendations_update_access
  ON public.accelerator_mentor_assignment_recommendations;
CREATE POLICY accelerator_mentor_assignment_recommendations_update_access
  ON public.accelerator_mentor_assignment_recommendations
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );
