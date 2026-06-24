CREATE TABLE IF NOT EXISTS public.portal_document_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  runtime_family TEXT NOT NULL CHECK (runtime_family IN ('accelerator', 'immigration')),
  route_family TEXT NOT NULL CHECK (route_family IN ('accelerator', 'immigration')),
  event_kind TEXT NOT NULL CHECK (
    event_kind IN (
      'access_granted',
      'access_denied',
      'upload_saved',
      'process_completed',
      'process_failed',
      'deleted'
    )
  ),
  purpose TEXT NOT NULL,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  storage_path TEXT,
  allowed BOOLEAN NOT NULL DEFAULT false,
  status_code INTEGER NOT NULL CHECK (status_code >= 100 AND status_code <= 599),
  reason TEXT,
  document_classification TEXT,
  sensitivity TEXT,
  scan_status TEXT,
  retention_policy TEXT,
  retention_expires_at TIMESTAMPTZ,
  access_policy TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS portal_document_audit_events_tenant_created_idx
  ON public.portal_document_audit_events (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS portal_document_audit_events_portal_created_idx
  ON public.portal_document_audit_events (portal_id, created_at DESC);

CREATE INDEX IF NOT EXISTS portal_document_audit_events_resource_created_idx
  ON public.portal_document_audit_events (resource_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.validate_portal_document_audit_event()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_engagement_tenant_id UUID;
BEGIN
  SELECT tenant_id
  INTO v_engagement_tenant_id
  FROM public.engagements
  WHERE id = NEW.portal_id;

  IF v_engagement_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Portal % not found', NEW.portal_id;
  END IF;

  IF v_engagement_tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Portal document audit tenant_id must match engagement tenant_id';
  END IF;

  IF btrim(COALESCE(NEW.purpose, '')) = '' THEN
    RAISE EXCEPTION 'Portal document audit purpose is required';
  END IF;

  IF btrim(COALESCE(NEW.actor_type, '')) = '' THEN
    RAISE EXCEPTION 'Portal document audit actor_type is required';
  END IF;

  IF btrim(COALESCE(NEW.resource_id, '')) = '' THEN
    RAISE EXCEPTION 'Portal document audit resource_id is required';
  END IF;

  IF jsonb_typeof(COALESCE(NEW.metadata_json, '{}'::jsonb)) <> 'object' THEN
    RAISE EXCEPTION 'Portal document audit metadata_json must be a JSON object';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_portal_document_audit_events_tenant ON public.portal_document_audit_events;
CREATE TRIGGER validate_portal_document_audit_events_tenant
  BEFORE INSERT OR UPDATE ON public.portal_document_audit_events
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_portal_document_audit_event();

ALTER TABLE public.portal_document_audit_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS portal_document_audit_events_select_access ON public.portal_document_audit_events;
CREATE POLICY portal_document_audit_events_select_access ON public.portal_document_audit_events
  FOR SELECT USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  );

DROP TRIGGER IF EXISTS aa_portal_document_audit_events_append_only ON public.portal_document_audit_events;
CREATE TRIGGER aa_portal_document_audit_events_append_only
  BEFORE UPDATE OR DELETE ON public.portal_document_audit_events
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_audit_append_only();

REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.portal_document_audit_events
FROM PUBLIC, anon, authenticated, service_role;
