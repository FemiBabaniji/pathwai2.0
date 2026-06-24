-- ============================================================================
-- 050: Automation provenance for observations, document runs, and events
-- ============================================================================
-- Adds:
-- - automation_account_id attribution on live deal room writes
-- - engagement event attribution for automation-originated actions
-- - insert_engagement_event support for automation_account_id

ALTER TABLE public.raw_observations
  ADD COLUMN IF NOT EXISTS automation_account_id UUID REFERENCES public.automation_accounts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS raw_observations_automation_account_id_idx
  ON public.raw_observations(automation_account_id);

ALTER TABLE public.document_generation_runs
  ADD COLUMN IF NOT EXISTS automation_account_id UUID REFERENCES public.automation_accounts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS document_generation_runs_automation_account_id_idx
  ON public.document_generation_runs(automation_account_id);

ALTER TABLE public.engagement_events
  ADD COLUMN IF NOT EXISTS automation_account_id UUID REFERENCES public.automation_accounts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS engagement_events_automation_account_id_idx
  ON public.engagement_events(automation_account_id);

CREATE OR REPLACE FUNCTION public.validate_raw_observations_automation_account()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  account_row public.automation_accounts%ROWTYPE;
BEGIN
  IF NEW.automation_account_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT *
  INTO account_row
  FROM public.automation_accounts
  WHERE id = NEW.automation_account_id;

  IF account_row.id IS NULL THEN
    RAISE EXCEPTION 'Automation account % does not exist', NEW.automation_account_id;
  END IF;

  IF account_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Observation automation_account_id tenant must match observation tenant';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_raw_observations_automation_account ON public.raw_observations;
CREATE TRIGGER validate_raw_observations_automation_account
  BEFORE INSERT OR UPDATE ON public.raw_observations
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_raw_observations_automation_account();

CREATE OR REPLACE FUNCTION public.validate_document_runs_automation_account()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  account_row public.automation_accounts%ROWTYPE;
BEGIN
  IF NEW.automation_account_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT *
  INTO account_row
  FROM public.automation_accounts
  WHERE id = NEW.automation_account_id;

  IF account_row.id IS NULL THEN
    RAISE EXCEPTION 'Automation account % does not exist', NEW.automation_account_id;
  END IF;

  IF account_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Document run automation_account_id tenant must match document run tenant';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_document_runs_automation_account ON public.document_generation_runs;
CREATE TRIGGER validate_document_runs_automation_account
  BEFORE INSERT OR UPDATE ON public.document_generation_runs
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_document_runs_automation_account();

CREATE OR REPLACE FUNCTION insert_engagement_event(
  p_engagement_id UUID,
  p_event_type TEXT,
  p_payload JSONB,
  p_actor_id UUID DEFAULT NULL,
  p_actor_type TEXT DEFAULT 'user',
  p_automation_account_id UUID DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  new_id UUID;
  next_seq INTEGER;
  engagement_tenant_id UUID;
  automation_tenant_id UUID;
BEGIN
  IF p_automation_account_id IS NOT NULL THEN
    SELECT e.tenant_id
    INTO engagement_tenant_id
    FROM public.engagements e
    WHERE e.id = p_engagement_id;

    SELECT a.tenant_id
    INTO automation_tenant_id
    FROM public.automation_accounts a
    WHERE a.id = p_automation_account_id;

    IF automation_tenant_id IS NULL THEN
      RAISE EXCEPTION 'Automation account % does not exist', p_automation_account_id;
    END IF;

    IF engagement_tenant_id IS DISTINCT FROM automation_tenant_id THEN
      RAISE EXCEPTION 'Automation account tenant must match engagement tenant';
    END IF;
  END IF;

  next_seq := get_next_event_sequence(p_engagement_id);

  INSERT INTO engagement_events (
    engagement_id,
    event_type,
    payload,
    actor_id,
    actor_type,
    automation_account_id,
    sequence
  )
  VALUES (
    p_engagement_id,
    p_event_type,
    p_payload,
    p_actor_id,
    p_actor_type,
    p_automation_account_id,
    next_seq
  )
  RETURNING id INTO new_id;

  RETURN new_id;
END;
$$ LANGUAGE plpgsql;
