ALTER TABLE public.accelerator_founder_profiles_current
  ADD COLUMN IF NOT EXISTS gated_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(gated_json) = 'object');

ALTER TABLE public.accelerator_venture_profiles_current
  ADD COLUMN IF NOT EXISTS gated_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(gated_json) = 'object');

ALTER TABLE public.accelerator_program_context_current
  ADD COLUMN IF NOT EXISTS gated_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(gated_json) = 'object');

ALTER TABLE public.accelerator_relationship_context_current
  ADD COLUMN IF NOT EXISTS gated_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(gated_json) = 'object');

ALTER TABLE public.accelerator_context_evidence
  DROP CONSTRAINT IF EXISTS accelerator_context_evidence_source_kind_check;

ALTER TABLE public.accelerator_context_evidence
  ADD CONSTRAINT accelerator_context_evidence_source_kind_check
  CHECK (source_kind IN (
    'portal_profile_update',
    'questionnaire_submission',
    'context_submission',
    'proposal_review',
    'operator_note',
    'document_context',
    'crawl_snapshot',
    'manual_crud',
    'projection_refresh',
    'field_gating_apply',
    'field_gating_revoke'
  ));

CREATE TABLE IF NOT EXISTS public.accelerator_field_access_gates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  field_path TEXT NOT NULL,
  aggregate_owner TEXT NOT NULL
    CHECK (aggregate_owner IN ('founder', 'venture', 'program', 'relationship')),
  reason TEXT NOT NULL,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  actor_id TEXT,
  actor_type TEXT
    CHECK (actor_type IS NULL OR actor_type IN ('user', 'system', 'operator')),
  cleared_at TIMESTAMPTZ,
  cleared_reason TEXT,
  cleared_by_actor_id TEXT,
  cleared_by_actor_type TEXT
    CHECK (cleared_by_actor_type IS NULL OR cleared_by_actor_type IN ('user', 'system', 'operator')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (tenant_id, portal_id, field_path)
);

CREATE INDEX IF NOT EXISTS accelerator_field_access_gates_tenant_active_idx
  ON public.accelerator_field_access_gates (tenant_id, portal_id, cleared_at, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_field_access_gates_field_path_idx
  ON public.accelerator_field_access_gates (tenant_id, field_path, cleared_at, updated_at DESC);

DROP TRIGGER IF EXISTS accelerator_field_access_gates_updated_at ON public.accelerator_field_access_gates;
CREATE TRIGGER accelerator_field_access_gates_updated_at
  BEFORE UPDATE ON public.accelerator_field_access_gates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_field_access_gates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_founder_bank_field_access_gates_select_access ON public.accelerator_field_access_gates;
CREATE POLICY accelerator_founder_bank_field_access_gates_select_access
  ON public.accelerator_field_access_gates
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_field_access_gates_write_access ON public.accelerator_field_access_gates;
CREATE POLICY accelerator_founder_bank_field_access_gates_write_access
  ON public.accelerator_field_access_gates
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );
