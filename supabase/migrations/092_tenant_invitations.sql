-- ============================================================================
-- 092: Tenant invitations
-- ============================================================================
-- Adds:
-- - tenant_invitation_status enum (pending | accepted | revoked | expired)
-- - tenant_invitations table with hashed token, role, expiry, inviter,
--   and accept/revoke audit columns
-- - tenant_membership_audit_events for role-change audit emit
-- - RLS scoped to tenant owners/admins, with tenant-scoped read for
--   accepted-self lookups during invite acceptance
-- - one partial unique index per (tenant_id, lower(email)) for active
--   pending invitations so re-inviting after revoke is allowed
-- ----------------------------------------------------------------------------

DO $$ BEGIN
  CREATE TYPE tenant_invitation_status AS ENUM (
    'pending',
    'accepted',
    'revoked',
    'expired'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.tenant_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL CHECK (length(trim(email)) > 0 AND position('@' in email) > 1),
  role tenant_member_role_enum NOT NULL DEFAULT 'viewer',
  token_hash TEXT NOT NULL,
  status tenant_invitation_status NOT NULL DEFAULT 'pending',
  expires_at TIMESTAMPTZ NOT NULL,
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  accepted_at TIMESTAMPTZ,
  accepted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT tenant_invitations_role_not_owner CHECK (role <> 'owner'),
  CONSTRAINT tenant_invitations_token_hash_format CHECK (length(token_hash) >= 32)
);

CREATE INDEX IF NOT EXISTS tenant_invitations_tenant_id_idx
  ON public.tenant_invitations(tenant_id);

CREATE INDEX IF NOT EXISTS tenant_invitations_token_hash_idx
  ON public.tenant_invitations(token_hash);

CREATE INDEX IF NOT EXISTS tenant_invitations_status_idx
  ON public.tenant_invitations(tenant_id, status);

-- Only one PENDING invitation per (tenant, email) — re-inviting after
-- revoke or expiry is allowed because those rows fall out of this index.
CREATE UNIQUE INDEX IF NOT EXISTS tenant_invitations_unique_pending_per_email
  ON public.tenant_invitations(tenant_id, lower(email))
  WHERE status = 'pending';

ALTER TABLE public.tenant_invitations ENABLE ROW LEVEL SECURITY;

-- Tenant owners and admins can manage invitations for their tenant.
-- "owner" is the user listed in tenants.owner_user_id; "admin" is
-- a tenant_members row with role='admin'.
DROP POLICY IF EXISTS tenant_invitations_select_managers ON public.tenant_invitations;
CREATE POLICY tenant_invitations_select_managers ON public.tenant_invitations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.tenants
      WHERE tenants.id = tenant_invitations.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.tenant_members
      WHERE tenant_members.tenant_id = tenant_invitations.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  );

DROP POLICY IF EXISTS tenant_invitations_insert_managers ON public.tenant_invitations;
CREATE POLICY tenant_invitations_insert_managers ON public.tenant_invitations
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenants
      WHERE tenants.id = tenant_invitations.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.tenant_members
      WHERE tenant_members.tenant_id = tenant_invitations.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  );

DROP POLICY IF EXISTS tenant_invitations_update_managers ON public.tenant_invitations;
CREATE POLICY tenant_invitations_update_managers ON public.tenant_invitations
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.tenants
      WHERE tenants.id = tenant_invitations.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.tenant_members
      WHERE tenant_members.tenant_id = tenant_invitations.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  );

-- An authenticated user can read a single invitation if they hold the
-- token (the API enforces token equality before calling). RLS lets the
-- read happen so the API can return tenant name + role to the acceptance
-- page; the WHERE clause matches their auth.email() as a defence-in-depth.
DROP POLICY IF EXISTS tenant_invitations_select_recipient_by_email ON public.tenant_invitations;
CREATE POLICY tenant_invitations_select_recipient_by_email ON public.tenant_invitations
  FOR SELECT USING (
    auth.email() IS NOT NULL
    AND lower(tenant_invitations.email) = lower(auth.email())
  );

-- Audit ledger for tenant membership + invitation lifecycle events.
-- This is a *separate* small audit table (not lifecycle_events) so the
-- FK from tenant_membership_audit_events.tenant_id to tenants stays
-- explicit and doesn't pollute the engagement-centric lifecycle ledger.
CREATE TABLE IF NOT EXISTS public.tenant_membership_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  subject_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  subject_email TEXT,
  event_kind TEXT NOT NULL CHECK (event_kind IN (
    'invitation_sent',
    'invitation_revoked',
    'invitation_resent',
    'invitation_accepted',
    'invitation_expired',
    'member_role_changed',
    'member_removed'
  )),
  before_role tenant_member_role_enum,
  after_role tenant_member_role_enum,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tenant_membership_audit_events_tenant_id_idx
  ON public.tenant_membership_audit_events(tenant_id);

CREATE INDEX IF NOT EXISTS tenant_membership_audit_events_kind_idx
  ON public.tenant_membership_audit_events(event_kind);

ALTER TABLE public.tenant_membership_audit_events ENABLE ROW LEVEL SECURITY;

-- Tenant owners and admins can read their tenant's audit log.
-- Inserts come from service-role only (the API performs the write
-- after the role/invite mutation).
DROP POLICY IF EXISTS tenant_membership_audit_events_select_managers ON public.tenant_membership_audit_events;
CREATE POLICY tenant_membership_audit_events_select_managers ON public.tenant_membership_audit_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.tenants
      WHERE tenants.id = tenant_membership_audit_events.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.tenant_members
      WHERE tenant_members.tenant_id = tenant_membership_audit_events.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  );

-- Service-role can write; no application role can mutate the audit log
-- directly. Append-only at the privilege layer (no UPDATE/DELETE
-- granted to authenticated/anon).
REVOKE UPDATE, DELETE ON public.tenant_membership_audit_events FROM authenticated, anon;

-- updated_at trigger for tenant_invitations
CREATE OR REPLACE FUNCTION public.tenant_invitations_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tenant_invitations_set_updated_at ON public.tenant_invitations;
CREATE TRIGGER tenant_invitations_set_updated_at
  BEFORE UPDATE ON public.tenant_invitations
  FOR EACH ROW
  EXECUTE FUNCTION public.tenant_invitations_set_updated_at();
