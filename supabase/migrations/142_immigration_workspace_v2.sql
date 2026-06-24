CREATE TABLE IF NOT EXISTS public.immigration_matters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL UNIQUE REFERENCES public.engagements(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL,
  client_name TEXT,
  matter_type TEXT,
  pathway TEXT,
  stream TEXT,
  file_number TEXT,
  jurisdiction TEXT,
  current_macro_stage_key TEXT NOT NULL CHECK (current_macro_stage_key IN ('assessment', 'documents', 'submission', 'aftercare')),
  current_stage_key TEXT NOT NULL,
  risk_status TEXT NOT NULL DEFAULT 'watching' CHECK (risk_status IN ('watching', 'needs_attention', 'blocked', 'healthy')),
  verification_status TEXT NOT NULL DEFAULT 'in_review' CHECK (verification_status IN ('pending', 'in_review', 'verified')),
  deadline_at TIMESTAMPTZ,
  summary TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS immigration_matters_tenant_stage_idx
  ON public.immigration_matters (tenant_id, current_macro_stage_key, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_people (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  role_key TEXT NOT NULL CHECK (role_key IN ('principal_applicant', 'spouse', 'child', 'dependent', 'sponsor')),
  display_name TEXT NOT NULL,
  email TEXT,
  relationship_label TEXT,
  citizenship TEXT,
  residence_country TEXT,
  date_of_birth DATE,
  accompanying BOOLEAN NOT NULL DEFAULT true,
  is_primary_contact BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS immigration_people_matter_idx
  ON public.immigration_people (matter_id, role_key, display_name);

CREATE TABLE IF NOT EXISTS public.immigration_family_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  person_id UUID NOT NULL REFERENCES public.immigration_people(id) ON DELETE CASCADE,
  case_role_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (matter_id, person_id)
);

CREATE TABLE IF NOT EXISTS public.immigration_stage_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  macro_stage_key TEXT NOT NULL CHECK (macro_stage_key IN ('assessment', 'documents', 'submission', 'aftercare')),
  stage_key TEXT NOT NULL,
  stage_label TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'active', 'complete', 'blocked')),
  entered_at TIMESTAMPTZ,
  target_date TIMESTAMPTZ,
  completion_summary TEXT,
  blockers JSONB NOT NULL DEFAULT '[]'::jsonb,
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (matter_id, stage_key)
);

CREATE INDEX IF NOT EXISTS immigration_stage_states_matter_idx
  ON public.immigration_stage_states (matter_id, sort_order);

CREATE TABLE IF NOT EXISTS public.immigration_request_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  stage_key TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'complete', 'archived')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS immigration_request_groups_matter_idx
  ON public.immigration_request_groups (matter_id, stage_key, created_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  request_group_id UUID REFERENCES public.immigration_request_groups(id) ON DELETE SET NULL,
  person_id UUID REFERENCES public.immigration_people(id) ON DELETE SET NULL,
  stage_key TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('document_upload', 'questionnaire', 'booking', 'payment', 'confirmation', 'clarification')),
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  blocking BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'requested', 'viewed', 'in_progress', 'submitted', 'processing', 'review_needed', 'done', 'rejected', 'expired')),
  delivery_channels JSONB NOT NULL DEFAULT '["portal"]'::jsonb,
  document_class TEXT,
  questionnaire_template_json JSONB,
  next_step_rule_json JSONB,
  due_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  last_client_response_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS immigration_requests_matter_status_idx
  ON public.immigration_requests (matter_id, status, due_at);

