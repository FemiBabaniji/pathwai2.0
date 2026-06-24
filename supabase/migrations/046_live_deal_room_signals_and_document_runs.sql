-- ============================================================================
-- 046: Live deal room signals and document runs
-- ============================================================================
-- Adds:
-- - intelligence_signals
-- - document_generation_runs

CREATE TABLE IF NOT EXISTS public.intelligence_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  observation_id UUID NOT NULL REFERENCES public.raw_observations(id),
  signal_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'superseded', 'dismissed')),
  confidence NUMERIC(4,3) NOT NULL
    CHECK (confidence >= 0 AND confidence <= 1),
  title TEXT,
  body TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(payload_json) = 'object'),
  citations_json JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(citations_json) = 'array'),
  supersedes_signal_id UUID REFERENCES public.intelligence_signals(id),
  dismissed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  dismissed_at TIMESTAMPTZ,
  agent_name TEXT NOT NULL,
  agent_version TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(signal_type)) > 0),
  CHECK (length(trim(agent_name)) > 0),
  CHECK (length(trim(agent_version)) > 0),
  CHECK (dismissed_by IS NULL OR dismissed_at IS NOT NULL),
  CHECK (status <> 'dismissed' OR dismissed_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS intelligence_signals_tenant_engagement_type_created_idx
  ON public.intelligence_signals(tenant_id, engagement_id, signal_type, created_at DESC);

CREATE INDEX IF NOT EXISTS intelligence_signals_engagement_status_created_idx
  ON public.intelligence_signals(engagement_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS intelligence_signals_observation_idx
  ON public.intelligence_signals(observation_id);

CREATE INDEX IF NOT EXISTS intelligence_signals_stage_active_idx
  ON public.intelligence_signals(engagement_id, created_at DESC)
  WHERE signal_type = 'stage_suggestion' AND status = 'active';

CREATE TABLE IF NOT EXISTS public.document_generation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  recipe_key TEXT,
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'running', 'completed', 'failed', 'approved', 'rejected')),
  provider_kind TEXT NOT NULL,
  output_kind TEXT NOT NULL,
  input_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(input_snapshot_json) = 'object'),
  instructions TEXT,
  output_json JSONB
    CHECK (output_json IS NULL OR jsonb_typeof(output_json) = 'object'),
  error TEXT,
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(provider_kind)) > 0),
  CHECK (length(trim(output_kind)) > 0),
  CHECK (approved_by IS NULL OR approved_at IS NOT NULL),
  CHECK (status <> 'approved' OR approved_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS document_generation_runs_tenant_engagement_created_idx
  ON public.document_generation_runs(tenant_id, engagement_id, created_at DESC);

CREATE INDEX IF NOT EXISTS document_generation_runs_status_created_idx
  ON public.document_generation_runs(status, created_at ASC);

CREATE INDEX IF NOT EXISTS document_generation_runs_engagement_status_idx
  ON public.document_generation_runs(engagement_id, status, created_at DESC);

CREATE OR REPLACE FUNCTION public.validate_live_deal_room_signal_links()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  observation_row public.raw_observations%ROWTYPE;
BEGIN
  SELECT *
  INTO observation_row
  FROM public.raw_observations
  WHERE id = NEW.observation_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Observation % does not exist', NEW.observation_id;
  END IF;

  IF observation_row.tenant_id IS DISTINCT FROM NEW.tenant_id
     OR observation_row.engagement_id IS DISTINCT FROM NEW.engagement_id THEN
    RAISE EXCEPTION 'Signal observation % does not match tenant/engagement', NEW.observation_id;
  END IF;

  IF TG_OP = 'UPDATE' AND (
    NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
    OR NEW.engagement_id IS DISTINCT FROM OLD.engagement_id
    OR NEW.observation_id IS DISTINCT FROM OLD.observation_id
    OR NEW.signal_type IS DISTINCT FROM OLD.signal_type
    OR NEW.confidence IS DISTINCT FROM OLD.confidence
    OR COALESCE(NEW.title, '') IS DISTINCT FROM COALESCE(OLD.title, '')
    OR NEW.body IS DISTINCT FROM OLD.body
    OR NEW.payload_json IS DISTINCT FROM OLD.payload_json
    OR NEW.citations_json IS DISTINCT FROM OLD.citations_json
    OR NEW.agent_name IS DISTINCT FROM OLD.agent_name
    OR NEW.agent_version IS DISTINCT FROM OLD.agent_version
  ) THEN
    RAISE EXCEPTION 'Signal content fields are immutable after insert';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_intelligence_signals_links ON public.intelligence_signals;
CREATE TRIGGER validate_intelligence_signals_links
  BEFORE INSERT OR UPDATE ON public.intelligence_signals
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_live_deal_room_signal_links();
