-- ============================================================================
-- 086: Notifications & reminders engine
-- ============================================================================
-- Adds:
-- - notification_deliveries (durable delivery log + in-app inbox source)
-- - notification_suppressions (email/in-app suppression list)

CREATE TABLE IF NOT EXISTS public.notification_suppressions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  target_key TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'in_app')),
  reason TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(target_key)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS notification_suppressions_unique_target_idx
  ON public.notification_suppressions (tenant_id, target_key, channel);

CREATE INDEX IF NOT EXISTS notification_suppressions_tenant_idx
  ON public.notification_suppressions (tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.notification_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  fleet_id UUID NOT NULL REFERENCES public.fleets(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  lifecycle_record_id UUID NOT NULL REFERENCES public.lifecycle_records(id) ON DELETE CASCADE,
  lifecycle_event_id UUID REFERENCES public.lifecycle_events(id) ON DELETE SET NULL,
  target_key TEXT NOT NULL,
  target_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  target_email TEXT,
  target_role TEXT NOT NULL CHECK (target_role IN ('operator', 'customer', 'both')),
  channel TEXT NOT NULL CHECK (channel IN ('email', 'in_app')),
  trigger_kind TEXT NOT NULL,
  stage_key TEXT NOT NULL,
  notification_key TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  action_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'failed', 'suppressed', 'skipped')),
  suppressed_reason TEXT,
  error_message TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata_json) = 'object'),
  sent_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(target_key)) > 0),
  CHECK (length(trim(stage_key)) > 0),
  CHECK (length(trim(notification_key)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS notification_deliveries_dedup_idx
  ON public.notification_deliveries (tenant_id, notification_key, channel, target_key);

CREATE INDEX IF NOT EXISTS notification_deliveries_tenant_created_idx
  ON public.notification_deliveries (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS notification_deliveries_target_user_idx
  ON public.notification_deliveries (target_user_id, created_at DESC)
  WHERE target_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS notification_deliveries_engagement_idx
  ON public.notification_deliveries (engagement_id, created_at DESC);

DROP TRIGGER IF EXISTS notification_suppressions_updated_at ON public.notification_suppressions;
CREATE TRIGGER notification_suppressions_updated_at
  BEFORE UPDATE ON public.notification_suppressions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS notification_deliveries_updated_at ON public.notification_deliveries;
CREATE TRIGGER notification_deliveries_updated_at
  BEFORE UPDATE ON public.notification_deliveries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.notification_suppressions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS notification_suppressions_select_access ON public.notification_suppressions;
CREATE POLICY notification_suppressions_select_access ON public.notification_suppressions
  FOR SELECT USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS notification_suppressions_insert_access ON public.notification_suppressions;
CREATE POLICY notification_suppressions_insert_access ON public.notification_suppressions
  FOR INSERT WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR created_by = auth.uid()
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS notification_suppressions_update_access ON public.notification_suppressions;
CREATE POLICY notification_suppressions_update_access ON public.notification_suppressions
  FOR UPDATE USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR created_by = auth.uid()
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR created_by = auth.uid()
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS notification_suppressions_delete_access ON public.notification_suppressions;
CREATE POLICY notification_suppressions_delete_access ON public.notification_suppressions
  FOR DELETE USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR created_by = auth.uid()
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS notification_deliveries_select_access ON public.notification_deliveries;
CREATE POLICY notification_deliveries_select_access ON public.notification_deliveries
  FOR SELECT USING (
    public.user_has_tenant_access(tenant_id)
    OR target_user_id = auth.uid()
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS notification_deliveries_insert_access ON public.notification_deliveries;
CREATE POLICY notification_deliveries_insert_access ON public.notification_deliveries
  FOR INSERT WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS notification_deliveries_update_access ON public.notification_deliveries;
CREATE POLICY notification_deliveries_update_access ON public.notification_deliveries
  FOR UPDATE USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR target_user_id = auth.uid()
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR target_user_id = auth.uid()
    OR public.is_platform_admin()
  );