CREATE TABLE IF NOT EXISTS public.immigration_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  person_id UUID REFERENCES public.immigration_people(id) ON DELETE SET NULL,
  request_id UUID REFERENCES public.immigration_requests(id) ON DELETE SET NULL,
  stage_key TEXT NOT NULL,
  classification TEXT NOT NULL,
  label TEXT NOT NULL,
  storage_path TEXT,
  file_name TEXT,
  content_type TEXT,
  upload_status TEXT NOT NULL DEFAULT 'expected' CHECK (upload_status IN ('expected', 'uploaded', 'replaced', 'missing')),
  scan_status TEXT NOT NULL DEFAULT 'pending' CHECK (scan_status IN ('pending', 'accepted', 'needs_review', 'unsupported_document')),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'review_needed', 'verified', 'rejected')),
  review_status TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending', 'review_needed', 'approved', 'rejected')),
  processing_outcome TEXT CHECK (processing_outcome IN ('accepted', 'needs_review', 'needs_clarification', 'missing_attachment', 'mismatch_detected', 'duplicate_submission', 'expired_document', 'unsupported_document')),
  issuing_country TEXT,
  issued_at DATE,
  expires_at DATE,
  derived_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  confidence NUMERIC(5,2),
  policy_violations JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS immigration_documents_matter_idx
  ON public.immigration_documents (matter_id, classification, review_status, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_questionnaire_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  request_id UUID NOT NULL REFERENCES public.immigration_requests(id) ON DELETE CASCADE,
  person_id UUID REFERENCES public.immigration_people(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('draft', 'submitted')),
  answers_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  submitted_by_actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  submitted_by_actor_type TEXT NOT NULL DEFAULT 'user',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS immigration_questionnaire_submissions_request_idx
  ON public.immigration_questionnaire_submissions (request_id, submitted_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_activity_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  person_id UUID REFERENCES public.immigration_people(id) ON DELETE SET NULL,
  request_id UUID REFERENCES public.immigration_requests(id) ON DELETE SET NULL,
  document_id UUID REFERENCES public.immigration_documents(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  summary TEXT NOT NULL,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_type TEXT NOT NULL DEFAULT 'system',
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS immigration_activity_events_portal_idx
  ON public.immigration_activity_events (portal_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_ai_artifacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  request_id UUID REFERENCES public.immigration_requests(id) ON DELETE SET NULL,
  document_id UUID REFERENCES public.immigration_documents(id) ON DELETE SET NULL,
  artifact_type TEXT NOT NULL,
  input_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
  output_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  confidence NUMERIC(5,2),
  requires_review BOOLEAN NOT NULL DEFAULT true,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS immigration_ai_artifacts_matter_idx
  ON public.immigration_ai_artifacts (matter_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_review_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  request_id UUID REFERENCES public.immigration_requests(id) ON DELETE SET NULL,
  document_id UUID REFERENCES public.immigration_documents(id) ON DELETE SET NULL,
  person_id UUID REFERENCES public.immigration_people(id) ON DELETE SET NULL,
  task_type TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved', 'dismissed')),
  resolution_note TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS immigration_review_tasks_matter_idx
  ON public.immigration_review_tasks (matter_id, status, priority, created_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  person_id UUID REFERENCES public.immigration_people(id) ON DELETE SET NULL,
  request_id UUID REFERENCES public.immigration_requests(id) ON DELETE SET NULL,
  appointment_type TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'scheduled', 'completed', 'cancelled')),
  scheduled_at TIMESTAMPTZ,
  location_label TEXT,
  booking_url TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS immigration_appointments_matter_idx
  ON public.immigration_appointments (matter_id, status, scheduled_at);

CREATE TABLE IF NOT EXISTS public.immigration_widget_ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  stage_key TEXT,
  widget_type TEXT NOT NULL,
  widget_key TEXT NOT NULL,
  subject_type TEXT,
  subject_id UUID,
  parent_widget_id UUID REFERENCES public.immigration_widget_ledger_entries(id) ON DELETE SET NULL,
  placement TEXT NOT NULL,
  visibility_scope TEXT NOT NULL DEFAULT 'portal' CHECK (visibility_scope IN ('portal', 'operator', 'shared')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'hidden', 'archived')),
  priority INTEGER NOT NULL DEFAULT 0,
  policy_profile TEXT,
  ai_profile TEXT,
  capability_binding TEXT,
  request_id UUID REFERENCES public.immigration_requests(id) ON DELETE SET NULL,
  document_id UUID REFERENCES public.immigration_documents(id) ON DELETE SET NULL,
  person_id UUID REFERENCES public.immigration_people(id) ON DELETE SET NULL,
  appointment_id UUID REFERENCES public.immigration_appointments(id) ON DELETE SET NULL,
  summary TEXT,
  drill_target TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  last_action_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (matter_id, widget_key)
);

CREATE INDEX IF NOT EXISTS immigration_widget_ledger_entries_matter_idx
  ON public.immigration_widget_ledger_entries (matter_id, priority, created_at);

ALTER TABLE public.immigration_matters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_people ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_family_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_stage_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_request_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_questionnaire_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_activity_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_ai_artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_review_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_widget_ledger_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY immigration_matters_tenant_select
  ON public.immigration_matters
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_matters.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_people_tenant_select
  ON public.immigration_people
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_people.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_family_memberships_tenant_select
  ON public.immigration_family_memberships
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_family_memberships.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_stage_states_tenant_select
  ON public.immigration_stage_states
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_stage_states.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_request_groups_tenant_select
  ON public.immigration_request_groups
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_request_groups.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_requests_tenant_select
  ON public.immigration_requests
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_requests.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_documents_tenant_select
  ON public.immigration_documents
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_documents.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_questionnaire_submissions_tenant_select
  ON public.immigration_questionnaire_submissions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_questionnaire_submissions.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_activity_events_tenant_select
  ON public.immigration_activity_events
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_activity_events.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_ai_artifacts_tenant_select
  ON public.immigration_ai_artifacts
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_ai_artifacts.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_review_tasks_tenant_select
  ON public.immigration_review_tasks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_review_tasks.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_appointments_tenant_select
  ON public.immigration_appointments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_appointments.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_widget_ledger_entries_tenant_select
  ON public.immigration_widget_ledger_entries
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_widget_ledger_entries.tenant_id
        AND tm.user_id = auth.uid()
    )
  );
