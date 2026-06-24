-- ============================================================================
-- 071: Lifecycle events
-- ============================================================================
-- Adds:
-- - lifecycle_events
-- Hospitality lifecycle-specific append-only events with causal links.

CREATE TABLE IF NOT EXISTS public.lifecycle_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  lifecycle_record_id UUID NOT NULL REFERENCES public.lifecycle_records(id) ON DELETE CASCADE,
  engagement_event_id UUID REFERENCES public.engagement_events(id) ON DELETE SET NULL,
  caused_by_lifecycle_event_id UUID REFERENCES public.lifecycle_events(id) ON DELETE SET NULL,
  event_code TEXT NOT NULL,
  event_scope TEXT NOT NULL
    CHECK (event_scope IN ('customer', 'operator', 'system', 'automation')),
  transition_from_stage TEXT,
  transition_to_stage TEXT,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(payload_json) = 'object'),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_type TEXT,
  automation_account_id UUID REFERENCES public.automation_accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(event_code)) > 0)
);

CREATE INDEX IF NOT EXISTS lifecycle_events_record_created_idx
  ON public.lifecycle_events (lifecycle_record_id, created_at DESC);

CREATE INDEX IF NOT EXISTS lifecycle_events_engagement_code_created_idx
  ON public.lifecycle_events (engagement_id, event_code, created_at DESC);

CREATE INDEX IF NOT EXISTS lifecycle_events_engagement_scope_created_idx
  ON public.lifecycle_events (engagement_id, event_scope, created_at DESC);

ALTER TABLE public.lifecycle_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS lifecycle_events_select_access ON public.lifecycle_events;
CREATE POLICY lifecycle_events_select_access ON public.lifecycle_events
  FOR SELECT USING (
    public.user_can_access_live_deal_room(tenant_id, engagement_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS lifecycle_events_insert_access ON public.lifecycle_events;
CREATE POLICY lifecycle_events_insert_access ON public.lifecycle_events
  FOR INSERT WITH CHECK (
    public.user_can_manage_live_deal_room(tenant_id, engagement_id)
    OR public.is_platform_admin()
  );

CREATE OR REPLACE FUNCTION public.validate_lifecycle_event_links()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  record_row public.lifecycle_records%ROWTYPE;
BEGIN
  SELECT * INTO record_row
  FROM public.lifecycle_records
  WHERE id = NEW.lifecycle_record_id;

  IF record_row.id IS NULL THEN
    RAISE EXCEPTION 'Lifecycle record % not found', NEW.lifecycle_record_id;
  END IF;

  IF record_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Lifecycle event tenant does not match lifecycle record tenant';
  END IF;

  IF record_row.engagement_id IS DISTINCT FROM NEW.engagement_id THEN
    RAISE EXCEPTION 'Lifecycle event engagement does not match lifecycle record engagement';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_lifecycle_event_links ON public.lifecycle_events;
CREATE TRIGGER validate_lifecycle_event_links
  BEFORE INSERT OR UPDATE ON public.lifecycle_events
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_lifecycle_event_links();
