CREATE TABLE IF NOT EXISTS public.accelerator_user_field_scope_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scope TEXT NOT NULL CHECK (scope IN (
    'admin:legal_disclosure',
    'admin:financial_disclosure',
    'admin:medical_disclosure',
    'operator:internal_notes',
    'operator:risk_signals'
  )),
  granted_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id, scope)
);

CREATE INDEX IF NOT EXISTS accelerator_user_field_scope_grants_tenant_user_idx
  ON public.accelerator_user_field_scope_grants (tenant_id, user_id);

CREATE INDEX IF NOT EXISTS accelerator_user_field_scope_grants_tenant_scope_idx
  ON public.accelerator_user_field_scope_grants (tenant_id, scope);

CREATE TABLE IF NOT EXISTS public.accelerator_user_field_scope_grant_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grant_id UUID,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  subject_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  scope TEXT NOT NULL CHECK (scope IN (
    'admin:legal_disclosure',
    'admin:financial_disclosure',
    'admin:medical_disclosure',
    'operator:internal_notes',
    'operator:risk_signals'
  )),
  event_kind TEXT NOT NULL CHECK (event_kind IN ('granted', 'updated', 'revoked')),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accelerator_user_field_scope_grant_audit_events_tenant_idx
  ON public.accelerator_user_field_scope_grant_audit_events (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS accelerator_user_field_scope_grant_audit_events_subject_idx
  ON public.accelerator_user_field_scope_grant_audit_events (subject_user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_accelerator_user_field_scope_grant_actor()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.granted_by_user_id = COALESCE(NEW.granted_by_user_id, auth.uid());
    RETURN NEW;
  END IF;

  NEW.granted_by_user_id = COALESCE(NEW.granted_by_user_id, OLD.granted_by_user_id, auth.uid());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_accelerator_user_field_scope_grant_actor
  ON public.accelerator_user_field_scope_grants;
CREATE TRIGGER set_accelerator_user_field_scope_grant_actor
  BEFORE INSERT OR UPDATE ON public.accelerator_user_field_scope_grants
  FOR EACH ROW
  EXECUTE FUNCTION public.set_accelerator_user_field_scope_grant_actor();

CREATE OR REPLACE FUNCTION public.log_accelerator_user_field_scope_grant_event()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.accelerator_user_field_scope_grant_audit_events (
      grant_id,
      tenant_id,
      actor_user_id,
      subject_user_id,
      scope,
      event_kind,
      note
    )
    VALUES (
      NEW.id,
      NEW.tenant_id,
      COALESCE(NEW.granted_by_user_id, auth.uid()),
      NEW.user_id,
      NEW.scope,
      'granted',
      NEW.note
    );

    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    INSERT INTO public.accelerator_user_field_scope_grant_audit_events (
      grant_id,
      tenant_id,
      actor_user_id,
      subject_user_id,
      scope,
      event_kind,
      note
    )
    VALUES (
      NEW.id,
      NEW.tenant_id,
      COALESCE(NEW.granted_by_user_id, auth.uid()),
      NEW.user_id,
      NEW.scope,
      'updated',
      NEW.note
    );

    RETURN NEW;
  END IF;

  INSERT INTO public.accelerator_user_field_scope_grant_audit_events (
    grant_id,
    tenant_id,
    actor_user_id,
    subject_user_id,
    scope,
    event_kind,
    note
  )
  VALUES (
    OLD.id,
    OLD.tenant_id,
    COALESCE(OLD.granted_by_user_id, auth.uid()),
    OLD.user_id,
    OLD.scope,
    'revoked',
    OLD.note
  );

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS log_accelerator_user_field_scope_grant_event
  ON public.accelerator_user_field_scope_grants;
CREATE TRIGGER log_accelerator_user_field_scope_grant_event
  AFTER INSERT OR UPDATE OR DELETE ON public.accelerator_user_field_scope_grants
  FOR EACH ROW
  EXECUTE FUNCTION public.log_accelerator_user_field_scope_grant_event();

ALTER TABLE public.accelerator_user_field_scope_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_user_field_scope_grant_audit_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_user_field_scope_grants_select_access
  ON public.accelerator_user_field_scope_grants;
CREATE POLICY accelerator_user_field_scope_grants_select_access
  ON public.accelerator_user_field_scope_grants
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.tenants
      WHERE tenants.id = accelerator_user_field_scope_grants.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.tenant_members
      WHERE tenant_members.tenant_id = accelerator_user_field_scope_grants.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  );

DROP POLICY IF EXISTS accelerator_user_field_scope_grants_insert_managers
  ON public.accelerator_user_field_scope_grants;
CREATE POLICY accelerator_user_field_scope_grants_insert_managers
  ON public.accelerator_user_field_scope_grants
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.tenants
      WHERE tenants.id = accelerator_user_field_scope_grants.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.tenant_members
      WHERE tenant_members.tenant_id = accelerator_user_field_scope_grants.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  );

DROP POLICY IF EXISTS accelerator_user_field_scope_grants_update_managers
  ON public.accelerator_user_field_scope_grants;
CREATE POLICY accelerator_user_field_scope_grants_update_managers
  ON public.accelerator_user_field_scope_grants
  FOR UPDATE USING (
    EXISTS (
      SELECT 1
      FROM public.tenants
      WHERE tenants.id = accelerator_user_field_scope_grants.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.tenant_members
      WHERE tenant_members.tenant_id = accelerator_user_field_scope_grants.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.tenants
      WHERE tenants.id = accelerator_user_field_scope_grants.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.tenant_members
      WHERE tenant_members.tenant_id = accelerator_user_field_scope_grants.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  );

DROP POLICY IF EXISTS accelerator_user_field_scope_grants_delete_managers
  ON public.accelerator_user_field_scope_grants;
CREATE POLICY accelerator_user_field_scope_grants_delete_managers
  ON public.accelerator_user_field_scope_grants
  FOR DELETE USING (
    EXISTS (
      SELECT 1
      FROM public.tenants
      WHERE tenants.id = accelerator_user_field_scope_grants.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.tenant_members
      WHERE tenant_members.tenant_id = accelerator_user_field_scope_grants.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  );

DROP POLICY IF EXISTS accelerator_user_field_scope_grant_audit_events_select_access
  ON public.accelerator_user_field_scope_grant_audit_events;
CREATE POLICY accelerator_user_field_scope_grant_audit_events_select_access
  ON public.accelerator_user_field_scope_grant_audit_events
  FOR SELECT USING (
    subject_user_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.tenants
      WHERE tenants.id = accelerator_user_field_scope_grant_audit_events.tenant_id
        AND tenants.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.tenant_members
      WHERE tenant_members.tenant_id = accelerator_user_field_scope_grant_audit_events.tenant_id
        AND tenant_members.user_id = auth.uid()
        AND tenant_members.role IN ('owner', 'admin')
    )
  );

REVOKE INSERT, UPDATE, DELETE ON public.accelerator_user_field_scope_grant_audit_events
  FROM authenticated, anon;
