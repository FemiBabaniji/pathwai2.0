-- ============================================================================
-- 059: Ledger foundation — typed slots, stage exit criteria, templates, deliverables
-- ============================================================================
-- Adds the typed-slot ledger layer on top of the existing event + signal + phase
-- infrastructure.
--
-- Tables:
-- - engagement_slot_definitions   (tenant-scoped registry of typed slots)
-- - engagement_slot_values         (engagement-scoped, append-only with supersession)
-- - engagement_stage_exit_criteria (tenant-scoped; declarative phase guardrails)
-- - engagement_document_templates  (tenant-scoped; templates with required slots)
-- - engagement_deliverables        (engagement-scoped; lifecycle for generated docs)
--
-- All tables reuse the existing tenant/engagement RLS helpers
-- (user_can_access_live_deal_room / user_can_manage_live_deal_room from 047).

-- ══════════════════════════════════════════════════════════════════════════════
-- engagement_slot_definitions
-- Registry of every slot a tenant has declared. Slots are stage-independent at
-- the definition layer — applicable_phases declares where they become required.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.engagement_slot_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  slot_key TEXT NOT NULL,
  display_label TEXT NOT NULL,
  display_group TEXT,
  value_schema_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(value_schema_json) = 'object'),
  applicable_phases engagement_phase_enum[] NOT NULL DEFAULT '{}',
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(slot_key)) > 0),
  CHECK (slot_key ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$'),
  CHECK (length(trim(display_label)) > 0),
  UNIQUE (tenant_id, slot_key)
);

CREATE INDEX IF NOT EXISTS engagement_slot_definitions_tenant_key_idx
  ON public.engagement_slot_definitions (tenant_id, slot_key);

CREATE INDEX IF NOT EXISTS engagement_slot_definitions_tenant_group_idx
  ON public.engagement_slot_definitions (tenant_id, display_group);

-- ══════════════════════════════════════════════════════════════════════════════
-- engagement_slot_values
-- Append-only ledger of slot writes. Content fields are immutable after insert.
-- Supersession fields (superseded_by, superseded_at, status transitions) are the
-- only mutable columns — and each supersession must insert a new row, not update
-- the superseded one's content.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.engagement_slot_values (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  slot_key TEXT NOT NULL,
  value_json JSONB NOT NULL
    CHECK (jsonb_typeof(value_json) IS NOT NULL),
  value_summary TEXT,
  confidence NUMERIC(4,3)
    CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  source_type TEXT NOT NULL
    CHECK (source_type IN ('manual', 'extraction', 'computed', 'import', 'api')),
  source_ref TEXT,
  extractor_id TEXT,
  extractor_version TEXT,
  prompt_hash TEXT,
  observation_id UUID REFERENCES public.raw_observations(id) ON DELETE SET NULL,
  event_id UUID REFERENCES public.engagement_events(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'pending_review', 'superseded', 'rejected')),
  review_required BOOLEAN NOT NULL DEFAULT false,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  supersedes_value_id UUID REFERENCES public.engagement_slot_values(id),
  superseded_by_value_id UUID REFERENCES public.engagement_slot_values(id),
  superseded_at TIMESTAMPTZ,
  supersession_reason_code TEXT
    CHECK (supersession_reason_code IS NULL OR supersession_reason_code IN (
      'scope_changed',
      'stakeholder_changed',
      'client_corrected_value',
      'extraction_error_corrected',
      'clerical_fix',
      'stage_regression',
      'other'
    )),
  supersession_reason_text TEXT,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  automation_account_id UUID REFERENCES public.automation_accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(slot_key)) > 0),
  CHECK (slot_key ~ '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$'),
  CHECK (status <> 'superseded' OR superseded_at IS NOT NULL),
  CHECK (status <> 'superseded' OR superseded_by_value_id IS NOT NULL),
  CHECK (reviewed_by IS NULL OR reviewed_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS engagement_slot_values_current_idx
  ON public.engagement_slot_values (engagement_id, slot_key, created_at DESC)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS engagement_slot_values_pending_review_idx
  ON public.engagement_slot_values (tenant_id, engagement_id, created_at DESC)
  WHERE status = 'pending_review';

CREATE INDEX IF NOT EXISTS engagement_slot_values_timeline_idx
  ON public.engagement_slot_values (engagement_id, created_at DESC);

CREATE INDEX IF NOT EXISTS engagement_slot_values_supersedes_idx
  ON public.engagement_slot_values (supersedes_value_id)
  WHERE supersedes_value_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS engagement_slot_values_observation_idx
  ON public.engagement_slot_values (observation_id)
  WHERE observation_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS engagement_slot_values_automation_idx
  ON public.engagement_slot_values (automation_account_id)
  WHERE automation_account_id IS NOT NULL;

-- ══════════════════════════════════════════════════════════════════════════════
-- engagement_stage_exit_criteria
-- Declarative exit criteria per (tenant, from_phase, to_phase). The ledger
-- advance_phase RPC reads these to decide whether a transition is permitted
-- without operator override.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.engagement_stage_exit_criteria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  from_phase engagement_phase_enum NOT NULL,
  to_phase engagement_phase_enum NOT NULL,
  required_slot_keys TEXT[] NOT NULL DEFAULT '{}',
  required_template_keys TEXT[] NOT NULL DEFAULT '{}',
  min_confidence NUMERIC(4,3) NOT NULL DEFAULT 0.600
    CHECK (min_confidence >= 0 AND min_confidence <= 1),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (from_phase <> to_phase),
  UNIQUE (tenant_id, from_phase, to_phase)
);

