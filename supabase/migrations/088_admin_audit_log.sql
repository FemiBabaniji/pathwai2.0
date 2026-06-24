CREATE TABLE IF NOT EXISTS public.admin_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  actor_email TEXT,
  action TEXT NOT NULL,
  target_tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL,
  target_workspace_owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  target_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  target_engagement_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  reason TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_audit_events_tenant_created_idx
  ON public.admin_audit_events (target_tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.admin_impersonation_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  admin_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  admin_email TEXT,
  target_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  target_email TEXT,
  reason TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tenant_admin_feature_overrides (
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL,
  enabled BOOLEAN NOT NULL,
  reason TEXT,
  updated_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, feature_key)
);

ALTER TABLE public.admin_audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_impersonation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_admin_feature_overrides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_audit_events_platform_admin_select ON public.admin_audit_events;
CREATE POLICY admin_audit_events_platform_admin_select ON public.admin_audit_events
  FOR SELECT USING (public.is_platform_admin());

DROP POLICY IF EXISTS admin_audit_events_platform_admin_insert ON public.admin_audit_events;
CREATE POLICY admin_audit_events_platform_admin_insert ON public.admin_audit_events
  FOR INSERT WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS admin_impersonation_sessions_platform_admin_select ON public.admin_impersonation_sessions;
CREATE POLICY admin_impersonation_sessions_platform_admin_select ON public.admin_impersonation_sessions
  FOR SELECT USING (public.is_platform_admin());

DROP POLICY IF EXISTS admin_impersonation_sessions_platform_admin_insert ON public.admin_impersonation_sessions;
CREATE POLICY admin_impersonation_sessions_platform_admin_insert ON public.admin_impersonation_sessions
  FOR INSERT WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS tenant_admin_feature_overrides_platform_admin_select ON public.tenant_admin_feature_overrides;
CREATE POLICY tenant_admin_feature_overrides_platform_admin_select ON public.tenant_admin_feature_overrides
  FOR SELECT USING (public.is_platform_admin());

DROP POLICY IF EXISTS tenant_admin_feature_overrides_platform_admin_insert ON public.tenant_admin_feature_overrides;
CREATE POLICY tenant_admin_feature_overrides_platform_admin_insert ON public.tenant_admin_feature_overrides
  FOR INSERT WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS tenant_admin_feature_overrides_platform_admin_update ON public.tenant_admin_feature_overrides;
CREATE POLICY tenant_admin_feature_overrides_platform_admin_update ON public.tenant_admin_feature_overrides
  FOR UPDATE USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());
