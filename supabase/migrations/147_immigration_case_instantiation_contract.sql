CREATE TABLE IF NOT EXISTS public.immigration_case_blueprints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  default_matter_type TEXT,
  default_pathway TEXT,
  default_stream TEXT,
  default_jurisdiction TEXT,
  default_current_stage_key TEXT NOT NULL,
  default_risk_status TEXT NOT NULL DEFAULT 'watching',
  default_verification_status TEXT NOT NULL DEFAULT 'in_review',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS immigration_case_blueprints_global_slug_idx
  ON public.immigration_case_blueprints (slug)
  WHERE tenant_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS immigration_case_blueprints_tenant_slug_idx
  ON public.immigration_case_blueprints (tenant_id, slug)
  WHERE tenant_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.immigration_case_blueprint_stage_overlays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blueprint_id UUID NOT NULL REFERENCES public.immigration_case_blueprints(id) ON DELETE CASCADE,
  stage_key TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  stage_label_override TEXT,
  owner_summary_override TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS immigration_case_blueprint_stage_overlays_blueprint_idx
  ON public.immigration_case_blueprint_stage_overlays (blueprint_id, stage_key);

CREATE UNIQUE INDEX IF NOT EXISTS immigration_case_blueprint_stage_overlays_unique_idx
  ON public.immigration_case_blueprint_stage_overlays (blueprint_id, stage_key);

CREATE TABLE IF NOT EXISTS public.immigration_case_blueprint_request_packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blueprint_id UUID NOT NULL REFERENCES public.immigration_case_blueprints(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  group_key TEXT NOT NULL,
  group_title TEXT NOT NULL,
  group_description TEXT,
  stage_key TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  surface_type TEXT NOT NULL,
  request_kind TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'normal',
  blocking BOOLEAN NOT NULL DEFAULT FALSE,
  due_offset_days INTEGER,
  person_scope TEXT NOT NULL DEFAULT 'principal_applicant',
  enabled_by_default BOOLEAN NOT NULL DEFAULT TRUE,
  materialize_on_instantiation BOOLEAN NOT NULL DEFAULT TRUE,
  rationale TEXT,
  document_class TEXT,
  canonical_paths TEXT[] NOT NULL DEFAULT '{}',
  questionnaire_template_json JSONB,
  document_requirement_json JSONB,
  info_request_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS immigration_case_blueprint_request_packs_slug_idx
  ON public.immigration_case_blueprint_request_packs (blueprint_id, slug);

CREATE INDEX IF NOT EXISTS immigration_case_blueprint_request_packs_group_idx
  ON public.immigration_case_blueprint_request_packs (blueprint_id, stage_key, group_key);

CREATE TABLE IF NOT EXISTS public.immigration_case_blueprint_widget_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blueprint_id UUID NOT NULL REFERENCES public.immigration_case_blueprints(id) ON DELETE CASCADE,
  widget_type TEXT NOT NULL,
  widget_key TEXT NOT NULL,
  stage_key TEXT,
  placement TEXT NOT NULL DEFAULT 'canvas',
  visibility_scope TEXT NOT NULL DEFAULT 'portal',
  status TEXT NOT NULL DEFAULT 'active',
  priority INTEGER NOT NULL DEFAULT 1,
  drill_surface TEXT NOT NULL DEFAULT 'sidebar',
  summary TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS immigration_case_blueprint_widget_profiles_blueprint_idx
  ON public.immigration_case_blueprint_widget_profiles (blueprint_id, priority);

CREATE UNIQUE INDEX IF NOT EXISTS immigration_case_blueprint_widget_profiles_unique_idx
  ON public.immigration_case_blueprint_widget_profiles (blueprint_id, widget_type, widget_key);

CREATE TABLE IF NOT EXISTS public.immigration_case_blueprint_ai_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blueprint_id UUID NOT NULL REFERENCES public.immigration_case_blueprints(id) ON DELETE CASCADE,
  profile_key TEXT NOT NULL,
  assistant_scope TEXT,
  escalation_message TEXT,
  booking_escalation_preferred BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS immigration_case_blueprint_ai_profiles_blueprint_key_idx
  ON public.immigration_case_blueprint_ai_profiles (blueprint_id, profile_key);

CREATE TABLE IF NOT EXISTS public.immigration_case_instantiations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  matter_id UUID REFERENCES public.immigration_matters(id) ON DELETE SET NULL,
  blueprint_id UUID NOT NULL REFERENCES public.immigration_case_blueprints(id) ON DELETE RESTRICT,
  blueprint_version INTEGER NOT NULL,
  operator_user_id UUID,
  resolved_contract_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  public_contract_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  materialized_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS immigration_case_instantiations_portal_idx
  ON public.immigration_case_instantiations (portal_id);

CREATE INDEX IF NOT EXISTS immigration_case_instantiations_matter_idx
  ON public.immigration_case_instantiations (matter_id, created_at DESC);

ALTER TABLE public.immigration_case_blueprints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_case_blueprint_stage_overlays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_case_blueprint_request_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_case_blueprint_widget_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_case_blueprint_ai_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_case_instantiations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS immigration_case_blueprints_tenant_select
  ON public.immigration_case_blueprints;
CREATE POLICY immigration_case_blueprints_tenant_select
  ON public.immigration_case_blueprints
  FOR SELECT
  USING (
    tenant_id IS NULL
    OR EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_case_blueprints.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS immigration_case_blueprint_stage_overlays_tenant_select
  ON public.immigration_case_blueprint_stage_overlays;
CREATE POLICY immigration_case_blueprint_stage_overlays_tenant_select
  ON public.immigration_case_blueprint_stage_overlays
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.immigration_case_blueprints b
      LEFT JOIN public.tenant_members tm
        ON tm.tenant_id = b.tenant_id
       AND tm.user_id = auth.uid()
      WHERE b.id = immigration_case_blueprint_stage_overlays.blueprint_id
        AND (b.tenant_id IS NULL OR tm.user_id IS NOT NULL)
    )
  );

