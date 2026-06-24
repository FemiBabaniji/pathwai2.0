-- ============================================================================
-- 202: Atomic tenant invitation acceptance
-- ============================================================================
-- Accepting an invitation must be one database transaction: claim the pending
-- token, create the tenant membership, and emit the audit event together.
-- This prevents a losing concurrent accept request from leaving a membership
-- side effect behind after the invitation has already been consumed.
-- ----------------------------------------------------------------------------

CREATE UNIQUE INDEX IF NOT EXISTS tenant_invitations_token_hash_unique_idx
  ON public.tenant_invitations(token_hash);

CREATE OR REPLACE FUNCTION public.tenant_invitations_accept(
  p_token_hash TEXT,
  p_user_id UUID,
  p_user_email TEXT DEFAULT NULL,
  p_now TIMESTAMPTZ DEFAULT now()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invitation public.tenant_invitations%ROWTYPE;
  v_updated public.tenant_invitations%ROWTYPE;
  v_already_member BOOLEAN := false;
  v_inserted_count INTEGER := 0;
  v_redirect_href TEXT;
  v_redirect_match TEXT[];
  v_operator_portal_id TEXT;
  v_operator_release_id TEXT;
  v_operator_app_available BOOLEAN := false;
BEGIN
  SELECT *
  INTO v_invitation
  FROM public.tenant_invitations
  WHERE token_hash = p_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found';
  END IF;

  IF v_invitation.status = 'accepted' THEN
    RAISE EXCEPTION 'This invitation has already been accepted';
  END IF;

  IF v_invitation.status = 'revoked' THEN
    RAISE EXCEPTION 'This invitation has been revoked';
  END IF;

  IF v_invitation.status = 'expired' OR v_invitation.expires_at <= p_now THEN
    RAISE EXCEPTION 'This invitation has expired';
  END IF;

  IF p_user_email IS NOT NULL AND lower(trim(p_user_email)) <> lower(v_invitation.email) THEN
    RAISE EXCEPTION 'This invitation was sent to a different email address';
  END IF;

  IF v_invitation.metadata->>'invitationKind' = 'tenant_portal_app_operator_redirect' THEN
    IF v_invitation.role NOT IN ('admin', 'editor') THEN
      RAISE EXCEPTION 'Community app operator logins require admin or editor role.';
    END IF;

    v_redirect_href := v_invitation.metadata->>'redirectHref';
    v_redirect_match := regexp_match(coalesce(v_redirect_href, ''), '^/app/portal/([^/?#]+)[?]releaseId=([^&#]+)$');

    IF v_redirect_match IS NULL THEN
      RAISE EXCEPTION 'Operator app invitation redirect is invalid.';
    END IF;

    v_operator_portal_id := v_redirect_match[1];
    v_operator_release_id := v_redirect_match[2];

    SELECT EXISTS (
      SELECT 1
      FROM public.accelerator_portal_instances instance
      WHERE instance.tenant_id = v_invitation.tenant_id
        AND instance.portal_id::TEXT = v_operator_portal_id
        AND instance.blueprint_release_id = v_operator_release_id
        AND instance.runtime_state = 'published'
        AND instance.app_runtime_json->>'schema' = 'accelerator.tenant_portal_app_runtime'
        AND coalesce(instance.app_runtime_json->>'appId', '') <> ''
        AND instance.app_runtime_json->>'tenantId' = v_invitation.tenant_id::TEXT
        AND instance.app_runtime_json->>'blueprintReleaseId' = instance.blueprint_release_id
        AND instance.app_runtime_json->'hierarchy'->>'portalId' = instance.portal_id::TEXT
        AND instance.app_runtime_json->'login'->'accessPolicy'->>'mode' = 'tenant_members'
        AND instance.app_runtime_json->'login'->'accessPolicy'->>'allowTenantAdmins' = 'true'
    )
    INTO v_operator_app_available;

    IF NOT v_operator_app_available THEN
      RAISE EXCEPTION 'Community app login is no longer available. Ask an admin to send a fresh app login.';
    END IF;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.tenant_members
    WHERE tenant_id = v_invitation.tenant_id
      AND user_id = p_user_id
  )
  INTO v_already_member;

  IF NOT v_already_member THEN
    INSERT INTO public.tenant_members (
      tenant_id,
      user_id,
      role,
      invited_by,
      joined_at
    )
    VALUES (
      v_invitation.tenant_id,
      p_user_id,
      v_invitation.role,
      v_invitation.invited_by,
      p_now
    )
    ON CONFLICT (tenant_id, user_id) DO NOTHING;

    GET DIAGNOSTICS v_inserted_count = ROW_COUNT;
    v_already_member := v_inserted_count = 0;
  END IF;

  UPDATE public.tenant_invitations
  SET
    status = 'accepted',
    accepted_at = p_now,
    accepted_by = p_user_id
  WHERE id = v_invitation.id
  RETURNING *
  INTO v_updated;

  INSERT INTO public.tenant_membership_audit_events (
    tenant_id,
    actor_user_id,
    subject_user_id,
    subject_email,
    event_kind,
    after_role,
    metadata
  )
  VALUES (
    v_updated.tenant_id,
    p_user_id,
    p_user_id,
    v_updated.email,
    'invitation_accepted',
    v_updated.role,
    jsonb_build_object(
      'invitation_id', v_updated.id,
      'already_member', v_already_member
    )
  );

  RETURN jsonb_build_object(
    'already_member', v_already_member,
    'invitation', to_jsonb(v_updated)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.tenant_invitations_accept(TEXT, UUID, TEXT, TIMESTAMPTZ) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.tenant_invitations_accept(TEXT, UUID, TEXT, TIMESTAMPTZ) FROM anon;
REVOKE ALL ON FUNCTION public.tenant_invitations_accept(TEXT, UUID, TEXT, TIMESTAMPTZ) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.tenant_invitations_accept(TEXT, UUID, TEXT, TIMESTAMPTZ) TO service_role;
