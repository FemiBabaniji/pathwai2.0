-- ============================================================================
-- 107: Accelerator founder campaign deliveries
-- ============================================================================
-- Adds a dedicated accelerator-scoped delivery log for founder campaign email
-- sends. This intentionally does not reuse hospitality notification delivery
-- tables because those are lifecycle-record scoped.

CREATE TABLE IF NOT EXISTS public.accelerator_founder_campaign_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  campaign_id TEXT NOT NULL,
  campaign_purpose TEXT NOT NULL
    CHECK (campaign_purpose IN ('portal_ready', 'update_request', 'context_refresh', 'stale_profile_nudge')),
  campaign_audience TEXT NOT NULL
    CHECK (campaign_audience IN ('all_founders', 'segment', 'specific_portals')),
  campaign_status TEXT NOT NULL
    CHECK (campaign_status IN ('draft', 'scheduled', 'sent', 'cancelled')),
  channel TEXT NOT NULL DEFAULT 'email'
    CHECK (channel IN ('email')),
  notification_key TEXT NOT NULL,
  founder_name TEXT,
  founder_email TEXT,
  startup_name TEXT NOT NULL,
  portal_slug TEXT NOT NULL,
  target_widget_id TEXT,
  rationale TEXT,
  action_url TEXT,
  subject TEXT NOT NULL,
  body_text TEXT NOT NULL,
  body_html TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'failed', 'suppressed', 'skipped')),
  scheduled_for TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  sent_at TIMESTAMPTZ,
  processed_at TIMESTAMPTZ,
  provider_message_id TEXT,
  from_address TEXT,
  error_message TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CHECK (length(trim(campaign_id)) > 0),
  CHECK (length(trim(notification_key)) > 0),
  CHECK (length(trim(startup_name)) > 0),
  CHECK (length(trim(portal_slug)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS accelerator_founder_campaign_deliveries_dedup_idx
  ON public.accelerator_founder_campaign_deliveries (tenant_id, notification_key, channel);

CREATE INDEX IF NOT EXISTS accelerator_founder_campaign_deliveries_campaign_idx
  ON public.accelerator_founder_campaign_deliveries (tenant_id, campaign_id, scheduled_for);

CREATE INDEX IF NOT EXISTS accelerator_founder_campaign_deliveries_status_idx
  ON public.accelerator_founder_campaign_deliveries (tenant_id, status, scheduled_for);

CREATE INDEX IF NOT EXISTS accelerator_founder_campaign_deliveries_portal_idx
  ON public.accelerator_founder_campaign_deliveries (portal_id, created_at DESC);

DROP TRIGGER IF EXISTS accelerator_founder_campaign_deliveries_updated_at
  ON public.accelerator_founder_campaign_deliveries;
CREATE TRIGGER accelerator_founder_campaign_deliveries_updated_at
  BEFORE UPDATE ON public.accelerator_founder_campaign_deliveries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_founder_campaign_deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_founder_campaign_deliveries_select_access
  ON public.accelerator_founder_campaign_deliveries;
CREATE POLICY accelerator_founder_campaign_deliveries_select_access
  ON public.accelerator_founder_campaign_deliveries
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_campaign_deliveries_insert_access
  ON public.accelerator_founder_campaign_deliveries;
CREATE POLICY accelerator_founder_campaign_deliveries_insert_access
  ON public.accelerator_founder_campaign_deliveries
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR created_by = auth.uid()
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_campaign_deliveries_update_access
  ON public.accelerator_founder_campaign_deliveries;
CREATE POLICY accelerator_founder_campaign_deliveries_update_access
  ON public.accelerator_founder_campaign_deliveries
  FOR UPDATE
  USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR created_by = auth.uid()
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR created_by = auth.uid()
    OR public.is_platform_admin()
  );