DROP POLICY IF EXISTS immigration_case_blueprint_request_packs_tenant_select
  ON public.immigration_case_blueprint_request_packs;
CREATE POLICY immigration_case_blueprint_request_packs_tenant_select
  ON public.immigration_case_blueprint_request_packs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.immigration_case_blueprints b
      LEFT JOIN public.tenant_members tm
        ON tm.tenant_id = b.tenant_id
       AND tm.user_id = auth.uid()
      WHERE b.id = immigration_case_blueprint_request_packs.blueprint_id
        AND (b.tenant_id IS NULL OR tm.user_id IS NOT NULL)
    )
  );

DROP POLICY IF EXISTS immigration_case_blueprint_widget_profiles_tenant_select
  ON public.immigration_case_blueprint_widget_profiles;
CREATE POLICY immigration_case_blueprint_widget_profiles_tenant_select
  ON public.immigration_case_blueprint_widget_profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.immigration_case_blueprints b
      LEFT JOIN public.tenant_members tm
        ON tm.tenant_id = b.tenant_id
       AND tm.user_id = auth.uid()
      WHERE b.id = immigration_case_blueprint_widget_profiles.blueprint_id
        AND (b.tenant_id IS NULL OR tm.user_id IS NOT NULL)
    )
  );

DROP POLICY IF EXISTS immigration_case_blueprint_ai_profiles_tenant_select
  ON public.immigration_case_blueprint_ai_profiles;
CREATE POLICY immigration_case_blueprint_ai_profiles_tenant_select
  ON public.immigration_case_blueprint_ai_profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.immigration_case_blueprints b
      LEFT JOIN public.tenant_members tm
        ON tm.tenant_id = b.tenant_id
       AND tm.user_id = auth.uid()
      WHERE b.id = immigration_case_blueprint_ai_profiles.blueprint_id
        AND (b.tenant_id IS NULL OR tm.user_id IS NOT NULL)
    )
  );

DROP POLICY IF EXISTS immigration_case_instantiations_tenant_select
  ON public.immigration_case_instantiations;
CREATE POLICY immigration_case_instantiations_tenant_select
  ON public.immigration_case_instantiations
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_case_instantiations.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

