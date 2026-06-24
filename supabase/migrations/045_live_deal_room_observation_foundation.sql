-- ============================================================================
-- 045: Live deal room observation foundation
-- ============================================================================
-- Adds:
-- - consent_grants
-- - engagement_observation_sources
-- - raw_observations

CREATE TABLE IF NOT EXISTS public.consent_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  source_kind TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'revoked', 'expired')),
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  scope_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(scope_json) = 'object'),
  retention_policy_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(retention_policy_json) = 'object'),
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(source_kind)) > 0),
  CHECK (status <> 'revoked' OR revoked_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS consent_grants_tenant_engagement_status_idx
  ON public.consent_grants(tenant_id, engagement_id, status);

CREATE INDEX IF NOT EXISTS consent_grants_source_kind_status_idx
  ON public.consent_grants(source_kind, status);

CREATE UNIQUE INDEX IF NOT EXISTS consent_grants_one_active_per_source_idx
  ON public.consent_grants(engagement_id, source_kind)
  WHERE status = 'active';

CREATE TABLE IF NOT EXISTS public.engagement_observation_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  source_kind TEXT NOT NULL,
  provider TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'error')),
  connection_ref TEXT,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(config_json) = 'object'),
  last_seen_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (engagement_id, source_kind),
  CHECK (length(trim(source_kind)) > 0),
  CHECK (length(trim(provider)) > 0)
);

CREATE INDEX IF NOT EXISTS engagement_observation_sources_tenant_engagement_source_idx
  ON public.engagement_observation_sources(tenant_id, engagement_id, source_kind);

CREATE TABLE IF NOT EXISTS public.raw_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  source_id UUID NOT NULL REFERENCES public.engagement_observation_sources(id),
  consent_grant_id UUID NOT NULL REFERENCES public.consent_grants(id),
  observation_type TEXT NOT NULL
    CHECK (observation_type IN ('meeting_transcript', 'meeting_summary')),
  provider TEXT NOT NULL,
  external_id TEXT,
  occurred_at TIMESTAMPTZ NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  raw_content_json JSONB NOT NULL
    CHECK (jsonb_typeof(raw_content_json) = 'object'),
  redacted_content_json JSONB
    CHECK (redacted_content_json IS NULL OR jsonb_typeof(redacted_content_json) = 'object'),
  raw_content_hash TEXT NOT NULL,
  pii_status TEXT NOT NULL DEFAULT 'unclassified'
    CHECK (pii_status IN ('unclassified', 'contains_pii', 'redacted')),
  status TEXT NOT NULL DEFAULT 'received'
    CHECK (status IN ('received', 'processing', 'processed', 'failed')),
  processing_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(provider)) > 0),
  CHECK (length(trim(raw_content_hash)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS raw_observations_source_hash_key
  ON public.raw_observations(source_id, raw_content_hash);

CREATE UNIQUE INDEX IF NOT EXISTS raw_observations_source_external_id_key
  ON public.raw_observations(source_id, external_id)
  WHERE external_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS raw_observations_tenant_engagement_occurred_idx
  ON public.raw_observations(tenant_id, engagement_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS raw_observations_status_received_idx
  ON public.raw_observations(status, received_at ASC);

CREATE INDEX IF NOT EXISTS raw_observations_engagement_created_idx
  ON public.raw_observations(engagement_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.validate_live_deal_room_observation_links()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  source_row public.engagement_observation_sources%ROWTYPE;
  consent_row public.consent_grants%ROWTYPE;
BEGIN
  SELECT *
  INTO source_row
  FROM public.engagement_observation_sources
  WHERE id = NEW.source_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Observation source % does not exist', NEW.source_id;
  END IF;

  SELECT *
  INTO consent_row
  FROM public.consent_grants
  WHERE id = NEW.consent_grant_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Consent grant % does not exist', NEW.consent_grant_id;
  END IF;

  IF source_row.tenant_id IS DISTINCT FROM NEW.tenant_id
     OR source_row.engagement_id IS DISTINCT FROM NEW.engagement_id THEN
    RAISE EXCEPTION 'Observation source % does not match tenant/engagement', NEW.source_id;
  END IF;

  IF consent_row.tenant_id IS DISTINCT FROM NEW.tenant_id
     OR consent_row.engagement_id IS DISTINCT FROM NEW.engagement_id THEN
    RAISE EXCEPTION 'Consent grant % does not match tenant/engagement', NEW.consent_grant_id;
  END IF;

  IF consent_row.source_kind IS DISTINCT FROM source_row.source_kind THEN
    RAISE EXCEPTION 'Consent grant % does not match source kind for source %', NEW.consent_grant_id, NEW.source_id;
  END IF;

  IF TG_OP = 'INSERT' AND consent_row.status <> 'active' THEN
    RAISE EXCEPTION 'Consent grant % must be active for new observations', NEW.consent_grant_id;
  END IF;

  IF TG_OP = 'UPDATE' AND (
    NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
    OR NEW.engagement_id IS DISTINCT FROM OLD.engagement_id
    OR NEW.source_id IS DISTINCT FROM OLD.source_id
    OR NEW.consent_grant_id IS DISTINCT FROM OLD.consent_grant_id
    OR NEW.observation_type IS DISTINCT FROM OLD.observation_type
    OR NEW.provider IS DISTINCT FROM OLD.provider
    OR COALESCE(NEW.external_id, '') IS DISTINCT FROM COALESCE(OLD.external_id, '')
    OR NEW.occurred_at IS DISTINCT FROM OLD.occurred_at
    OR NEW.raw_content_json IS DISTINCT FROM OLD.raw_content_json
    OR NEW.raw_content_hash IS DISTINCT FROM OLD.raw_content_hash
  ) THEN
    RAISE EXCEPTION 'Observation identity fields are immutable after insert';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_raw_observations_links ON public.raw_observations;
CREATE TRIGGER validate_raw_observations_links
  BEFORE INSERT OR UPDATE ON public.raw_observations
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_live_deal_room_observation_links();
