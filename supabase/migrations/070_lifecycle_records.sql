-- ============================================================================
-- 070: Canonical lifecycle records
-- ============================================================================
-- Adds:
-- - lifecycle_records
-- The canonical case file for lifecycle-driven portal and control-room rendering.

CREATE TABLE IF NOT EXISTS public.lifecycle_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  lifecycle_definition_version_id UUID NOT NULL REFERENCES public.lifecycle_definition_versions(id) ON DELETE RESTRICT,
  record_type TEXT NOT NULL
    CHECK (record_type IN ('owner_property', 'corporate_account', 'investor_inquiry', 'immigration_case')),
  subject_id UUID,
  owner_contact_id UUID,
  source_intake_packet_id UUID,
  current_stage_key TEXT NOT NULL,
  qualification_status TEXT NOT NULL DEFAULT 'unknown',
  readiness_status TEXT NOT NULL DEFAULT 'unknown',
  priority_score NUMERIC(8,3),
  blocked_reason TEXT,
  next_action_json JSONB
    CHECK (next_action_json IS NULL OR jsonb_typeof(next_action_json) = 'object'),
  assigned_operator_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  state_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(state_json) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (engagement_id),
  CHECK (length(trim(current_stage_key)) > 0),
  CHECK (qualification_status IN ('unknown', 'in_review', 'qualified', 'not_qualified', 'operator_override')),
  CHECK (readiness_status IN ('unknown', 'not_ready', 'setup_heavy', 'ready_with_inputs', 'launch_ready'))
);

CREATE INDEX IF NOT EXISTS lifecycle_records_tenant_stage_updated_idx
  ON public.lifecycle_records (tenant_id, current_stage_key, updated_at DESC);

CREATE INDEX IF NOT EXISTS lifecycle_records_assigned_operator_idx
  ON public.lifecycle_records (assigned_operator_id, updated_at DESC)
  WHERE assigned_operator_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS lifecycle_records_definition_idx
  ON public.lifecycle_records (lifecycle_definition_version_id);

DROP TRIGGER IF EXISTS lifecycle_records_updated_at ON public.lifecycle_records;
CREATE TRIGGER lifecycle_records_updated_at
  BEFORE UPDATE ON public.lifecycle_records
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.lifecycle_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS lifecycle_records_access_policy ON public.lifecycle_records;
CREATE POLICY lifecycle_records_access_policy ON public.lifecycle_records
  FOR ALL
  USING (
    public.user_can_access_live_deal_room(tenant_id, engagement_id)
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_can_manage_live_deal_room(tenant_id, engagement_id)
    OR public.is_platform_admin()
  );

CREATE OR REPLACE FUNCTION public.validate_lifecycle_record_links()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  engagement_row public.engagements%ROWTYPE;
  definition_version_row public.lifecycle_definition_versions%ROWTYPE;
BEGIN
  SELECT * INTO engagement_row
  FROM public.engagements
  WHERE id = NEW.engagement_id;

  IF engagement_row.id IS NULL THEN
    RAISE EXCEPTION 'Lifecycle record engagement % not found', NEW.engagement_id;
  END IF;

  IF engagement_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Lifecycle record tenant does not match engagement tenant';
  END IF;

  SELECT * INTO definition_version_row
  FROM public.lifecycle_definition_versions
  WHERE id = NEW.lifecycle_definition_version_id;

  IF definition_version_row.id IS NULL THEN
    RAISE EXCEPTION 'Lifecycle definition version % not found', NEW.lifecycle_definition_version_id;
  END IF;

  IF definition_version_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Lifecycle definition version tenant does not match record tenant';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_lifecycle_record_links ON public.lifecycle_records;
CREATE TRIGGER validate_lifecycle_record_links
  BEFORE INSERT OR UPDATE ON public.lifecycle_records
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_lifecycle_record_links();
