-- Make generated-portal community self-serve tenant membership admission an
-- audited, transactional server-side operation.

ALTER TABLE public.tenant_membership_audit_events
  DROP CONSTRAINT IF EXISTS tenant_membership_audit_events_event_kind_check;

ALTER TABLE public.tenant_membership_audit_events
  ADD CONSTRAINT tenant_membership_audit_events_event_kind_check
  CHECK (event_kind IN (
    'invitation_sent',
    'invitation_revoked',
    'invitation_resent',
    'invitation_accepted',
    'invitation_expired',
    'member_joined',
    'member_portal_access_granted',
    'member_role_changed',
    'member_removed'
  ));

CREATE OR REPLACE FUNCTION public.activate_accelerator_community_self_serve_access(
  p_tenant_id UUID,
  p_user_id UUID,
  p_joined_at TIMESTAMPTZ,
  p_portal_id UUID,
  p_release_id TEXT,
  p_app_id TEXT,
  p_actor_user_id UUID,
  p_required_relation TEXT,
  p_required_object_type TEXT,
  p_audit JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_role public.tenant_member_role_enum;
  v_inserted BOOLEAN := FALSE;
  v_access_policy JSONB;
  v_policy_relation TEXT;
  v_policy_object_type TEXT;
BEGIN
  IF p_required_relation NOT IN ('can_read', 'can_write') THEN
    RAISE EXCEPTION 'Invalid generated portal relationship relation: %', p_required_relation;
  END IF;

  IF p_required_object_type NOT IN ('portal', 'portal_object') THEN
    RAISE EXCEPTION 'Invalid generated portal relationship object type: %', p_required_object_type;
  END IF;

  SELECT access_policy_json
  INTO v_access_policy
  FROM public.accelerator_portal_instances
  WHERE tenant_id = p_tenant_id
    AND portal_id = p_portal_id
    AND blueprint_release_id = p_release_id
    AND runtime_state = 'published'
  LIMIT 1;

  IF v_access_policy IS NULL THEN
    RAISE EXCEPTION 'Generated portal community activation requires a published portal instance for tenant %, portal %, release %', p_tenant_id, p_portal_id, p_release_id;
  END IF;

  IF v_access_policy ->> 'mode' <> 'tenant_members' THEN
    RAISE EXCEPTION 'Generated portal community activation requires tenant_members access mode.';
  END IF;

  v_policy_relation := COALESCE(v_access_policy #>> '{requiredRelationship,relation}', 'can_read');
  v_policy_object_type := COALESCE(v_access_policy #>> '{requiredRelationship,objectType}', 'portal_object');

  IF v_policy_relation <> p_required_relation OR v_policy_object_type <> p_required_object_type THEN
    RAISE EXCEPTION 'Generated portal community activation relationship does not match published access policy.';
  END IF;

  SELECT role
  INTO v_existing_role
  FROM public.tenant_members
  WHERE tenant_id = p_tenant_id
    AND user_id = p_user_id
  FOR UPDATE;

  IF v_existing_role IS NULL THEN
    INSERT INTO public.tenant_members (
      tenant_id,
      user_id,
      role,
      joined_at
    )
    VALUES (
      p_tenant_id,
      p_user_id,
      'viewer'::public.tenant_member_role_enum,
      p_joined_at
    )
    ON CONFLICT (tenant_id, user_id) DO NOTHING
    RETURNING role INTO v_existing_role;

    v_inserted := v_existing_role IS NOT NULL;

    IF v_inserted THEN
      INSERT INTO public.tenant_membership_audit_events (
        tenant_id,
        actor_user_id,
        subject_user_id,
        event_kind,
        after_role,
        metadata
      )
      VALUES (
        p_tenant_id,
        p_actor_user_id,
        p_user_id,
        'member_joined',
        'viewer'::public.tenant_member_role_enum,
        jsonb_build_object(
          'source', 'accelerator_portal_app_community_self_serve',
          'portalId', p_portal_id,
          'releaseId', p_release_id,
          'appId', p_app_id,
          'signupMode', 'community_self_serve',
          'audit', COALESCE(p_audit, '{}'::jsonb)
        )
      );
    ELSE
      SELECT role
      INTO v_existing_role
      FROM public.tenant_members
      WHERE tenant_id = p_tenant_id
        AND user_id = p_user_id;
    END IF;
  END IF;

  IF v_existing_role IS NULL THEN
    RAISE EXCEPTION 'Failed to activate generated portal community membership for user %', p_user_id;
  END IF;

  INSERT INTO public.tenant_relationship_tuples (
    tenant_id,
    user_id,
    relation,
    object_type,
    object_id,
    portal_id,
    source,
    metadata_json,
    created_at
  )
  VALUES (
    p_tenant_id,
    p_user_id,
    p_required_relation,
    p_required_object_type,
    p_portal_id::text,
    p_portal_id,
    'accelerator_portal_app_community_self_serve',
    jsonb_build_object(
      'appId', p_app_id,
      'releaseId', p_release_id,
      'signupMode', 'community_self_serve',
      'audit', COALESCE(p_audit, '{}'::jsonb)
    ),
    p_joined_at
  )
  ON CONFLICT (tenant_id, user_id, relation, object_type, object_id) DO UPDATE
  SET
    portal_id = EXCLUDED.portal_id,
    source = EXCLUDED.source,
    metadata_json = EXCLUDED.metadata_json;

  INSERT INTO public.tenant_membership_audit_events (
    tenant_id,
    actor_user_id,
    subject_user_id,
    event_kind,
    after_role,
    metadata
  )
  VALUES (
    p_tenant_id,
    p_actor_user_id,
    p_user_id,
    'member_portal_access_granted',
    v_existing_role,
    jsonb_build_object(
      'source', 'accelerator_portal_app_community_self_serve',
      'portalId', p_portal_id,
      'releaseId', p_release_id,
      'appId', p_app_id,
      'relation', p_required_relation,
      'objectType', p_required_object_type,
      'objectId', p_portal_id::text,
      'signupMode', 'community_self_serve',
      'audit', COALESCE(p_audit, '{}'::jsonb)
    )
  );

  RETURN jsonb_build_object(
    'membershipInserted', v_inserted,
    'portalRelationshipGranted', true,
    'role', v_existing_role::text
  );
END;
$$;

REVOKE ALL ON FUNCTION public.activate_accelerator_community_self_serve_access(
  UUID,
  UUID,
  TIMESTAMPTZ,
  UUID,
  TEXT,
  TEXT,
  UUID,
  TEXT,
  TEXT,
  JSONB
) FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT EXECUTE ON FUNCTION public.activate_accelerator_community_self_serve_access(
      UUID,
      UUID,
      TIMESTAMPTZ,
      UUID,
      TEXT,
      TEXT,
      UUID,
      TEXT,
      TEXT,
      JSONB
    ) TO service_role;
  END IF;
END;
$$;
