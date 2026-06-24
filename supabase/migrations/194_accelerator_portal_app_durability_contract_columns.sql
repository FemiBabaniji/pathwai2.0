-- Additive repair for live projects where the durability tables existed before
-- migration 187 gained the full portal app artifact/access contract.

ALTER TABLE public.accelerator_portal_app_artifacts
  ADD COLUMN IF NOT EXISTS package_id TEXT,
  ADD COLUMN IF NOT EXISTS app_id TEXT,
  ADD COLUMN IF NOT EXISTS archive_kind TEXT,
  ADD COLUMN IF NOT EXISTS bundle_hash TEXT,
  ADD COLUMN IF NOT EXISTS storage_status TEXT DEFAULT 'stored',
  ADD COLUMN IF NOT EXISTS storage_provider TEXT DEFAULT 'external',
  ADD COLUMN IF NOT EXISTS object_store_bucket TEXT DEFAULT 'accelerator-portal-app-artifacts',
  ADD COLUMN IF NOT EXISTS object_store_key TEXT,
  ADD COLUMN IF NOT EXISTS object_store_uri TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS archive_media_type TEXT DEFAULT 'application/zip',
  ADD COLUMN IF NOT EXISTS archive_byte_length BIGINT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS archive_sha256 TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS archive_promoted_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS rollback_pointer TEXT,
  ADD COLUMN IF NOT EXISTS files_json JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS install_plan_json JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS backup_restore_manifest_json JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

ALTER TABLE public.accelerator_portal_member_access_jobs
  ADD COLUMN IF NOT EXISTS release_id TEXT,
  ADD COLUMN IF NOT EXISTS app_id TEXT,
  ADD COLUMN IF NOT EXISTS job_kind TEXT,
  ADD COLUMN IF NOT EXISTS target_user_id TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS payload_json JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

ALTER TABLE public.accelerator_shared_widget_sync_jobs
  ADD COLUMN IF NOT EXISTS release_id TEXT,
  ADD COLUMN IF NOT EXISTS app_id TEXT,
  ADD COLUMN IF NOT EXISTS widget_id TEXT,
  ADD COLUMN IF NOT EXISTS instance_id TEXT,
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
  ADD COLUMN IF NOT EXISTS audience_filter_required BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS source_roots_json JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS routes_json JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS accelerator_portal_app_artifacts_scope_idx
  ON public.accelerator_portal_app_artifacts (tenant_id, portal_id, release_id, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_portal_member_access_jobs_scope_idx
  ON public.accelerator_portal_member_access_jobs (tenant_id, portal_id, release_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_shared_widget_sync_jobs_scope_idx
  ON public.accelerator_shared_widget_sync_jobs (tenant_id, portal_id, release_id, status, created_at DESC);

NOTIFY pgrst, 'reload schema';
