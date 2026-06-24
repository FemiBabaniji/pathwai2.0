-- ============================================================================
-- 068: Lifecycle definitions and versioned lifecycle contracts
-- ============================================================================
-- Adds:
-- - lifecycle_definitions
-- - lifecycle_definition_versions
-- - tenant-scoped seeding for hospitality / immigration lifecycle contracts

CREATE TABLE IF NOT EXISTS public.lifecycle_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  record_type TEXT NOT NULL
    CHECK (record_type IN ('owner_property', 'corporate_account', 'investor_inquiry', 'immigration_case')),
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, slug),
  CHECK (length(trim(slug)) > 0),
  CHECK (length(trim(name)) > 0)
);

CREATE TABLE IF NOT EXISTS public.lifecycle_definition_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lifecycle_definition_id UUID NOT NULL REFERENCES public.lifecycle_definitions(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  version INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived')),
  definition_json JSONB NOT NULL
    CHECK (jsonb_typeof(definition_json) = 'object'),
  schema_version INT NOT NULL DEFAULT 1,
  notes TEXT,
  published_at TIMESTAMPTZ,
  published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (lifecycle_definition_id, version),
  CHECK (version > 0),
  CHECK (status <> 'published' OR published_at IS NOT NULL)
);

ALTER TABLE public.lifecycle_definitions
  ADD COLUMN IF NOT EXISTS active_version_id UUID REFERENCES public.lifecycle_definition_versions(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS lifecycle_definitions_tenant_slug_idx
  ON public.lifecycle_definitions (tenant_id, slug);

CREATE INDEX IF NOT EXISTS lifecycle_definition_versions_definition_status_idx
  ON public.lifecycle_definition_versions (lifecycle_definition_id, status, version DESC);

CREATE INDEX IF NOT EXISTS lifecycle_definition_versions_tenant_status_idx
  ON public.lifecycle_definition_versions (tenant_id, status, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS lifecycle_definition_versions_one_published_per_definition_idx
  ON public.lifecycle_definition_versions (lifecycle_definition_id)
  WHERE status = 'published';

DROP TRIGGER IF EXISTS lifecycle_definitions_updated_at ON public.lifecycle_definitions;
CREATE TRIGGER lifecycle_definitions_updated_at
  BEFORE UPDATE ON public.lifecycle_definitions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS lifecycle_definition_versions_updated_at ON public.lifecycle_definition_versions;
CREATE TRIGGER lifecycle_definition_versions_updated_at
  BEFORE UPDATE ON public.lifecycle_definition_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.lifecycle_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lifecycle_definition_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS lifecycle_definitions_tenant_member_access ON public.lifecycle_definitions;
CREATE POLICY lifecycle_definitions_tenant_member_access ON public.lifecycle_definitions
  FOR ALL
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS lifecycle_definition_versions_tenant_member_access ON public.lifecycle_definition_versions;
CREATE POLICY lifecycle_definition_versions_tenant_member_access ON public.lifecycle_definition_versions
  FOR ALL
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR public.is_platform_admin()
  );

CREATE OR REPLACE FUNCTION public.ensure_lifecycle_definition_version(
  p_tenant_id UUID,
  p_slug TEXT,
  p_name TEXT,
  p_record_type TEXT,
  p_description TEXT,
  p_definition_json JSONB,
  p_created_by UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_definition_id UUID;
  v_version_id UUID;
BEGIN
  INSERT INTO public.lifecycle_definitions (
    tenant_id,
    slug,
    name,
    record_type,
    description,
    is_system,
    created_by
  ) VALUES (
    p_tenant_id,
    p_slug,
    p_name,
    p_record_type,
    p_description,
    true,
    p_created_by
  )
  ON CONFLICT (tenant_id, slug) DO UPDATE
    SET name = EXCLUDED.name,
        record_type = EXCLUDED.record_type,
        description = EXCLUDED.description,
        updated_at = now()
  RETURNING id INTO v_definition_id;

  INSERT INTO public.lifecycle_definition_versions (
    lifecycle_definition_id,
    tenant_id,
    version,
    status,
    definition_json,
    schema_version,
    published_at,
    published_by,
    created_by
  ) VALUES (
    v_definition_id,
    p_tenant_id,
    1,
    'published',
    p_definition_json,
    1,
    now(),
    p_created_by,
    p_created_by
  )
  ON CONFLICT (lifecycle_definition_id, version) DO UPDATE
    SET status = 'published',
        definition_json = EXCLUDED.definition_json,
        published_at = COALESCE(public.lifecycle_definition_versions.published_at, EXCLUDED.published_at),
        published_by = COALESCE(public.lifecycle_definition_versions.published_by, EXCLUDED.published_by),
        updated_at = now()
  RETURNING id INTO v_version_id;

  UPDATE public.lifecycle_definitions
  SET active_version_id = v_version_id
  WHERE id = v_definition_id;

  RETURN v_definition_id;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_lifecycle_definition_version(UUID, TEXT, TEXT, TEXT, TEXT, JSONB, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_lifecycle_definition_version(UUID, TEXT, TEXT, TEXT, TEXT, JSONB, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.seed_lifecycle_definitions_for_tenant(p_tenant_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tenant_vertical TEXT;
  tenant_owner UUID;
BEGIN
  SELECT owner_user_id, COALESCE(metadata->>'vertical', 'generic')
    INTO tenant_owner, tenant_vertical
  FROM public.tenants
  WHERE id = p_tenant_id;

  IF tenant_vertical = 'hospitality' THEN
    PERFORM public.ensure_lifecycle_definition_version(
      p_tenant_id,
      'owner',
      'Owner Hospitality Lifecycle',
      'owner_property',
      'Owner-property lifecycle from review through proposal, agreement, and onboarding.',
      $owner_lifecycle$
      {
        "schemaVersion": 1,
        "stages": [
          { "key": "review", "label": "Review", "kind": "intake", "ownerSummary": "We're reviewing your property details." },
          { "key": "proposal", "label": "Proposal", "kind": "decision", "ownerSummary": "We've reviewed your property and prepared a recommended approach." },
          { "key": "agreement", "label": "Agreement", "kind": "closing", "ownerSummary": "We've aligned on the plan. Review and sign to begin onboarding." },
          { "key": "onboarding", "label": "Onboarding", "kind": "delivery", "ownerSummary": "We're preparing launch and onboarding." }
        ],
        "transitions": [
          { "from": "review", "to": "proposal", "when": [{ "fact": "qualification.overall", "op": "eq", "value": "qualified" }] },
          { "from": "proposal", "to": "agreement", "when": [{ "fact": "proposal.acceptance.status", "op": "eq", "value": "accepted" }] },
          { "from": "agreement", "to": "onboarding", "when": [{ "fact": "agreement.signature.status", "op": "eq", "value": "signed" }] }
        ],
        "nextActionRules": [],
        "blockerRules": [],
        "visibilityRules": [],
        "reminders": []
      }
      $owner_lifecycle$::jsonb,
      tenant_owner
    );

    PERFORM public.ensure_lifecycle_definition_version(
      p_tenant_id,
      'corporate',
      'Corporate Hospitality Lifecycle',
      'corporate_account',
      'Corporate hospitality lifecycle from review through proposal, agreement, and onboarding.',
      $corporate_lifecycle$
      {
        "schemaVersion": 1,
        "stages": [
          { "key": "review", "label": "Review", "kind": "intake", "ownerSummary": "We're reviewing the stay requirements and request details." },
          { "key": "proposal", "label": "Proposal", "kind": "decision", "ownerSummary": "We've prepared a recommended stay approach." },
          { "key": "agreement", "label": "Agreement", "kind": "closing", "ownerSummary": "We're aligned on the commercial plan and agreement path." },
          { "key": "onboarding", "label": "Onboarding", "kind": "delivery", "ownerSummary": "We're preparing launch and account onboarding." }
        ],
        "transitions": [
          { "from": "review", "to": "proposal", "when": [{ "fact": "qualification.overall", "op": "eq", "value": "qualified" }] },
          { "from": "proposal", "to": "agreement", "when": [{ "fact": "proposal.acceptance.status", "op": "eq", "value": "accepted" }] },
          { "from": "agreement", "to": "onboarding", "when": [{ "fact": "agreement.signature.status", "op": "eq", "value": "signed" }] }
        ],
        "nextActionRules": [],
        "blockerRules": [],
        "visibilityRules": [],
        "reminders": []
      }
      $corporate_lifecycle$::jsonb,
      tenant_owner
    );

    PERFORM public.ensure_lifecycle_definition_version(
      p_tenant_id,
      'investor',
      'Investor Hospitality Lifecycle',
      'investor_inquiry',
      'Investor lifecycle from deal review through proposal, agreement, and onboarding.',
      $investor_lifecycle$
      {
        "schemaVersion": 1,
        "stages": [
          { "key": "review", "label": "Review", "kind": "intake", "ownerSummary": "We're reviewing the deal details and operator fit." },
          { "key": "proposal", "label": "Proposal", "kind": "decision", "ownerSummary": "We've prepared a recommended operating approach." },
          { "key": "agreement", "label": "Agreement", "kind": "closing", "ownerSummary": "We're aligning on terms and the operator path." },
          { "key": "onboarding", "label": "Onboarding", "kind": "delivery", "ownerSummary": "We're preparing launch and operating handoff." }
        ],
        "transitions": [
          { "from": "review", "to": "proposal", "when": [{ "fact": "qualification.overall", "op": "eq", "value": "qualified" }] },
          { "from": "proposal", "to": "agreement", "when": [{ "fact": "proposal.acceptance.status", "op": "eq", "value": "accepted" }] },
          { "from": "agreement", "to": "onboarding", "when": [{ "fact": "agreement.signature.status", "op": "eq", "value": "signed" }] }
        ],
        "nextActionRules": [],
        "blockerRules": [],
        "visibilityRules": [],
        "reminders": []
      }
      $investor_lifecycle$::jsonb,
      tenant_owner
    );
  ELSIF tenant_vertical = 'immigration' THEN
    PERFORM public.ensure_lifecycle_definition_version(
      p_tenant_id,
      'immigration',
      'Immigration Matter Lifecycle',
      'immigration_case',
      'Client immigration matter lifecycle from assessment through documents, submission, and aftercare.',
      $immigration_lifecycle$
      {
        "schemaVersion": 1,
        "stages": [
          { "key": "assessment", "label": "Assessment", "kind": "intake", "ownerSummary": "We're reviewing your case and pathway fit." },
          { "key": "documents", "label": "Documents", "kind": "decision", "ownerSummary": "We're collecting and organizing the required documents." },
          { "key": "submission", "label": "Submission", "kind": "closing", "ownerSummary": "We're preparing or confirming the submission package." },
          { "key": "aftercare", "label": "Aftercare", "kind": "delivery", "ownerSummary": "We're guiding the next steps after submission or decision." }
        ],
        "transitions": [
          { "from": "assessment", "to": "documents", "when": [{ "fact": "qualification.overall", "op": "eq", "value": "qualified" }] },
          { "from": "documents", "to": "submission", "when": [{ "fact": "documents.required.status", "op": "eq", "value": "complete" }] },
          { "from": "submission", "to": "aftercare", "when": [{ "fact": "matter.submission.status", "op": "in", "value": ["submitted", "decided"] }] }
        ],
        "nextActionRules": [],
        "blockerRules": [],
        "visibilityRules": [],
        "reminders": []
      }
      $immigration_lifecycle$::jsonb,
      tenant_owner
    );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.seed_lifecycle_definitions_after_tenant_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.seed_lifecycle_definitions_for_tenant(NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tenants_seed_lifecycle_definitions_after_insert ON public.tenants;
CREATE TRIGGER tenants_seed_lifecycle_definitions_after_insert
  AFTER INSERT ON public.tenants
  FOR EACH ROW
  EXECUTE FUNCTION public.seed_lifecycle_definitions_after_tenant_insert();

DO $$
DECLARE
  tenant_row RECORD;
BEGIN
  FOR tenant_row IN SELECT id FROM public.tenants LOOP
    PERFORM public.seed_lifecycle_definitions_for_tenant(tenant_row.id);
  END LOOP;
END $$;