DROP TRIGGER IF EXISTS immigration_case_blueprints_updated_at ON public.immigration_case_blueprints;
CREATE TRIGGER immigration_case_blueprints_updated_at
  BEFORE UPDATE ON public.immigration_case_blueprints
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS immigration_case_instantiations_updated_at ON public.immigration_case_instantiations;
CREATE TRIGGER immigration_case_instantiations_updated_at
  BEFORE UPDATE ON public.immigration_case_instantiations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.immigration_case_blueprints (
  id,
  tenant_id,
  slug,
  title,
  summary,
  version,
  default_matter_type,
  default_pathway,
  default_stream,
  default_jurisdiction,
  default_current_stage_key,
  default_risk_status,
  default_verification_status,
  is_active
) VALUES
  (
    '6f267584-8530-47d5-a338-2f0894e78101',
    NULL,
    'express-entry-pr',
    'Express Entry PR',
    'Assessment-to-filing blueprint for Express Entry permanent residence cases.',
    1,
    'Permanent residence case',
    'Express Entry',
    'Federal Skilled Worker',
    'Canada',
    'eligibility_assessment',
    'watching',
    'in_review',
    TRUE
  ),
  (
    '8e2fa0db-4d5f-4d30-a9e6-fc8572576102',
    NULL,
    'family-sponsorship-pr',
    'Family Sponsorship PR',
    'Family sponsorship blueprint with sponsorship-focused asks and stage overlays.',
    1,
    'Family sponsorship case',
    'Family Sponsorship',
    'Spouse or partner sponsorship',
    'Canada',
    'eligibility_assessment',
    'watching',
    'in_review',
    TRUE
  )
ON CONFLICT DO NOTHING;

INSERT INTO public.immigration_case_blueprint_stage_overlays (
  blueprint_id,
  stage_key,
  is_enabled,
  stage_label_override,
  owner_summary_override
) VALUES
  (
    '8e2fa0db-4d5f-4d30-a9e6-fc8572576102',
    'pool_active',
    FALSE,
    NULL,
    NULL
  ),
  (
    '8e2fa0db-4d5f-4d30-a9e6-fc8572576102',
    'ita_received',
    FALSE,
    NULL,
    NULL
  ),
  (
    '8e2fa0db-4d5f-4d30-a9e6-fc8572576102',
    'eapr_preparation',
    TRUE,
    'Application preparation',
    'We are assembling the sponsorship package, declarations, and supporting evidence.'
  )
ON CONFLICT DO NOTHING;

INSERT INTO public.immigration_case_blueprint_request_packs (
  id,
  blueprint_id,
  slug,
  group_key,
  group_title,
  group_description,
  stage_key,
  title,
  description,
  surface_type,
  request_kind,
  priority,
  blocking,
  due_offset_days,
  person_scope,
  enabled_by_default,
  materialize_on_instantiation,
  rationale,
  document_class,
  canonical_paths,
  questionnaire_template_json,
  document_requirement_json,
  info_request_json
) VALUES
  (
    '63fb0d4b-6b2c-47f9-9f31-e2b7a3837a11',
    '6f267584-8530-47d5-a338-2f0894e78101',
    'assessment-intake-questionnaire',
    'assessment-intake',
    'Assessment and intake',
    'Collect the declared facts needed to confirm pathway fit and build the initial case graph.',
    'eligibility_assessment',
    'Complete your intake questionnaire',
    'Share your immigration status, passport identity, and core pathway facts.',
    'form',
    'questionnaire',
    'high',
    TRUE,
    3,
    'principal_applicant',
    TRUE,
    TRUE,
    'We need declared facts before we can validate eligibility and attach the right evidence asks.',
    NULL,
    ARRAY['client.full_name', 'client.passport_number', 'client.current_status'],
    '{
      "id": "immigration-intake-v2",
      "title": "Immigration intake questionnaire",
      "description": "Structured intake used to confirm pathway facts, passport identity, and current status.",
      "questions": [
        {
          "id": "client_full_name",
          "label": "What is your full legal name as it appears on your passport?",
          "type": "text",
          "required": true,
          "canonicalPath": "client.full_name"
        },
        {
          "id": "client_passport_number",
          "label": "What is your current passport number?",
          "type": "text",
          "required": true,
          "canonicalPath": "client.passport_number"
        },
        {
          "id": "client_current_status",
          "label": "What is your current immigration status?",
          "type": "single_select",
          "required": true,
          "canonicalPath": "client.current_status",
          "options": [
            { "id": "visitor", "label": "Visitor" },
            { "id": "student", "label": "Student" },
            { "id": "worker", "label": "Worker" },
            { "id": "outside_canada", "label": "Outside Canada" }
          ]
        }
      ]
    }'::jsonb,
    NULL,
    NULL
  ),
  (
    '9ddcaad4-d679-4a56-a05d-7d5070a13b12',
    '6f267584-8530-47d5-a338-2f0894e78101',
    'assessment-principal-passport',
    'assessment-intake',
    'Assessment and intake',
    'Collect the declared facts needed to confirm pathway fit and build the initial case graph.',
    'eligibility_assessment',
    'Upload passport bio page',
    'We need a clear passport bio page to verify identity and expiry.',
    'documents',
    'document_upload',
    'high',
    TRUE,
    5,
    'principal_applicant',
    TRUE,
    TRUE,
    'Identity evidence anchors the canonical profile and later filing artifacts.',
    'passport',
    ARRAY['client.passport_number'],
    NULL,
    '{
      "label": "Passport bio page",
      "acceptedTypes": ["pdf", "jpg", "jpeg", "png"],
      "maxFiles": 2
    }'::jsonb,
    NULL
  ),
  (
    '219d7b7d-8c0d-4e31-bc6d-1f7f1f421513',
    '6f267584-8530-47d5-a338-2f0894e78101',
    'assessment-family-passports',
    'assessment-intake',
    'Assessment and intake',
    'Collect the declared facts needed to confirm pathway fit and build the initial case graph.',
    'eligibility_assessment',
    'Upload accompanying family passports',
    'Attach passport bio pages for declared accompanying family members.',
    'documents',
    'document_upload',
    'normal',
    FALSE,
    6,
    'accompanying_family',
    TRUE,
    TRUE,
    'Family scope changes document completeness and later admissibility review.',
    'passport',
    ARRAY['family.passport_number'],
    NULL,
    '{
      "label": "Family passport bio page",
      "acceptedTypes": ["pdf", "jpg", "jpeg", "png"],
      "maxFiles": 2
    }'::jsonb,
    NULL
  ),
  (
    '8aa4eb82-0d13-4259-82b2-e3229a1bc314',
    '6f267584-8530-47d5-a338-2f0894e78101',
    'assessment-proof-of-funds',
    'assessment-intake',
    'Assessment and intake',
    'Collect the declared facts needed to confirm pathway fit and build the initial case graph.',
    'eligibility_assessment',
    'Upload proof of funds',
    'Share current proof-of-funds documents for the selected pathway.',
    'documents',
    'document_upload',
    'normal',
    FALSE,
    7,
    'principal_applicant',
    TRUE,
    TRUE,
    'Funds evidence influences pathway readiness and later document strategy.',
    'proof_of_funds',
    ARRAY['client.proof_of_funds'],
    NULL,
    '{
      "label": "Proof of funds",
      "acceptedTypes": ["pdf", "jpg", "jpeg", "png"],
      "maxFiles": 4
    }'::jsonb,
    NULL
  ),
  (
    '27c73df8-a20b-4795-af9c-fb77cead5a15',
    '6f267584-8530-47d5-a338-2f0894e78101',
    'assessment-identity-confirmation',
    'assessment-intake',
    'Assessment and intake',
    'Collect the declared facts needed to confirm pathway fit and build the initial case graph.',
    'eligibility_assessment',
    'Confirm your legal name and case details',
    'Review the current identity, pathway, and family scope details and confirm they are correct.',
    'info',
    'clarification',
    'normal',
    FALSE,
    4,
    'principal_applicant',
    TRUE,
    TRUE,
    'The operator needs an explicit acknowledgement that the opening case facts are accurate.',
    NULL,
    ARRAY[]::text[],
    NULL,
    NULL,
    '{
      "body": "Review the legal name spelling, family scope, and case facts currently shown in your workspace, then acknowledge that they are correct or ready for consultant follow-up.",
      "acknowledgementLabel": "I confirm these details",
      "acknowledgeRequired": true
    }'::jsonb
  ),
  (
    '86da9f2d-11ca-4888-a5e4-e97ec0e78d16',
    '6f267584-8530-47d5-a338-2f0894e78101',
    'assessment-booking-call',
    'assessment-support',
    'Consultant support',
    'Open the client-facing support and scheduling surfaces for the matter.',
    'eligibility_assessment',
    'Book a consultant review call',
    'Reserve time with your consultant to review the case and missing evidence.',
    'info',
    'booking',
    'normal',
    FALSE,
    6,
    'principal_applicant',
    TRUE,
    TRUE,
    'A live review call is part of the supported intake experience for this blueprint.',
    NULL,
    ARRAY[]::text[],
    NULL,
    NULL,
    NULL
  ),
  (
    '03eebdf0-bc10-4eb2-8b46-395a3214f217',
    '6f267584-8530-47d5-a338-2f0894e78101',
    'eapr-police-certificates',
    'eapr-preparation',
    'eAPR preparation',
    'Projected future asks for the document-heavy filing stage.',
    'eapr_preparation',
    'Upload police certificates',
    'Prepare police certificates for all required jurisdictions before final filing.',
    'documents',
    'document_upload',
    'high',
    TRUE,
    5,
    'principal_applicant',
    TRUE,
    FALSE,
    'This is a future filing-stage obligation and should not materialize until the case advances.',
    'police_certificate',
    ARRAY['client.police_certificate'],
    NULL,
    '{
      "label": "Police certificate",
      "acceptedTypes": ["pdf", "jpg", "jpeg", "png"],
      "maxFiles": 8
    }'::jsonb,
    NULL
  ),
  (
    '43c115f7-1b20-4f1f-941b-1bdff85d4051',
    '8e2fa0db-4d5f-4d30-a9e6-fc8572576102',
    'family-intake-questionnaire',
    'family-sponsorship-intake',
    'Family sponsorship intake',
    'Collect sponsor, applicant, and relationship facts to open the sponsorship case cleanly.',
    'eligibility_assessment',
    'Complete your sponsorship intake questionnaire',
    'Share sponsor, applicant, and relationship history details.',
    'form',
    'questionnaire',
    'high',
    TRUE,
    3,
    'principal_applicant',
    TRUE,
    TRUE,
    'The sponsorship case starts with declared relationship and status facts.',
    NULL,
    ARRAY['client.full_name', 'family.relationship_history'],
    '{
      "id": "family-sponsorship-intake-v1",
      "title": "Family sponsorship intake questionnaire",
      "description": "Structured intake for sponsorship relationship and applicant facts.",
      "questions": [
        {
          "id": "client_full_name",
          "label": "What is the applicant''s full legal name?",
          "type": "text",
          "required": true,
          "canonicalPath": "client.full_name"
        },
        {
          "id": "relationship_history",
          "label": "Describe the relationship history relevant to this sponsorship.",
          "type": "textarea",
          "required": true,
          "canonicalPath": "family.relationship_history"
        }
      ]
    }'::jsonb,
    NULL,
    NULL
  ),
  (
    '1faa4a2b-f318-4db9-9d82-b1607f92f218',
    '8e2fa0db-4d5f-4d30-a9e6-fc8572576102',
    'family-principal-passport',
    'family-sponsorship-intake',
    'Family sponsorship intake',
    'Collect sponsor, applicant, and relationship facts to open the sponsorship case cleanly.',
    'eligibility_assessment',
    'Upload applicant passport bio page',
    'We need a clear passport bio page for the principal applicant.',
    'documents',
    'document_upload',
    'high',
    TRUE,
    5,
    'principal_applicant',
    TRUE,
    TRUE,
    'Identity evidence anchors the sponsorship file and later package assembly.',
    'passport',
    ARRAY['client.passport_number'],
    NULL,
    '{
      "label": "Applicant passport bio page",
      "acceptedTypes": ["pdf", "jpg", "jpeg", "png"],
      "maxFiles": 2
    }'::jsonb,
    NULL
  ),
  (
    '5fe8903b-9124-4d53-9966-f59ece36ca28',
    '8e2fa0db-4d5f-4d30-a9e6-fc8572576102',
    'family-relationship-evidence',
    'family-sponsorship-intake',
    'Family sponsorship intake',
    'Collect sponsor, applicant, and relationship facts to open the sponsorship case cleanly.',
    'eligibility_assessment',
    'Upload relationship evidence',
    'Share the initial relationship evidence you already have available.',
    'documents',
    'document_upload',
    'normal',
    FALSE,
    7,
    'principal_applicant',
    TRUE,
    TRUE,
    'Relationship evidence shapes the later sponsorship package and review queue.',
    'relationship_evidence',
    ARRAY['family.relationship_evidence'],
    NULL,
    '{
      "label": "Relationship evidence",
      "acceptedTypes": ["pdf", "jpg", "jpeg", "png"],
      "maxFiles": 12
    }'::jsonb,
    NULL
  ),
  (
    '8b0fb9bc-f235-4704-a84e-8b922ca98232',
    '8e2fa0db-4d5f-4d30-a9e6-fc8572576102',
    'family-identity-confirmation',
    'family-sponsorship-intake',
    'Family sponsorship intake',
    'Collect sponsor, applicant, and relationship facts to open the sponsorship case cleanly.',
    'eligibility_assessment',
    'Confirm your case details',
    'Review the applicant, sponsor, and relationship details currently captured in the case.',
    'info',
    'clarification',
    'normal',
    FALSE,
    4,
    'principal_applicant',
    TRUE,
    TRUE,
    'The opening sponsorship facts should be explicitly acknowledged by the client.',
    NULL,
    ARRAY[]::text[],
    NULL,
    NULL,
    '{
      "body": "Review the applicant, sponsor, and relationship details currently shown in your workspace, then acknowledge that they are correct or ready for consultant follow-up.",
      "acknowledgementLabel": "I confirm these details",
      "acknowledgeRequired": true
    }'::jsonb
  ),
  (
    '88cd9758-7df8-4e66-ab4a-fb1cb76f6859',
    '8e2fa0db-4d5f-4d30-a9e6-fc8572576102',
    'family-booking-call',
    'family-sponsorship-support',
    'Consultant support',
    'Open the client-facing support and scheduling surfaces for the sponsorship matter.',
    'eligibility_assessment',
    'Book a consultant review call',
    'Reserve time with your consultant to review the sponsorship case and missing evidence.',
    'info',
    'booking',
    'normal',
    FALSE,
    6,
    'principal_applicant',
    TRUE,
    TRUE,
    'A live review call is part of the supported intake experience for this blueprint.',
    NULL,
    ARRAY[]::text[],
    NULL,
    NULL,
    NULL
  )
ON CONFLICT DO NOTHING;

INSERT INTO public.immigration_case_blueprint_widget_profiles (
  blueprint_id,
  widget_type,
  widget_key,
  stage_key,
  placement,
  visibility_scope,
  status,
  priority,
  drill_surface,
  summary,
  metadata
) VALUES
  ('6f267584-8530-47d5-a338-2f0894e78101', 'consultant_note', 'note_from_consultant', 'eligibility_assessment', 'canvas', 'portal', 'active', 1, 'sidebar', 'Consultant note pinned to the workspace top row.', '{"columnSpan": 6}'::jsonb),
  ('6f267584-8530-47d5-a338-2f0894e78101', 'case_summary', 'your_case', 'eligibility_assessment', 'canvas', 'portal', 'active', 2, 'sidebar', 'Matter summary and current case posture.', '{"columnSpan": 4}'::jsonb),
  ('6f267584-8530-47d5-a338-2f0894e78101', 'action_items', 'for_you_to_do', 'eligibility_assessment', 'canvas', 'portal', 'active', 3, 'sidebar', 'Action registry for open client requests.', '{"columnSpan": 2}'::jsonb),
  ('6f267584-8530-47d5-a338-2f0894e78101', 'stage_overview', 'application_stages', 'eligibility_assessment', 'canvas', 'portal', 'active', 4, 'sidebar', 'Stage engine overview and blockers.', '{"columnSpan": 3}'::jsonb),
  ('6f267584-8530-47d5-a338-2f0894e78101', 'document_list', 'documents', 'eligibility_assessment', 'canvas', 'portal', 'active', 5, 'page', 'Required and uploaded evidence.', '{"columnSpan": 3}'::jsonb),
  ('6f267584-8530-47d5-a338-2f0894e78101', 'glance_metrics', 'at_a_glance', 'eligibility_assessment', 'canvas', 'portal', 'active', 6, 'sidebar', 'Compact case metrics.', '{"columnSpan": 2}'::jsonb),
  ('6f267584-8530-47d5-a338-2f0894e78101', 'appointment_scheduler', 'book_a_call', 'eligibility_assessment', 'canvas', 'portal', 'active', 7, 'page', 'Booking flow for calls and appointments.', '{"columnSpan": 2}'::jsonb),
  ('6f267584-8530-47d5-a338-2f0894e78101', 'family_checklist', 'family_checklist', 'eligibility_assessment', 'canvas', 'portal', 'active', 8, 'sidebar', 'Family member completeness and switching.', '{"columnSpan": 2}'::jsonb),
  ('6f267584-8530-47d5-a338-2f0894e78101', 'activity_feed', 'recent_activity', 'submitted_to_ircc', 'canvas', 'portal', 'active', 9, 'sidebar', 'Recent activity log.', '{"columnSpan": 3}'::jsonb),
  ('6f267584-8530-47d5-a338-2f0894e78101', 'journey_timeline', 'journey_timeline', 'submitted_to_ircc', 'canvas', 'portal', 'active', 10, 'sidebar', 'End-to-end immigration timeline.', '{"columnSpan": 6}'::jsonb),
  ('8e2fa0db-4d5f-4d30-a9e6-fc8572576102', 'consultant_note', 'note_from_consultant', 'eligibility_assessment', 'canvas', 'portal', 'active', 1, 'sidebar', 'Consultant note pinned to the workspace top row.', '{"columnSpan": 6}'::jsonb),
  ('8e2fa0db-4d5f-4d30-a9e6-fc8572576102', 'case_summary', 'your_case', 'eligibility_assessment', 'canvas', 'portal', 'active', 2, 'sidebar', 'Matter summary and current case posture.', '{"columnSpan": 4}'::jsonb),
  ('8e2fa0db-4d5f-4d30-a9e6-fc8572576102', 'action_items', 'for_you_to_do', 'eligibility_assessment', 'canvas', 'portal', 'active', 3, 'sidebar', 'Action registry for open client requests.', '{"columnSpan": 2}'::jsonb),
  ('8e2fa0db-4d5f-4d30-a9e6-fc8572576102', 'stage_overview', 'application_stages', 'eligibility_assessment', 'canvas', 'portal', 'active', 4, 'sidebar', 'Stage engine overview and blockers.', '{"columnSpan": 3}'::jsonb),
  ('8e2fa0db-4d5f-4d30-a9e6-fc8572576102', 'document_list', 'documents', 'eligibility_assessment', 'canvas', 'portal', 'active', 5, 'page', 'Required and uploaded evidence.', '{"columnSpan": 3}'::jsonb),
  ('8e2fa0db-4d5f-4d30-a9e6-fc8572576102', 'glance_metrics', 'at_a_glance', 'eligibility_assessment', 'canvas', 'portal', 'active', 6, 'sidebar', 'Compact case metrics.', '{"columnSpan": 2}'::jsonb),
  ('8e2fa0db-4d5f-4d30-a9e6-fc8572576102', 'appointment_scheduler', 'book_a_call', 'eligibility_assessment', 'canvas', 'portal', 'active', 7, 'page', 'Booking flow for calls and appointments.', '{"columnSpan": 2}'::jsonb),
  ('8e2fa0db-4d5f-4d30-a9e6-fc8572576102', 'family_checklist', 'family_checklist', 'eligibility_assessment', 'canvas', 'portal', 'active', 8, 'sidebar', 'Family member completeness and switching.', '{"columnSpan": 2}'::jsonb),
  ('8e2fa0db-4d5f-4d30-a9e6-fc8572576102', 'activity_feed', 'recent_activity', 'submitted_to_ircc', 'canvas', 'portal', 'active', 9, 'sidebar', 'Recent activity log.', '{"columnSpan": 3}'::jsonb),
  ('8e2fa0db-4d5f-4d30-a9e6-fc8572576102', 'journey_timeline', 'journey_timeline', 'submitted_to_ircc', 'canvas', 'portal', 'active', 10, 'sidebar', 'End-to-end immigration timeline.', '{"columnSpan": 6}'::jsonb)
ON CONFLICT DO NOTHING;

INSERT INTO public.immigration_case_blueprint_ai_profiles (
  blueprint_id,
  profile_key,
  assistant_scope,
  escalation_message,
  booking_escalation_preferred,
  is_active,
  metadata
) VALUES
  (
    '6f267584-8530-47d5-a338-2f0894e78101',
    'immigration_workspace_default',
    'case_graph + smart_intake + grounded_documents',
    'I can summarize the facts visible in this workspace, but eligibility and legal signoff still require consultant review.',
    TRUE,
    TRUE,
    '{}'::jsonb
  ),
  (
    '8e2fa0db-4d5f-4d30-a9e6-fc8572576102',
    'immigration_family_sponsorship',
    'case_graph + smart_intake + grounded_documents',
    'I can summarize the facts visible in this workspace, but sponsorship eligibility and legal signoff still require consultant review.',
    TRUE,
    TRUE,
    '{}'::jsonb
  )
ON CONFLICT DO NOTHING;
