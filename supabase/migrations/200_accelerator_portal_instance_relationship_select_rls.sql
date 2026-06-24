-- Tighten generated app runtime reads so direct authenticated SELECTs must
-- match the portal access policy instead of broad tenant membership alone.

CREATE INDEX IF NOT EXISTS tenant_relationship_tuples_user_portal_idx
  ON public.tenant_relationship_tuples (tenant_id, user_id, portal_id, object_type, object_id, relation);

DROP POLICY IF EXISTS accelerator_portal_instances_select_access ON public.accelerator_portal_instances;
CREATE POLICY accelerator_portal_instances_select_access
  ON public.accelerator_portal_instances FOR SELECT
  USING (
    (
      COALESCE((access_policy_json ->> 'allowTenantAdmins')::boolean, false)
      AND public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])
    )
    OR (
      runtime_state = 'published'
      AND EXISTS (
        SELECT 1
        FROM public.tenant_relationship_tuples relationship
        WHERE relationship.tenant_id = accelerator_portal_instances.tenant_id
          AND relationship.user_id = auth.uid()
          AND relationship.portal_id = accelerator_portal_instances.portal_id
          AND relationship.object_type = COALESCE(
            accelerator_portal_instances.access_policy_json #>> '{requiredRelationship,objectType}',
            'portal_object'
          )
          AND relationship.object_id = accelerator_portal_instances.portal_id::text
          AND (
            (
              COALESCE(
                accelerator_portal_instances.access_policy_json #>> '{requiredRelationship,relation}',
                'can_read'
              ) = 'can_read'
              AND relationship.relation IN ('can_read', 'can_write')
            )
            OR (
              accelerator_portal_instances.access_policy_json #>> '{requiredRelationship,relation}' = 'can_write'
              AND relationship.relation = 'can_write'
            )
          )
          AND (relationship.expires_at IS NULL OR relationship.expires_at > now())
      )
    )
  );

COMMENT ON POLICY accelerator_portal_instances_select_access
  ON public.accelerator_portal_instances IS
  'Generated portal runtime rows are readable through RLS only for policy-allowed tenant admins or users with a matching portal relationship tuple.';