CREATE INDEX IF NOT EXISTS engagement_stage_exit_criteria_tenant_from_idx
  ON public.engagement_stage_exit_criteria (tenant_id, from_phase);

-- ══════════════════════════════════════════════════════════════════════════════
-- engagement_document_templates
-- Tenant-scoped catalog of document templates. Each template declares the
-- slots it needs to render. Used by the Generate tab and by the readiness RPC.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.engagement_document_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  template_key TEXT NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT,
  mode TEXT NOT NULL
    CHECK (mode IN ('template_fill', 'outline_prose', 'fluid')),
  applicable_phases engagement_phase_enum[] NOT NULL DEFAULT '{}',
  required_slot_keys TEXT[] NOT NULL DEFAULT '{}',
  optional_slot_keys TEXT[] NOT NULL DEFAULT '{}',
  prompt_template TEXT,
  output_format TEXT NOT NULL DEFAULT 'markdown'
    CHECK (output_format IN ('markdown', 'html', 'pdf', 'docx', 'text')),
  signable BOOLEAN NOT NULL DEFAULT false,
  signing_provider TEXT
    CHECK (signing_provider IS NULL OR signing_provider IN ('docusign', 'dropbox_sign', 'pandadoc', 'adobe_sign', 'anvil', 'other')),
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(template_key)) > 0),
  CHECK (length(trim(display_name)) > 0),
  CHECK (NOT signable OR signing_provider IS NOT NULL),
  UNIQUE (tenant_id, template_key)
);

CREATE INDEX IF NOT EXISTS engagement_document_templates_tenant_active_idx
  ON public.engagement_document_templates (tenant_id, is_active);

