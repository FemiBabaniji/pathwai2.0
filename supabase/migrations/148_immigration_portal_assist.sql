CREATE TABLE IF NOT EXISTS public.immigration_portal_assist_label_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_key TEXT NOT NULL,
  normalized_label TEXT NOT NULL,
  page_signature TEXT NOT NULL DEFAULT '',
  canonical_path TEXT NOT NULL,
  confidence NUMERIC(5,2) NOT NULL DEFAULT 0.50 CHECK (confidence >= 0 AND confidence <= 1),
  source_kind TEXT NOT NULL DEFAULT 'seed'
    CHECK (source_kind IN ('seed', 'manual', 'accepted_suggestion', 'reviewed')),
  acceptance_count INTEGER NOT NULL DEFAULT 0,
  dismissal_count INTEGER NOT NULL DEFAULT 0,
  last_seen_at TIMESTAMPTZ,
  mapping_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, portal_key, normalized_label, page_signature, canonical_path),
  CHECK (jsonb_typeof(mapping_json) = 'object'),
  CHECK (jsonb_typeof(metadata_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_portal_assist_label_mappings_lookup_idx
  ON public.immigration_portal_assist_label_mappings (
    tenant_id,
    portal_key,
    normalized_label,
    page_signature,
    confidence DESC,
    acceptance_count DESC
  );

CREATE TABLE IF NOT EXISTS public.immigration_portal_assist_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  consultant_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  portal_key TEXT NOT NULL,
  page_url TEXT,
  page_signature TEXT NOT NULL DEFAULT '',
  request_fields_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  resolved_fields_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'resolved'
    CHECK (status IN ('resolved', 'accepted', 'completed', 'abandoned')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (jsonb_typeof(request_fields_json) = 'array'),
  CHECK (jsonb_typeof(resolved_fields_json) = 'array')
);

CREATE INDEX IF NOT EXISTS immigration_portal_assist_sessions_portal_idx
  ON public.immigration_portal_assist_sessions (portal_id, started_at DESC);

CREATE TABLE IF NOT EXISTS public.immigration_portal_assist_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES public.immigration_matters(id) ON DELETE CASCADE,
  session_id UUID REFERENCES public.immigration_portal_assist_sessions(id) ON DELETE SET NULL,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_type TEXT NOT NULL DEFAULT 'consultant',
  event_kind TEXT NOT NULL
    CHECK (event_kind IN ('suggestion_accepted', 'suggestion_edited', 'suggestion_dismissed')),
  field_key TEXT NOT NULL,
  field_label TEXT NOT NULL,
  canonical_path TEXT,
  confidence NUMERIC(5,2) CHECK (confidence >= 0 AND confidence <= 1),
  accepted_value TEXT,
  source_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  audit_chain_position BIGINT,
  audit_prev_hash TEXT,
  audit_hash TEXT,
  CHECK (jsonb_typeof(source_json) = 'object'),
  CHECK (jsonb_typeof(payload_json) = 'object')
);

CREATE INDEX IF NOT EXISTS immigration_portal_assist_audit_events_matter_idx
  ON public.immigration_portal_assist_audit_events (matter_id, created_at DESC);

ALTER TABLE public.immigration_portal_assist_label_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_portal_assist_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.immigration_portal_assist_audit_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY immigration_portal_assist_label_mappings_tenant_select
  ON public.immigration_portal_assist_label_mappings
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_portal_assist_label_mappings.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_portal_assist_sessions_tenant_select
  ON public.immigration_portal_assist_sessions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_portal_assist_sessions.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY immigration_portal_assist_audit_events_tenant_select
  ON public.immigration_portal_assist_audit_events
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.tenant_members tm
      WHERE tm.tenant_id = immigration_portal_assist_audit_events.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

DROP TRIGGER IF EXISTS immigration_portal_assist_label_mappings_updated_at ON public.immigration_portal_assist_label_mappings;
CREATE TRIGGER immigration_portal_assist_label_mappings_updated_at
  BEFORE UPDATE ON public.immigration_portal_assist_label_mappings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.audit_chain_scopes (
  chain_scope,
  table_name,
  created_at_column
)
VALUES
  ('public.immigration_portal_assist_audit_events', 'immigration_portal_assist_audit_events', 'created_at')
ON CONFLICT (chain_scope) DO UPDATE
SET
  table_schema = EXCLUDED.table_schema,
  table_name = EXCLUDED.table_name,
  id_column = EXCLUDED.id_column,
  created_at_column = EXCLUDED.created_at_column,
  active = true;

SELECT public.backfill_audit_chain_scope('public.immigration_portal_assist_audit_events');

ALTER TABLE public.immigration_portal_assist_audit_events
  ALTER COLUMN audit_chain_position SET NOT NULL,
  ALTER COLUMN audit_prev_hash SET NOT NULL,
  ALTER COLUMN audit_hash SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS immigration_portal_assist_audit_events_chain_idx
  ON public.immigration_portal_assist_audit_events (audit_chain_position);

DROP TRIGGER IF EXISTS apply_immigration_portal_assist_audit_events_audit_chain ON public.immigration_portal_assist_audit_events;
CREATE TRIGGER apply_immigration_portal_assist_audit_events_audit_chain
  BEFORE INSERT ON public.immigration_portal_assist_audit_events
  FOR EACH ROW
  EXECUTE FUNCTION public.apply_audit_chain_columns();

DROP TRIGGER IF EXISTS aa_immigration_portal_assist_audit_events_append_only ON public.immigration_portal_assist_audit_events;
CREATE TRIGGER aa_immigration_portal_assist_audit_events_append_only
  BEFORE UPDATE OR DELETE ON public.immigration_portal_assist_audit_events
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_audit_append_only();

REVOKE UPDATE, DELETE, TRUNCATE ON TABLE
  public.immigration_portal_assist_audit_events
FROM PUBLIC, anon, authenticated, service_role;
