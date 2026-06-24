-- Versioned tenant-controlled auth and security tables for Accelerator.
-- These tables make admission policy, SSO metadata, sessions, access requests,
-- security events, and relationship tuples first-class tenant data.

CREATE TABLE IF NOT EXISTS public.tenant_access_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN (
    'invite_only',
    'domain_allowlist',
    'domain_plus_invite',
    'sso_required',
    'approval_required',
    'public_application'
  )),
  allowed_email_domains TEXT[] NOT NULL DEFAULT '{}',
  blocked_email_domains TEXT[] NOT NULL DEFAULT '{}',
  default_role TEXT NOT NULL DEFAULT 'viewer' CHECK (default_role IN ('owner', 'admin', 'editor', 'viewer', 'member', 'external')),
  requires_mfa BOOLEAN NOT NULL DEFAULT false,
  requires_sso BOOLEAN NOT NULL DEFAULT false,
  sso_provider_ids TEXT[] NOT NULL DEFAULT '{}',
  invite_expiry_hours INTEGER NOT NULL DEFAULT 168 CHECK (invite_expiry_hours > 0),
  approval_required BOOLEAN NOT NULL DEFAULT false,
  portal_access_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ,
  UNIQUE (tenant_id, version)
);

CREATE INDEX IF NOT EXISTS tenant_access_policies_tenant_version_idx
  ON public.tenant_access_policies (tenant_id, version DESC);

CREATE TABLE IF NOT EXISTS public.tenant_identity_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  provider_type TEXT NOT NULL CHECK (provider_type IN ('oidc', 'saml')),
  provider_key TEXT NOT NULL,
  display_name TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT false,
  config_ref TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, provider_key)
);

CREATE TABLE IF NOT EXISTS public.tenant_member_sessions (
  session_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  membership_user_id UUID,
  access_policy_id UUID REFERENCES public.tenant_access_policies(id) ON DELETE SET NULL,
  access_policy_version INTEGER NOT NULL,
  relationship_model_version TEXT NOT NULL,
  risk_level TEXT NOT NULL DEFAULT 'low' CHECK (risk_level IN ('low', 'medium', 'high')),
  mfa_satisfied BOOLEAN NOT NULL DEFAULT false,
  auth_provider TEXT NOT NULL DEFAULT 'supabase',
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  revoke_reason TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tenant_member_sessions_user_idx
  ON public.tenant_member_sessions (tenant_id, user_id, issued_at DESC);

CREATE TABLE IF NOT EXISTS public.tenant_access_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  requested_role TEXT NOT NULL DEFAULT 'viewer' CHECK (requested_role IN ('viewer', 'member', 'external')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
  approved_role TEXT CHECK (approved_role IN ('owner', 'admin', 'editor', 'viewer', 'member', 'external')),
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  reason TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tenant_access_requests_tenant_status_idx
  ON public.tenant_access_requests (tenant_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.tenant_security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  decision_id TEXT,
  access_policy_id UUID REFERENCES public.tenant_access_policies(id) ON DELETE SET NULL,
  access_policy_version INTEGER,
  target_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  target_object_ref TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('allow', 'deny', 'info')),
  reason TEXT,
  audit_labels TEXT[] NOT NULL DEFAULT '{}',
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tenant_security_events_tenant_created_idx
  ON public.tenant_security_events (tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.tenant_relationship_tuples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  relation TEXT NOT NULL CHECK (relation IN ('owner', 'operator', 'viewer', 'member', 'can_read', 'can_write')),
  object_type TEXT NOT NULL CHECK (object_type IN ('tenant', 'portal', 'portal_object', 'mcp_resource', 'document')),
  object_id TEXT NOT NULL,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE CASCADE,
  source TEXT NOT NULL DEFAULT 'accelerator',
  expires_at TIMESTAMPTZ,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id, relation, object_type, object_id)
);

CREATE INDEX IF NOT EXISTS tenant_relationship_tuples_object_idx
  ON public.tenant_relationship_tuples (tenant_id, object_type, object_id, relation);

ALTER TABLE public.tenant_access_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_identity_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_member_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_relationship_tuples ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_access_policies_select_access ON public.tenant_access_policies;
CREATE POLICY tenant_access_policies_select_access
  ON public.tenant_access_policies FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS tenant_access_policies_write_access ON public.tenant_access_policies;
CREATE POLICY tenant_access_policies_write_access
  ON public.tenant_access_policies FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS tenant_identity_providers_select_access ON public.tenant_identity_providers;
CREATE POLICY tenant_identity_providers_select_access
  ON public.tenant_identity_providers FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS tenant_identity_providers_write_access ON public.tenant_identity_providers;
CREATE POLICY tenant_identity_providers_write_access
  ON public.tenant_identity_providers FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS tenant_member_sessions_select_access ON public.tenant_member_sessions;
CREATE POLICY tenant_member_sessions_select_access
  ON public.tenant_member_sessions FOR SELECT
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']) OR user_id = auth.uid());

DROP POLICY IF EXISTS tenant_member_sessions_insert_access ON public.tenant_member_sessions;
CREATE POLICY tenant_member_sessions_insert_access
  ON public.tenant_member_sessions FOR INSERT
  WITH CHECK (public.user_has_tenant_access(tenant_id) OR user_id = auth.uid());

DROP POLICY IF EXISTS tenant_member_sessions_update_access ON public.tenant_member_sessions;
CREATE POLICY tenant_member_sessions_update_access
  ON public.tenant_member_sessions FOR UPDATE
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']) OR user_id = auth.uid())
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']) OR user_id = auth.uid());

DROP POLICY IF EXISTS tenant_access_requests_select_access ON public.tenant_access_requests;
CREATE POLICY tenant_access_requests_select_access
  ON public.tenant_access_requests FOR SELECT
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']) OR user_id = auth.uid());

DROP POLICY IF EXISTS tenant_access_requests_write_access ON public.tenant_access_requests;
CREATE POLICY tenant_access_requests_write_access
  ON public.tenant_access_requests FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']) OR user_id = auth.uid())
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']) OR user_id = auth.uid());

DROP POLICY IF EXISTS tenant_security_events_select_access ON public.tenant_security_events;
CREATE POLICY tenant_security_events_select_access
  ON public.tenant_security_events FOR SELECT
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS tenant_security_events_insert_access ON public.tenant_security_events;
CREATE POLICY tenant_security_events_insert_access
  ON public.tenant_security_events FOR INSERT
  WITH CHECK (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS tenant_relationship_tuples_select_access ON public.tenant_relationship_tuples;
CREATE POLICY tenant_relationship_tuples_select_access
  ON public.tenant_relationship_tuples FOR SELECT
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']) OR user_id = auth.uid());

DROP POLICY IF EXISTS tenant_relationship_tuples_write_access ON public.tenant_relationship_tuples;
CREATE POLICY tenant_relationship_tuples_write_access
  ON public.tenant_relationship_tuples FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']));
