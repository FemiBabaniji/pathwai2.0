-- Durable portal app runtime outputs.
-- These rows close the gap between "Temporal returned a plan" and "the app
-- runtime can be replayed, inspected, re-synced, and installed after failure."

CREATE TABLE IF NOT EXISTS public.accelerator_portal_app_artifacts (
  artifact_id TEXT PRIMARY KEY,
  package_id TEXT NOT NULL,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  release_id TEXT NOT NULL,
  app_id TEXT NOT NULL,
  archive_kind TEXT NOT NULL CHECK (archive_kind = 'zip_object_store_bundle'),
  bundle_hash TEXT NOT NULL CHECK (bundle_hash ~ '^[a-f0-9]{64}$'),
  storage_status TEXT NOT NULL CHECK (storage_status IN ('stored')),
  storage_provider TEXT NOT NULL DEFAULT 'external' CHECK (storage_provider IN ('memory', 'filesystem', 'external')),
  object_store_bucket TEXT NOT NULL DEFAULT 'accelerator-portal-app-artifacts',
  object_store_key TEXT NOT NULL,
  object_store_uri TEXT NOT NULL DEFAULT '',
  archive_media_type TEXT NOT NULL DEFAULT 'application/zip' CHECK (archive_media_type = 'application/zip'),
  archive_byte_length BIGINT NOT NULL DEFAULT 0 CHECK (archive_byte_length > 0),
  archive_sha256 TEXT NOT NULL DEFAULT '' CHECK (archive_sha256 ~ '^[a-f0-9]{64}$'),
  archive_promoted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  rollback_pointer TEXT,
  files_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  install_plan_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  backup_restore_manifest_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, portal_id, release_id, package_id),
  UNIQUE (object_store_key)
);

CREATE OR REPLACE FUNCTION public.prevent_accelerator_portal_app_artifact_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'accelerator_portal_app_artifacts is immutable; create a new artifact version instead';
END;
$$;

DROP TRIGGER IF EXISTS prevent_accelerator_portal_app_artifact_update ON public.accelerator_portal_app_artifacts;
CREATE TRIGGER prevent_accelerator_portal_app_artifact_update
  BEFORE UPDATE OR DELETE ON public.accelerator_portal_app_artifacts
  FOR EACH ROW EXECUTE FUNCTION public.prevent_accelerator_portal_app_artifact_mutation();

CREATE INDEX IF NOT EXISTS accelerator_portal_app_artifacts_scope_idx
  ON public.accelerator_portal_app_artifacts (tenant_id, portal_id, release_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_portal_member_access_jobs (
  access_job_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  release_id TEXT NOT NULL,
  app_id TEXT NOT NULL,
  job_kind TEXT NOT NULL CHECK (job_kind IN ('invite', 'membership', 'relationship_tuple')),
  target_user_id TEXT NOT NULL,
  email TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed')),
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS accelerator_portal_member_access_jobs_scope_idx
  ON public.accelerator_portal_member_access_jobs (tenant_id, portal_id, release_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_portal_member_access_jobs_target_idx
  ON public.accelerator_portal_member_access_jobs (tenant_id, target_user_id, status);

CREATE TABLE IF NOT EXISTS public.accelerator_shared_widget_sync_jobs (
  sync_job_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  release_id TEXT NOT NULL,
  app_id TEXT NOT NULL,
  widget_id TEXT NOT NULL,
  instance_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  audience_filter_required BOOLEAN NOT NULL DEFAULT true,
  source_roots_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  routes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS accelerator_shared_widget_sync_jobs_scope_idx
  ON public.accelerator_shared_widget_sync_jobs (tenant_id, portal_id, release_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_shared_widget_sync_jobs_widget_idx
  ON public.accelerator_shared_widget_sync_jobs (tenant_id, widget_id, instance_id, status);

ALTER TABLE public.accelerator_portal_app_artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_portal_member_access_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_shared_widget_sync_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_portal_app_artifacts_select_access ON public.accelerator_portal_app_artifacts;
CREATE POLICY accelerator_portal_app_artifacts_select_access
  ON public.accelerator_portal_app_artifacts FOR SELECT
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS accelerator_portal_app_artifacts_write_access ON public.accelerator_portal_app_artifacts;

DROP POLICY IF EXISTS accelerator_portal_member_access_jobs_select_access ON public.accelerator_portal_member_access_jobs;
CREATE POLICY accelerator_portal_member_access_jobs_select_access
  ON public.accelerator_portal_member_access_jobs FOR SELECT
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS accelerator_portal_member_access_jobs_write_access ON public.accelerator_portal_member_access_jobs;

DROP POLICY IF EXISTS accelerator_shared_widget_sync_jobs_select_access ON public.accelerator_shared_widget_sync_jobs;
CREATE POLICY accelerator_shared_widget_sync_jobs_select_access
  ON public.accelerator_shared_widget_sync_jobs FOR SELECT
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS accelerator_shared_widget_sync_jobs_write_access ON public.accelerator_shared_widget_sync_jobs;
