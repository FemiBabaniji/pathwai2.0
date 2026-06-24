-- ============================================================================
-- 110: Accelerator founder notification campaigns
-- ============================================================================
-- Adds a durable accelerator-scoped campaign record so founder notification
-- campaigns are not just request payloads plus per-portal events.

CREATE TABLE IF NOT EXISTS public.accelerator_founder_notification_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  audience TEXT NOT NULL
    CHECK (audience IN ('all_founders', 'segment', 'specific_portals')),
  purpose TEXT NOT NULL
    CHECK (purpose IN ('portal_ready', 'update_request', 'context_refresh', 'stale_profile_nudge')),
  status TEXT NOT NULL
    CHECK (status IN ('draft', 'scheduled', 'sent', 'cancelled')),
  target_portal_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  target_count INTEGER NOT NULL DEFAULT 0,
  delivery_summary_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(delivery_summary_json) = 'object'),
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CHECK (length(trim(subject)) > 0),
  CHECK (length(trim(body)) > 0),
  CHECK (target_count >= 0)
);

CREATE INDEX IF NOT EXISTS accelerator_founder_notification_campaigns_tenant_status_idx
  ON public.accelerator_founder_notification_campaigns (tenant_id, status, scheduled_at);

CREATE INDEX IF NOT EXISTS accelerator_founder_notification_campaigns_purpose_idx
  ON public.accelerator_founder_notification_campaigns (tenant_id, purpose, created_at DESC);

DROP TRIGGER IF EXISTS accelerator_founder_notification_campaigns_updated_at
  ON public.accelerator_founder_notification_campaigns;
CREATE TRIGGER accelerator_founder_notification_campaigns_updated_at
  BEFORE UPDATE ON public.accelerator_founder_notification_campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.accelerator_founder_notification_campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_founder_notification_campaigns_select_access
  ON public.accelerator_founder_notification_campaigns;
CREATE POLICY accelerator_founder_notification_campaigns_select_access
  ON public.accelerator_founder_notification_campaigns
  FOR SELECT
  USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_notification_campaigns_insert_access
  ON public.accelerator_founder_notification_campaigns;
CREATE POLICY accelerator_founder_notification_campaigns_insert_access
  ON public.accelerator_founder_notification_campaigns
  FOR INSERT
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    OR created_by = auth.uid()
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS accelerator_founder_notification_campaigns_update_access
  ON public.accelerator_founder_notification_campaigns;
CREATE POLICY accelerator_founder_notification_campaigns_update_access
  ON public.accelerator_founder_notification_campaigns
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
