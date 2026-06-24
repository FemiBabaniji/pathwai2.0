-- Durable member setup and intake records for generated portal apps.
-- These rows make the question-builder contract a runtime-owned product fact:
-- Temporal creates setup/request rows, and member submissions append workflow evidence.

CREATE TABLE IF NOT EXISTS public.accelerator_portal_member_setup_sessions (
  setup_session_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  release_id TEXT NOT NULL,
  app_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  intake_plan_id TEXT,
  questionnaire_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('waiting_for_login', 'waiting_for_answers', 'ready')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, portal_id, release_id, target_user_id)
);

CREATE INDEX IF NOT EXISTS accelerator_portal_member_setup_sessions_scope_idx
  ON public.accelerator_portal_member_setup_sessions (tenant_id, portal_id, release_id, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_portal_member_setup_sessions_target_idx
  ON public.accelerator_portal_member_setup_sessions (tenant_id, target_user_id, status);

CREATE TABLE IF NOT EXISTS public.accelerator_portal_member_intake_requests (
  intake_request_id TEXT PRIMARY KEY,
  setup_session_id TEXT NOT NULL REFERENCES public.accelerator_portal_member_setup_sessions(setup_session_id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  release_id TEXT NOT NULL,
  app_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  intake_plan_id TEXT NOT NULL,
  questionnaire_id TEXT NOT NULL,
  questionnaire_slug TEXT NOT NULL,
  block_string_hash TEXT NOT NULL,
  request_block_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  contract_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_mapping_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  active_submission_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('open', 'submitting', 'submitted', 'expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, portal_id, release_id, target_user_id, intake_plan_id)
);

CREATE INDEX IF NOT EXISTS accelerator_portal_member_intake_requests_scope_idx
  ON public.accelerator_portal_member_intake_requests (tenant_id, portal_id, release_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_portal_member_intake_requests_target_idx
  ON public.accelerator_portal_member_intake_requests (tenant_id, target_user_id, status);

CREATE TABLE IF NOT EXISTS public.accelerator_portal_member_intake_submissions (
  intake_submission_id TEXT PRIMARY KEY,
  intake_request_id TEXT NOT NULL REFERENCES public.accelerator_portal_member_intake_requests(intake_request_id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  release_id TEXT NOT NULL,
  app_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  source_event_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  widget_projection_keys_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  workflow_ids_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accelerator_portal_member_intake_submissions_scope_idx
  ON public.accelerator_portal_member_intake_submissions (tenant_id, portal_id, release_id, submitted_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_portal_member_intake_submissions_request_idx
  ON public.accelerator_portal_member_intake_submissions (intake_request_id, submitted_at DESC);

ALTER TABLE public.accelerator_portal_member_setup_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_portal_member_intake_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_portal_member_intake_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_portal_member_setup_sessions_select_access ON public.accelerator_portal_member_setup_sessions;
CREATE POLICY accelerator_portal_member_setup_sessions_select_access
  ON public.accelerator_portal_member_setup_sessions FOR SELECT
  USING (
    target_user_id = auth.uid()::text
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
  );

DROP POLICY IF EXISTS accelerator_portal_member_setup_sessions_write_access ON public.accelerator_portal_member_setup_sessions;
CREATE POLICY accelerator_portal_member_setup_sessions_write_access
  ON public.accelerator_portal_member_setup_sessions FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS accelerator_portal_member_intake_requests_select_access ON public.accelerator_portal_member_intake_requests;
CREATE POLICY accelerator_portal_member_intake_requests_select_access
  ON public.accelerator_portal_member_intake_requests FOR SELECT
  USING (
    target_user_id = auth.uid()::text
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
  );

DROP POLICY IF EXISTS accelerator_portal_member_intake_requests_write_access ON public.accelerator_portal_member_intake_requests;
CREATE POLICY accelerator_portal_member_intake_requests_write_access
  ON public.accelerator_portal_member_intake_requests FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS accelerator_portal_member_intake_submissions_select_access ON public.accelerator_portal_member_intake_submissions;
CREATE POLICY accelerator_portal_member_intake_submissions_select_access
  ON public.accelerator_portal_member_intake_submissions FOR SELECT
  USING (
    target_user_id = auth.uid()::text
    OR public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
  );

DROP POLICY IF EXISTS accelerator_portal_member_intake_submissions_write_access ON public.accelerator_portal_member_intake_submissions;
CREATE POLICY accelerator_portal_member_intake_submissions_write_access
  ON public.accelerator_portal_member_intake_submissions FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));