-- ══════════════════════════════════════════════════════════════════════════════
-- engagement_deliverables
-- Lifecycle record for generated documents. Links to document_generation_runs
-- for the raw generation context and to slot values for provenance-of-inputs.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.engagement_deliverables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  template_key TEXT NOT NULL,
  template_id UUID REFERENCES public.engagement_document_templates(id) ON DELETE SET NULL,
  document_run_id UUID REFERENCES public.document_generation_runs(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN (
      'draft',
      'awaiting_review',
      'approved',
      'sent',
      'partially_signed',
      'fully_signed',
      'rejected',
      'void',
      'superseded'
    )),
  version_label TEXT,
  content_url TEXT,
  content_hash TEXT,
  envelope_id TEXT,
  signers_json JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(signers_json) = 'array'),
  signed_at TIMESTAMPTZ,
  audit_trail_url TEXT,
  slot_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(slot_snapshot_json) = 'object'),
  missing_slot_keys TEXT[] NOT NULL DEFAULT '{}',
  override_reason TEXT,
  supersedes_deliverable_id UUID REFERENCES public.engagement_deliverables(id),
  superseded_by_deliverable_id UUID REFERENCES public.engagement_deliverables(id),
  event_id UUID REFERENCES public.engagement_events(id) ON DELETE SET NULL,
  requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  automation_account_id UUID REFERENCES public.automation_accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(template_key)) > 0),
  CHECK (status <> 'fully_signed' OR signed_at IS NOT NULL),
  CHECK (cardinality(missing_slot_keys) = 0 OR override_reason IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS engagement_deliverables_engagement_status_idx
  ON public.engagement_deliverables (engagement_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS engagement_deliverables_tenant_created_idx
  ON public.engagement_deliverables (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS engagement_deliverables_template_idx
  ON public.engagement_deliverables (tenant_id, template_key);

CREATE INDEX IF NOT EXISTS engagement_deliverables_automation_idx
  ON public.engagement_deliverables (automation_account_id)
  WHERE automation_account_id IS NOT NULL;

-- ══════════════════════════════════════════════════════════════════════════════
-- Immutability trigger for engagement_slot_values
-- Content fields (value_json, confidence, source_*, extractor_*) cannot change
-- after insert. A correction is a supersession — a new row — not an update.
-- The only legal UPDATEs are status transitions and supersession-metadata fills.
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.validate_engagement_slot_value_immutable()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (
    NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
    OR NEW.engagement_id IS DISTINCT FROM OLD.engagement_id
    OR NEW.slot_key IS DISTINCT FROM OLD.slot_key
    OR NEW.value_json IS DISTINCT FROM OLD.value_json
    OR COALESCE(NEW.value_summary, '') IS DISTINCT FROM COALESCE(OLD.value_summary, '')
    OR NEW.confidence IS DISTINCT FROM OLD.confidence
    OR NEW.source_type IS DISTINCT FROM OLD.source_type
    OR COALESCE(NEW.source_ref, '') IS DISTINCT FROM COALESCE(OLD.source_ref, '')
    OR COALESCE(NEW.extractor_id, '') IS DISTINCT FROM COALESCE(OLD.extractor_id, '')
    OR COALESCE(NEW.extractor_version, '') IS DISTINCT FROM COALESCE(OLD.extractor_version, '')
    OR COALESCE(NEW.prompt_hash, '') IS DISTINCT FROM COALESCE(OLD.prompt_hash, '')
    OR NEW.observation_id IS DISTINCT FROM OLD.observation_id
    OR NEW.actor_id IS DISTINCT FROM OLD.actor_id
    OR NEW.automation_account_id IS DISTINCT FROM OLD.automation_account_id
  ) THEN
    RAISE EXCEPTION 'Slot value content fields are immutable after insert. Use supersession for corrections.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_engagement_slot_values_immutable ON public.engagement_slot_values;
CREATE TRIGGER validate_engagement_slot_values_immutable
  BEFORE UPDATE ON public.engagement_slot_values
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_engagement_slot_value_immutable();

-- ══════════════════════════════════════════════════════════════════════════════
-- Automation provenance validation (mirror of 050 pattern)
-- ══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.validate_ledger_automation_account()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  account_tenant_id UUID;
BEGIN
  IF NEW.automation_account_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT tenant_id
  INTO account_tenant_id
  FROM public.automation_accounts
  WHERE id = NEW.automation_account_id;

  IF account_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Automation account % does not exist', NEW.automation_account_id;
  END IF;

  IF account_tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Ledger row automation_account_id tenant must match row tenant';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_slot_values_automation_account ON public.engagement_slot_values;
CREATE TRIGGER validate_slot_values_automation_account
  BEFORE INSERT OR UPDATE ON public.engagement_slot_values
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_ledger_automation_account();

DROP TRIGGER IF EXISTS validate_deliverables_automation_account ON public.engagement_deliverables;
CREATE TRIGGER validate_deliverables_automation_account
  BEFORE INSERT OR UPDATE ON public.engagement_deliverables
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_ledger_automation_account();

-- ══════════════════════════════════════════════════════════════════════════════
-- updated_at triggers (reuse the shared update_updated_at_column function)
-- ══════════════════════════════════════════════════════════════════════════════

DROP TRIGGER IF EXISTS engagement_slot_definitions_updated_at ON public.engagement_slot_definitions;
CREATE TRIGGER engagement_slot_definitions_updated_at
  BEFORE UPDATE ON public.engagement_slot_definitions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS engagement_slot_values_updated_at ON public.engagement_slot_values;
CREATE TRIGGER engagement_slot_values_updated_at
  BEFORE UPDATE ON public.engagement_slot_values
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS engagement_stage_exit_criteria_updated_at ON public.engagement_stage_exit_criteria;
CREATE TRIGGER engagement_stage_exit_criteria_updated_at
  BEFORE UPDATE ON public.engagement_stage_exit_criteria
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS engagement_document_templates_updated_at ON public.engagement_document_templates;
CREATE TRIGGER engagement_document_templates_updated_at
  BEFORE UPDATE ON public.engagement_document_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS engagement_deliverables_updated_at ON public.engagement_deliverables;
CREATE TRIGGER engagement_deliverables_updated_at
  BEFORE UPDATE ON public.engagement_deliverables
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ══════════════════════════════════════════════════════════════════════════════
-- RLS
-- Engagement-scoped tables (slot_values, deliverables) reuse the live deal room
-- helpers from 047. Tenant-scoped tables (definitions, exit_criteria, templates)
-- use tenant access directly.
-- ══════════════════════════════════════════════════════════════════════════════

ALTER TABLE public.engagement_slot_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engagement_slot_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engagement_stage_exit_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engagement_document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engagement_deliverables ENABLE ROW LEVEL SECURITY;

-- Slot definitions (tenant-scoped catalog)
DROP POLICY IF EXISTS engagement_slot_definitions_select ON public.engagement_slot_definitions;
CREATE POLICY engagement_slot_definitions_select ON public.engagement_slot_definitions
  FOR SELECT USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS engagement_slot_definitions_write ON public.engagement_slot_definitions;
CREATE POLICY engagement_slot_definitions_write ON public.engagement_slot_definitions
  FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

-- Slot values (engagement-scoped ledger)
DROP POLICY IF EXISTS engagement_slot_values_select ON public.engagement_slot_values;
CREATE POLICY engagement_slot_values_select ON public.engagement_slot_values
  FOR SELECT USING (public.user_can_access_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS engagement_slot_values_insert ON public.engagement_slot_values;
CREATE POLICY engagement_slot_values_insert ON public.engagement_slot_values
  FOR INSERT WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS engagement_slot_values_update ON public.engagement_slot_values;
CREATE POLICY engagement_slot_values_update ON public.engagement_slot_values
  FOR UPDATE
  USING (public.user_can_manage_live_deal_room(tenant_id, engagement_id))
  WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

-- Stage exit criteria (tenant-scoped configuration)
DROP POLICY IF EXISTS engagement_stage_exit_criteria_select ON public.engagement_stage_exit_criteria;
CREATE POLICY engagement_stage_exit_criteria_select ON public.engagement_stage_exit_criteria
  FOR SELECT USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS engagement_stage_exit_criteria_write ON public.engagement_stage_exit_criteria;
CREATE POLICY engagement_stage_exit_criteria_write ON public.engagement_stage_exit_criteria
  FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

-- Document templates (tenant-scoped catalog)
DROP POLICY IF EXISTS engagement_document_templates_select ON public.engagement_document_templates;
CREATE POLICY engagement_document_templates_select ON public.engagement_document_templates
  FOR SELECT USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS engagement_document_templates_write ON public.engagement_document_templates;
CREATE POLICY engagement_document_templates_write ON public.engagement_document_templates
  FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

-- Deliverables (engagement-scoped)
DROP POLICY IF EXISTS engagement_deliverables_select ON public.engagement_deliverables;
CREATE POLICY engagement_deliverables_select ON public.engagement_deliverables
  FOR SELECT USING (public.user_can_access_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS engagement_deliverables_insert ON public.engagement_deliverables;
CREATE POLICY engagement_deliverables_insert ON public.engagement_deliverables
  FOR INSERT WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));

DROP POLICY IF EXISTS engagement_deliverables_update ON public.engagement_deliverables;
CREATE POLICY engagement_deliverables_update ON public.engagement_deliverables
  FOR UPDATE
  USING (public.user_can_manage_live_deal_room(tenant_id, engagement_id))
  WITH CHECK (public.user_can_manage_live_deal_room(tenant_id, engagement_id));
