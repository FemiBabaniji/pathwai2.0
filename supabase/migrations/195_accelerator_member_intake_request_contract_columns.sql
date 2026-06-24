-- Additive repair for projects where member intake tables existed before the
-- runtime-owned request/submission contract gained active submission tracking.

ALTER TABLE public.accelerator_portal_member_setup_sessions
  ADD COLUMN IF NOT EXISTS release_id TEXT,
  ADD COLUMN IF NOT EXISTS app_id TEXT,
  ADD COLUMN IF NOT EXISTS target_user_id TEXT,
  ADD COLUMN IF NOT EXISTS intake_plan_id TEXT,
  ADD COLUMN IF NOT EXISTS questionnaire_id TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'waiting_for_login',
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

ALTER TABLE public.accelerator_portal_member_intake_requests
  ADD COLUMN IF NOT EXISTS setup_session_id TEXT,
  ADD COLUMN IF NOT EXISTS release_id TEXT,
  ADD COLUMN IF NOT EXISTS app_id TEXT,
  ADD COLUMN IF NOT EXISTS target_user_id TEXT,
  ADD COLUMN IF NOT EXISTS intake_plan_id TEXT,
  ADD COLUMN IF NOT EXISTS questionnaire_id TEXT,
  ADD COLUMN IF NOT EXISTS questionnaire_slug TEXT,
  ADD COLUMN IF NOT EXISTS block_string_hash TEXT,
  ADD COLUMN IF NOT EXISTS request_block_ids_json JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS contract_ids_json JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS source_mapping_ids_json JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS active_submission_id TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'open',
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

ALTER TABLE public.accelerator_portal_member_intake_submissions
  ADD COLUMN IF NOT EXISTS intake_request_id TEXT,
  ADD COLUMN IF NOT EXISTS release_id TEXT,
  ADD COLUMN IF NOT EXISTS app_id TEXT,
  ADD COLUMN IF NOT EXISTS target_user_id TEXT,
  ADD COLUMN IF NOT EXISTS source_event_ids_json JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS widget_projection_keys_json JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS workflow_ids_json JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ DEFAULT now();

CREATE INDEX IF NOT EXISTS accelerator_portal_member_setup_sessions_scope_idx
  ON public.accelerator_portal_member_setup_sessions (tenant_id, portal_id, release_id, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_portal_member_intake_requests_scope_idx
  ON public.accelerator_portal_member_intake_requests (tenant_id, portal_id, release_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_portal_member_intake_submissions_scope_idx
  ON public.accelerator_portal_member_intake_submissions (tenant_id, portal_id, release_id, submitted_at DESC);

NOTIFY pgrst, 'reload schema';
