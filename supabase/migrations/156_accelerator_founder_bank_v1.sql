-- ============================================================================
-- 156: Accelerator founder bank v1
-- ============================================================================
-- Introduces the BFN founder-bank OLTP layer for longitudinal founder and
-- venture identity linkage, canonical current state, immutable evidence,
-- proposal review, and bounded crawl ingestion.

CREATE TABLE IF NOT EXISTS public.accelerator_founders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  primary_portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  display_name TEXT,
  normalized_display_name TEXT,
  email TEXT,
  normalized_email TEXT,
  last_activity_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_founders_tenant_idx
  ON public.accelerator_founders (tenant_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_founders_name_idx
  ON public.accelerator_founders (tenant_id, normalized_display_name);

CREATE UNIQUE INDEX IF NOT EXISTS accelerator_founders_tenant_normalized_email_key
  ON public.accelerator_founders (tenant_id, normalized_email)
  WHERE normalized_email IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.accelerator_ventures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  primary_portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  display_name TEXT,
  normalized_display_name TEXT,
  website TEXT,
  normalized_website TEXT,
  last_activity_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_ventures_tenant_idx
  ON public.accelerator_ventures (tenant_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_ventures_name_idx
  ON public.accelerator_ventures (tenant_id, normalized_display_name);

CREATE UNIQUE INDEX IF NOT EXISTS accelerator_ventures_tenant_normalized_website_key
  ON public.accelerator_ventures (tenant_id, normalized_website)
  WHERE normalized_website IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.accelerator_founder_venture_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  founder_id UUID NOT NULL REFERENCES public.accelerator_founders(id) ON DELETE CASCADE,
  venture_id UUID NOT NULL REFERENCES public.accelerator_ventures(id) ON DELETE CASCADE,
  role TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT accelerator_founder_venture_roles_unique UNIQUE (tenant_id, founder_id, venture_id)
);

CREATE INDEX IF NOT EXISTS accelerator_founder_venture_roles_founder_idx
  ON public.accelerator_founder_venture_roles (tenant_id, founder_id, venture_id);

CREATE INDEX IF NOT EXISTS accelerator_founder_venture_roles_venture_idx
  ON public.accelerator_founder_venture_roles (tenant_id, venture_id, founder_id);

CREATE TABLE IF NOT EXISTS public.accelerator_portal_identity_links (
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID PRIMARY KEY REFERENCES public.engagements(id) ON DELETE CASCADE,
  portal_slug TEXT,
  portal_name TEXT,
  founder_id UUID NOT NULL REFERENCES public.accelerator_founders(id) ON DELETE CASCADE,
  venture_id UUID NOT NULL REFERENCES public.accelerator_ventures(id) ON DELETE CASCADE,
  founder_role TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_portal_identity_links_tenant_idx
  ON public.accelerator_portal_identity_links (tenant_id, founder_id, venture_id);

CREATE INDEX IF NOT EXISTS accelerator_portal_identity_links_slug_idx
  ON public.accelerator_portal_identity_links (tenant_id, portal_slug);

CREATE TABLE IF NOT EXISTS public.accelerator_founder_profiles_current (
  founder_id UUID PRIMARY KEY REFERENCES public.accelerator_founders(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  schema_version INTEGER NOT NULL DEFAULT 1,
  current_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(current_json) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_founder_profiles_current_tenant_idx
  ON public.accelerator_founder_profiles_current (tenant_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_founder_profiles_current_portal_idx
  ON public.accelerator_founder_profiles_current (portal_id);

CREATE TABLE IF NOT EXISTS public.accelerator_venture_profiles_current (
  venture_id UUID PRIMARY KEY REFERENCES public.accelerator_ventures(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  schema_version INTEGER NOT NULL DEFAULT 1,
  current_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(current_json) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_venture_profiles_current_tenant_idx
  ON public.accelerator_venture_profiles_current (tenant_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_venture_profiles_current_portal_idx
  ON public.accelerator_venture_profiles_current (portal_id);

CREATE TABLE IF NOT EXISTS public.accelerator_program_context_current (
  portal_id UUID PRIMARY KEY REFERENCES public.engagements(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  founder_id UUID REFERENCES public.accelerator_founders(id) ON DELETE SET NULL,
  venture_id UUID REFERENCES public.accelerator_ventures(id) ON DELETE SET NULL,
  schema_version INTEGER NOT NULL DEFAULT 1,
  current_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(current_json) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_program_context_current_tenant_idx
  ON public.accelerator_program_context_current (tenant_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_relationship_context_current (
  portal_id UUID PRIMARY KEY REFERENCES public.engagements(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  founder_id UUID REFERENCES public.accelerator_founders(id) ON DELETE SET NULL,
  venture_id UUID REFERENCES public.accelerator_ventures(id) ON DELETE SET NULL,
  schema_version INTEGER NOT NULL DEFAULT 1,
  current_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(current_json) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_relationship_context_current_tenant_idx
  ON public.accelerator_relationship_context_current (tenant_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_context_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  founder_id UUID REFERENCES public.accelerator_founders(id) ON DELETE SET NULL,
  venture_id UUID REFERENCES public.accelerator_ventures(id) ON DELETE SET NULL,
  source_kind TEXT NOT NULL
    CHECK (source_kind IN (
      'portal_profile_update',
      'questionnaire_submission',
      'context_submission',
      'proposal_review',
      'operator_note',
      'document_context',
      'crawl_snapshot',
      'manual_crud',
      'projection_refresh'
    )),
  external_source_id TEXT,
  source_label TEXT,
  source_url TEXT,
  file_ref TEXT,
  summary TEXT,
  content_text TEXT,
  actor_id TEXT,
  actor_type TEXT
    CHECK (actor_type IS NULL OR actor_type IN ('user', 'system', 'operator')),
  deterministic BOOLEAN NOT NULL DEFAULT false,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_context_evidence_tenant_idx
  ON public.accelerator_context_evidence (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_context_evidence_portal_idx
  ON public.accelerator_context_evidence (portal_id, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_context_evidence_founder_idx
  ON public.accelerator_context_evidence (founder_id, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_context_evidence_processed_idx
  ON public.accelerator_context_evidence (tenant_id, processed_at, created_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_field_mutations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  founder_id UUID REFERENCES public.accelerator_founders(id) ON DELETE SET NULL,
  venture_id UUID REFERENCES public.accelerator_ventures(id) ON DELETE SET NULL,
  evidence_id UUID REFERENCES public.accelerator_context_evidence(id) ON DELETE SET NULL,
  field_path TEXT NOT NULL,
  value_json JSONB,
  previous_value_json JSONB,
  mutation_source TEXT NOT NULL,
  mutation_status TEXT NOT NULL DEFAULT 'applied'
    CHECK (mutation_status IN ('applied', 'reverted')),
  actor_id TEXT,
  actor_type TEXT
    CHECK (actor_type IS NULL OR actor_type IN ('user', 'system', 'operator')),
  applied_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_field_mutations_portal_idx
  ON public.accelerator_field_mutations (portal_id, applied_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_field_mutations_founder_idx
  ON public.accelerator_field_mutations (founder_id, applied_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_field_mutations_field_idx
  ON public.accelerator_field_mutations (tenant_id, field_path, applied_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_field_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  founder_id UUID REFERENCES public.accelerator_founders(id) ON DELETE SET NULL,
  venture_id UUID REFERENCES public.accelerator_ventures(id) ON DELETE SET NULL,
  evidence_id UUID REFERENCES public.accelerator_context_evidence(id) ON DELETE SET NULL,
  source_submission_id TEXT,
  proposal_status TEXT NOT NULL DEFAULT 'proposed'
    CHECK (proposal_status IN ('draft', 'proposed', 'edited', 'confirmed', 'rejected', 'reverted')),
  summary TEXT,
  proposed_field_paths JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(proposed_field_paths) = 'array'),
  proposed_patch_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(proposed_patch_json) = 'object'),
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  provider TEXT,
  model TEXT,
  actor_user_id TEXT,
  reviewed_by_user_id TEXT,
  reviewed_at TIMESTAMPTZ,
  decision_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_field_proposals_portal_idx
  ON public.accelerator_field_proposals (portal_id, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_field_proposals_status_idx
  ON public.accelerator_field_proposals (tenant_id, proposal_status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_crawl_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  founder_id UUID REFERENCES public.accelerator_founders(id) ON DELETE SET NULL,
  venture_id UUID REFERENCES public.accelerator_ventures(id) ON DELETE SET NULL,
  label TEXT NOT NULL,
  source_url TEXT NOT NULL,
  normalized_host TEXT,
  source_scope TEXT NOT NULL DEFAULT 'attached_url'
    CHECK (source_scope IN ('attached_url', 'founder_domain')),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'error')),
  last_crawled_at TIMESTAMPTZ,
  next_crawl_at TIMESTAMPTZ,
  last_snapshot_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT accelerator_crawl_sources_unique UNIQUE (tenant_id, portal_id, source_url)
);

CREATE INDEX IF NOT EXISTS accelerator_crawl_sources_due_idx
  ON public.accelerator_crawl_sources (tenant_id, status, next_crawl_at ASC NULLS FIRST);

CREATE TABLE IF NOT EXISTS public.accelerator_crawl_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  founder_id UUID REFERENCES public.accelerator_founders(id) ON DELETE SET NULL,
  venture_id UUID REFERENCES public.accelerator_ventures(id) ON DELETE SET NULL,
  crawl_source_id UUID NOT NULL REFERENCES public.accelerator_crawl_sources(id) ON DELETE CASCADE,
  content_hash TEXT,
  status TEXT NOT NULL DEFAULT 'ready'
    CHECK (status IN ('ready', 'unsupported', 'error')),
  title TEXT,
  content_text TEXT,
  content_type TEXT,
  fetched_at TIMESTAMPTZ,
  processed_at TIMESTAMPTZ,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS accelerator_crawl_snapshots_source_idx
  ON public.accelerator_crawl_snapshots (crawl_source_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS accelerator_crawl_snapshots_source_hash_key
  ON public.accelerator_crawl_snapshots (crawl_source_id, content_hash)
  WHERE content_hash IS NOT NULL;

ALTER TABLE public.accelerator_document_contexts
  ADD COLUMN IF NOT EXISTS founder_id UUID REFERENCES public.accelerator_founders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS venture_id UUID REFERENCES public.accelerator_ventures(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS evidence_id UUID REFERENCES public.accelerator_context_evidence(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS crawl_source_id UUID REFERENCES public.accelerator_crawl_sources(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS accelerator_document_contexts_founder_bank_idx
  ON public.accelerator_document_contexts (tenant_id, portal_id, founder_id, venture_id, processed_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_document_contexts_evidence_idx
  ON public.accelerator_document_contexts (evidence_id);

CREATE INDEX IF NOT EXISTS accelerator_document_contexts_crawl_source_idx
  ON public.accelerator_document_contexts (crawl_source_id);

DROP TRIGGER IF EXISTS accelerator_founders_updated_at ON public.accelerator_founders;
CREATE TRIGGER accelerator_founders_updated_at
  BEFORE UPDATE ON public.accelerator_founders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS accelerator_ventures_updated_at ON public.accelerator_ventures;
CREATE TRIGGER accelerator_ventures_updated_at
  BEFORE UPDATE ON public.accelerator_ventures
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS accelerator_founder_venture_roles_updated_at ON public.accelerator_founder_venture_roles;
CREATE TRIGGER accelerator_founder_venture_roles_updated_at
  BEFORE UPDATE ON public.accelerator_founder_venture_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS accelerator_portal_identity_links_updated_at ON public.accelerator_portal_identity_links;
CREATE TRIGGER accelerator_portal_identity_links_updated_at
  BEFORE UPDATE ON public.accelerator_portal_identity_links
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS accelerator_founder_profiles_current_updated_at ON public.accelerator_founder_profiles_current;
CREATE TRIGGER accelerator_founder_profiles_current_updated_at
  BEFORE UPDATE ON public.accelerator_founder_profiles_current
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS accelerator_venture_profiles_current_updated_at ON public.accelerator_venture_profiles_current;
CREATE TRIGGER accelerator_venture_profiles_current_updated_at
  BEFORE UPDATE ON public.accelerator_venture_profiles_current
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS accelerator_program_context_current_updated_at ON public.accelerator_program_context_current;
CREATE TRIGGER accelerator_program_context_current_updated_at
  BEFORE UPDATE ON public.accelerator_program_context_current
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS accelerator_relationship_context_current_updated_at ON public.accelerator_relationship_context_current;
CREATE TRIGGER accelerator_relationship_context_current_updated_at
  BEFORE UPDATE ON public.accelerator_relationship_context_current
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS accelerator_context_evidence_updated_at ON public.accelerator_context_evidence;
CREATE TRIGGER accelerator_context_evidence_updated_at
  BEFORE UPDATE ON public.accelerator_context_evidence
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS accelerator_field_proposals_updated_at ON public.accelerator_field_proposals;
CREATE TRIGGER accelerator_field_proposals_updated_at
  BEFORE UPDATE ON public.accelerator_field_proposals
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS accelerator_crawl_sources_updated_at ON public.accelerator_crawl_sources;
CREATE TRIGGER accelerator_crawl_sources_updated_at
  BEFORE UPDATE ON public.accelerator_crawl_sources
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_founders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_ventures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_founder_venture_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_portal_identity_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_founder_profiles_current ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_venture_profiles_current ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_program_context_current ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_relationship_context_current ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_context_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_field_mutations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_field_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_crawl_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_crawl_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_founder_bank_founders_select_access ON public.accelerator_founders;
CREATE POLICY accelerator_founder_bank_founders_select_access
  ON public.accelerator_founders
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_founders_write_access ON public.accelerator_founders;
CREATE POLICY accelerator_founder_bank_founders_write_access
  ON public.accelerator_founders
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_ventures_select_access ON public.accelerator_ventures;
CREATE POLICY accelerator_founder_bank_ventures_select_access
  ON public.accelerator_ventures
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_ventures_write_access ON public.accelerator_ventures;
CREATE POLICY accelerator_founder_bank_ventures_write_access
  ON public.accelerator_ventures
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_roles_select_access ON public.accelerator_founder_venture_roles;
CREATE POLICY accelerator_founder_bank_roles_select_access
  ON public.accelerator_founder_venture_roles
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_roles_write_access ON public.accelerator_founder_venture_roles;
CREATE POLICY accelerator_founder_bank_roles_write_access
  ON public.accelerator_founder_venture_roles
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_links_select_access ON public.accelerator_portal_identity_links;
CREATE POLICY accelerator_founder_bank_links_select_access
  ON public.accelerator_portal_identity_links
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_links_write_access ON public.accelerator_portal_identity_links;
CREATE POLICY accelerator_founder_bank_links_write_access
  ON public.accelerator_portal_identity_links
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_founder_profiles_select_access ON public.accelerator_founder_profiles_current;
CREATE POLICY accelerator_founder_bank_founder_profiles_select_access
  ON public.accelerator_founder_profiles_current
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_founder_profiles_write_access ON public.accelerator_founder_profiles_current;
CREATE POLICY accelerator_founder_bank_founder_profiles_write_access
  ON public.accelerator_founder_profiles_current
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_venture_profiles_select_access ON public.accelerator_venture_profiles_current;
CREATE POLICY accelerator_founder_bank_venture_profiles_select_access
  ON public.accelerator_venture_profiles_current
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_venture_profiles_write_access ON public.accelerator_venture_profiles_current;
CREATE POLICY accelerator_founder_bank_venture_profiles_write_access
  ON public.accelerator_venture_profiles_current
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_program_context_select_access ON public.accelerator_program_context_current;
CREATE POLICY accelerator_founder_bank_program_context_select_access
  ON public.accelerator_program_context_current
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_program_context_write_access ON public.accelerator_program_context_current;
CREATE POLICY accelerator_founder_bank_program_context_write_access
  ON public.accelerator_program_context_current
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_relationship_context_select_access ON public.accelerator_relationship_context_current;
CREATE POLICY accelerator_founder_bank_relationship_context_select_access
  ON public.accelerator_relationship_context_current
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_relationship_context_write_access ON public.accelerator_relationship_context_current;
CREATE POLICY accelerator_founder_bank_relationship_context_write_access
  ON public.accelerator_relationship_context_current
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_evidence_select_access ON public.accelerator_context_evidence;
CREATE POLICY accelerator_founder_bank_evidence_select_access
  ON public.accelerator_context_evidence
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_evidence_write_access ON public.accelerator_context_evidence;
CREATE POLICY accelerator_founder_bank_evidence_write_access
  ON public.accelerator_context_evidence
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_mutations_select_access ON public.accelerator_field_mutations;
CREATE POLICY accelerator_founder_bank_mutations_select_access
  ON public.accelerator_field_mutations
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_mutations_write_access ON public.accelerator_field_mutations;
CREATE POLICY accelerator_founder_bank_mutations_write_access
  ON public.accelerator_field_mutations
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_proposals_select_access ON public.accelerator_field_proposals;
CREATE POLICY accelerator_founder_bank_proposals_select_access
  ON public.accelerator_field_proposals
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_proposals_write_access ON public.accelerator_field_proposals;
CREATE POLICY accelerator_founder_bank_proposals_write_access
  ON public.accelerator_field_proposals
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_crawl_sources_select_access ON public.accelerator_crawl_sources;
CREATE POLICY accelerator_founder_bank_crawl_sources_select_access
  ON public.accelerator_crawl_sources
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_crawl_sources_write_access ON public.accelerator_crawl_sources;
CREATE POLICY accelerator_founder_bank_crawl_sources_write_access
  ON public.accelerator_crawl_sources
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_crawl_snapshots_select_access ON public.accelerator_crawl_snapshots;
CREATE POLICY accelerator_founder_bank_crawl_snapshots_select_access
  ON public.accelerator_crawl_snapshots
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_bank_crawl_snapshots_write_access ON public.accelerator_crawl_snapshots;
CREATE POLICY accelerator_founder_bank_crawl_snapshots_write_access
  ON public.accelerator_crawl_snapshots
  FOR ALL
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );
