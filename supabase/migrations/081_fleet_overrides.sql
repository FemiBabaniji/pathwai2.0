-- ============================================================================
-- 081: Fleet override storage
-- ============================================================================
-- Adds:
-- - fleet_overrides (current fleet-scoped override state)
-- - fleet_override_history (immutable temporal history for pinning)
-- - fleet_override_audit_events (session-level audit trail)
-- - apply_fleet_override_session RPC for atomic multi-field commits

CREATE TABLE IF NOT EXISTS public.fleet_overrides (
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  fleet_id UUID NOT NULL REFERENCES public.fleets(id) ON DELETE CASCADE,
  ownership_key TEXT NOT NULL,
  value_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, fleet_id, ownership_key),
  CHECK (length(trim(ownership_key)) > 0)
);

CREATE INDEX IF NOT EXISTS fleet_overrides_tenant_fleet_idx
  ON public.fleet_overrides (tenant_id, fleet_id);

CREATE TABLE IF NOT EXISTS public.fleet_override_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  fleet_id UUID NOT NULL REFERENCES public.fleets(id) ON DELETE CASCADE,
  ownership_key TEXT NOT NULL,
  before_value_json JSONB,
  after_value_json JSONB,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  rationale TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(ownership_key)) > 0)
);

CREATE INDEX IF NOT EXISTS fleet_override_history_tenant_fleet_idx
  ON public.fleet_override_history (tenant_id, fleet_id, recorded_at DESC);

CREATE INDEX IF NOT EXISTS fleet_override_history_lookup_idx
  ON public.fleet_override_history (tenant_id, fleet_id, ownership_key, recorded_at DESC);

CREATE INDEX IF NOT EXISTS fleet_override_history_session_idx
  ON public.fleet_override_history (session_id);

CREATE TABLE IF NOT EXISTS public.fleet_override_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL UNIQUE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  fleet_id UUID NOT NULL REFERENCES public.fleets(id) ON DELETE CASCADE,
  event_code TEXT NOT NULL,
  diff_json JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(diff_json) = 'array'),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  rationale TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (length(trim(event_code)) > 0)
);

CREATE INDEX IF NOT EXISTS fleet_override_audit_events_tenant_fleet_idx
  ON public.fleet_override_audit_events (tenant_id, fleet_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.validate_fleet_override_tenant()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  fleet_tenant_id UUID;
BEGIN
  SELECT tenant_id
  INTO fleet_tenant_id
  FROM public.fleets
  WHERE id = NEW.fleet_id;

  IF fleet_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Fleet % not found', NEW.fleet_id;
  END IF;

  IF fleet_tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Fleet override tenant_id must match fleet tenant_id';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_fleet_overrides_tenant ON public.fleet_overrides;
CREATE TRIGGER validate_fleet_overrides_tenant
  BEFORE INSERT OR UPDATE ON public.fleet_overrides
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_fleet_override_tenant();

DROP TRIGGER IF EXISTS validate_fleet_override_history_tenant ON public.fleet_override_history;
CREATE TRIGGER validate_fleet_override_history_tenant
  BEFORE INSERT OR UPDATE ON public.fleet_override_history
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_fleet_override_tenant();

DROP TRIGGER IF EXISTS validate_fleet_override_audit_events_tenant ON public.fleet_override_audit_events;
CREATE TRIGGER validate_fleet_override_audit_events_tenant
  BEFORE INSERT OR UPDATE ON public.fleet_override_audit_events
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_fleet_override_tenant();

DROP TRIGGER IF EXISTS update_fleet_overrides_updated_at ON public.fleet_overrides;
CREATE TRIGGER update_fleet_overrides_updated_at
  BEFORE UPDATE ON public.fleet_overrides
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.fleet_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fleet_override_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fleet_override_audit_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS fleet_overrides_select_access ON public.fleet_overrides;
CREATE POLICY fleet_overrides_select_access ON public.fleet_overrides
  FOR SELECT USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS fleet_overrides_insert_access ON public.fleet_overrides;
CREATE POLICY fleet_overrides_insert_access ON public.fleet_overrides
  FOR INSERT WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS fleet_overrides_update_access ON public.fleet_overrides;
CREATE POLICY fleet_overrides_update_access ON public.fleet_overrides
  FOR UPDATE USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS fleet_overrides_delete_access ON public.fleet_overrides;
CREATE POLICY fleet_overrides_delete_access ON public.fleet_overrides
  FOR DELETE USING (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS fleet_override_history_select_access ON public.fleet_override_history;
CREATE POLICY fleet_override_history_select_access ON public.fleet_override_history
  FOR SELECT USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS fleet_override_history_insert_access ON public.fleet_override_history;
CREATE POLICY fleet_override_history_insert_access ON public.fleet_override_history
  FOR INSERT WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS fleet_override_audit_events_select_access ON public.fleet_override_audit_events;
CREATE POLICY fleet_override_audit_events_select_access ON public.fleet_override_audit_events
  FOR SELECT USING (
    public.user_has_tenant_access(tenant_id)
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS fleet_override_audit_events_insert_access ON public.fleet_override_audit_events;
CREATE POLICY fleet_override_audit_events_insert_access ON public.fleet_override_audit_events
  FOR INSERT WITH CHECK (
    public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])
    OR public.is_platform_admin()
  );

CREATE OR REPLACE FUNCTION public.apply_fleet_override_session(
  p_tenant_id UUID,
  p_fleet_id UUID,
  p_actor_id UUID,
  p_changes JSONB,
  p_rationale TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session_id UUID := gen_random_uuid();
  v_audit_event_id UUID := gen_random_uuid();
  v_change JSONB;
  v_key TEXT;
  v_clear BOOLEAN;
  v_before JSONB;
  v_after JSONB;
  v_actor_rationale TEXT;
  v_diff JSONB;
  v_diffs JSONB := '[]'::jsonb;
  v_event_code TEXT;
  v_fleet_tenant_id UUID;
BEGIN
  IF NOT (
    public.is_platform_admin()
    OR public.user_has_tenant_role(p_tenant_id, ARRAY['owner', 'admin'])
  ) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  IF jsonb_typeof(p_changes) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'p_changes must be a JSON array';
  END IF;

  IF jsonb_array_length(p_changes) = 0 THEN
    RAISE EXCEPTION 'p_changes cannot be empty';
  END IF;

  SELECT tenant_id
  INTO v_fleet_tenant_id
  FROM public.fleets
  WHERE id = p_fleet_id;

  IF v_fleet_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Fleet % not found', p_fleet_id;
  END IF;

  IF v_fleet_tenant_id IS DISTINCT FROM p_tenant_id THEN
    RAISE EXCEPTION 'Fleet % does not belong to tenant %', p_fleet_id, p_tenant_id;
  END IF;

  FOR v_change IN
    SELECT value
    FROM jsonb_array_elements(p_changes) AS value
  LOOP
    v_key := trim(COALESCE(v_change ->> 'ownershipKey', ''));
    v_clear := COALESCE((v_change ->> 'clear')::BOOLEAN, false);
    v_actor_rationale := NULLIF(COALESCE(v_change ->> 'rationale', p_rationale), '');

    IF v_key = '' THEN
      RAISE EXCEPTION 'ownershipKey is required';
    END IF;

    SELECT value_json
    INTO v_before
    FROM public.fleet_overrides
    WHERE tenant_id = p_tenant_id
      AND fleet_id = p_fleet_id
      AND ownership_key = v_key;

    IF v_clear THEN
      DELETE FROM public.fleet_overrides
      WHERE tenant_id = p_tenant_id
        AND fleet_id = p_fleet_id
        AND ownership_key = v_key;

      v_after := NULL;
    ELSE
      IF NOT (v_change ? 'value') THEN
        RAISE EXCEPTION 'value is required for ownershipKey %', v_key;
      END IF;

      v_after := v_change -> 'value';

      INSERT INTO public.fleet_overrides (
        tenant_id,
        fleet_id,
        ownership_key,
        value_json,
        updated_by
      )
      VALUES (
        p_tenant_id,
        p_fleet_id,
        v_key,
        v_after,
        p_actor_id
      )
      ON CONFLICT (tenant_id, fleet_id, ownership_key)
      DO UPDATE SET
        value_json = EXCLUDED.value_json,
        updated_by = EXCLUDED.updated_by,
        updated_at = now();
    END IF;

    INSERT INTO public.fleet_override_history (
      session_id,
      tenant_id,
      fleet_id,
      ownership_key,
      before_value_json,
      after_value_json,
      is_deleted,
      changed_by,
      rationale
    )
    VALUES (
      v_session_id,
      p_tenant_id,
      p_fleet_id,
      v_key,
      v_before,
      v_after,
      v_clear,
      p_actor_id,
      v_actor_rationale
    );

    v_diff := jsonb_build_object(
      'ownershipKey', v_key,
      'before', COALESCE(v_before, 'null'::jsonb),
      'after', COALESCE(v_after, 'null'::jsonb),
      'clear', v_clear
    );

    v_diffs := v_diffs || jsonb_build_array(v_diff);
  END LOOP;

  v_event_code := CASE
    WHEN jsonb_array_length(v_diffs) = 1 THEN 'fleet_config_change'
    ELSE 'fleet_config_session_saved'
  END;

  INSERT INTO public.fleet_override_audit_events (
    id,
    session_id,
    tenant_id,
    fleet_id,
    event_code,
    diff_json,
    actor_id,
    rationale
  )
  VALUES (
    v_audit_event_id,
    v_session_id,
    p_tenant_id,
    p_fleet_id,
    v_event_code,
    v_diffs,
    p_actor_id,
    NULLIF(p_rationale, '')
  );

  RETURN jsonb_build_object(
    'sessionId', v_session_id,
    'auditEventId', v_audit_event_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.apply_fleet_override_session(UUID, UUID, UUID, JSONB, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.apply_fleet_override_session(UUID, UUID, UUID, JSONB, TEXT) TO authenticated;
