-- Raw app/runtime data that feeds generated portals and AI context must be
-- readable only through the exact published release and portal relationship
-- policy. Broad tenant membership is not sufficient for source/object rows.

CREATE INDEX IF NOT EXISTS accelerator_portal_instances_release_access_idx
  ON public.accelerator_portal_instances (tenant_id, portal_id, blueprint_release_id, runtime_state);

CREATE INDEX IF NOT EXISTS accelerator_portal_object_events_source_release_idx
  ON public.accelerator_portal_object_events (tenant_id, portal_id, source_event_id, object_id, release_id);

CREATE INDEX IF NOT EXISTS accelerator_object_projections_source_release_idx
  ON public.accelerator_object_projections (tenant_id, portal_id, source_event_id, object_id, release_id);

CREATE INDEX IF NOT EXISTS accelerator_projection_outbox_source_release_idx
  ON public.accelerator_projection_outbox (tenant_id, portal_id, source_event_id, object_id, release_id);

CREATE INDEX IF NOT EXISTS accelerator_runtime_state_transitions_source_release_idx
  ON public.accelerator_runtime_state_transitions (tenant_id, portal_id, source_event_id, object_id, release_id);

CREATE OR REPLACE FUNCTION public.accelerator_user_can_read_portal_release(
  target_tenant_id UUID,
  target_portal_id UUID,
  target_release_id TEXT
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  policy JSONB;
  required_relation TEXT;
  required_object_type TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  IF public.is_platform_admin() THEN
    RETURN true;
  END IF;

  SELECT access_policy_json
    INTO policy
    FROM public.accelerator_portal_instances
   WHERE tenant_id = target_tenant_id
     AND portal_id = target_portal_id
     AND blueprint_release_id = target_release_id
     AND runtime_state = 'published'
   LIMIT 1;

  IF policy IS NULL THEN
    RETURN false;
  END IF;

  IF (policy ->> 'allowTenantAdmins') = 'true'
    AND public.user_has_tenant_role(target_tenant_id, ARRAY['owner', 'admin', 'editor'])
  THEN
    RETURN true;
  END IF;

  IF (policy ->> 'mode') = 'selected_users'
    AND NOT EXISTS (
      SELECT 1
        FROM jsonb_array_elements_text(COALESCE(policy -> 'selectedUserIds', '[]'::jsonb)) selected_user(user_id)
       WHERE selected_user.user_id = auth.uid()::text
    )
  THEN
    RETURN false;
  END IF;

  required_relation := COALESCE(policy #>> '{requiredRelationship,relation}', 'can_read');
  required_object_type := COALESCE(policy #>> '{requiredRelationship,objectType}', 'portal_object');

  RETURN EXISTS (
    SELECT 1
      FROM public.tenant_relationship_tuples relationship
     WHERE relationship.tenant_id = target_tenant_id
       AND relationship.user_id = auth.uid()
       AND relationship.portal_id = target_portal_id
       AND relationship.object_type = required_object_type
       AND relationship.object_id = target_portal_id::text
       AND (
         (required_relation = 'can_write' AND relationship.relation = 'can_write')
         OR (required_relation <> 'can_write' AND relationship.relation IN ('can_read', 'can_write'))
       )
       AND (relationship.expires_at IS NULL OR relationship.expires_at > now())
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.accelerator_user_can_read_portal_object(
  target_tenant_id UUID,
  target_portal_id UUID,
  target_object_id TEXT
) RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.is_platform_admin()
    OR EXISTS (
      SELECT 1
        FROM public.accelerator_portal_object_events event
       WHERE event.tenant_id = target_tenant_id
         AND event.portal_id = target_portal_id
         AND event.object_id = target_object_id
         AND public.accelerator_user_can_read_portal_release(event.tenant_id, event.portal_id, event.release_id)
    )
    OR EXISTS (
      SELECT 1
        FROM public.accelerator_object_projections projection
       WHERE projection.tenant_id = target_tenant_id
         AND projection.portal_id = target_portal_id
         AND projection.object_id = target_object_id
         AND public.accelerator_user_can_read_portal_release(projection.tenant_id, projection.portal_id, projection.release_id)
    );
$$;

CREATE OR REPLACE FUNCTION public.accelerator_user_can_read_portal_source_event(
  target_tenant_id UUID,
  target_portal_id UUID,
  target_source_event_id TEXT
) RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT public.is_platform_admin()
    OR EXISTS (
      SELECT 1
        FROM public.accelerator_portal_object_events event
       WHERE event.tenant_id = target_tenant_id
         AND event.portal_id = target_portal_id
         AND event.source_event_id = target_source_event_id
         AND public.accelerator_user_can_read_portal_release(event.tenant_id, event.portal_id, event.release_id)
    )
    OR EXISTS (
      SELECT 1
        FROM public.accelerator_object_projections projection
       WHERE projection.tenant_id = target_tenant_id
         AND projection.portal_id = target_portal_id
         AND projection.source_event_id = target_source_event_id
         AND public.accelerator_user_can_read_portal_release(projection.tenant_id, projection.portal_id, projection.release_id)
    )
    OR EXISTS (
      SELECT 1
        FROM public.accelerator_projection_outbox outbox
       WHERE outbox.tenant_id = target_tenant_id
         AND outbox.portal_id = target_portal_id
         AND outbox.source_event_id = target_source_event_id
         AND public.accelerator_user_can_read_portal_release(outbox.tenant_id, outbox.portal_id, outbox.release_id)
    )
    OR EXISTS (
      SELECT 1
        FROM public.accelerator_runtime_state_transitions transition
       WHERE transition.tenant_id = target_tenant_id
         AND transition.portal_id = target_portal_id
         AND transition.source_event_id = target_source_event_id
         AND public.accelerator_user_can_read_portal_release(transition.tenant_id, transition.portal_id, transition.release_id)
    );
$$;

REVOKE ALL ON FUNCTION public.accelerator_user_can_read_portal_release(UUID, UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accelerator_user_can_read_portal_object(UUID, UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accelerator_user_can_read_portal_source_event(UUID, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accelerator_user_can_read_portal_release(UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accelerator_user_can_read_portal_object(UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accelerator_user_can_read_portal_source_event(UUID, UUID, TEXT) TO authenticated;

DROP POLICY IF EXISTS accelerator_portal_instances_select_access ON public.accelerator_portal_instances;
CREATE POLICY accelerator_portal_instances_select_access
  ON public.accelerator_portal_instances FOR SELECT
  USING (public.accelerator_user_can_read_portal_release(tenant_id, portal_id, blueprint_release_id));

DROP POLICY IF EXISTS accelerator_solution_releases_select_access ON public.accelerator_solution_releases;
CREATE POLICY accelerator_solution_releases_select_access
  ON public.accelerator_solution_releases FOR SELECT
  USING (public.accelerator_user_can_read_portal_release(tenant_id, portal_id, id));

DROP POLICY IF EXISTS accelerator_solution_connector_bindings_select_access ON public.accelerator_solution_connector_bindings;
CREATE POLICY accelerator_solution_connector_bindings_select_access
  ON public.accelerator_solution_connector_bindings FOR SELECT
  USING (public.is_platform_admin());

DROP POLICY IF EXISTS accelerator_source_events_select_access ON public.accelerator_source_events;
CREATE POLICY accelerator_source_events_select_access
  ON public.accelerator_source_events FOR SELECT
  USING (public.accelerator_user_can_read_portal_source_event(tenant_id, portal_id, source_event_id));

DROP POLICY IF EXISTS accelerator_portal_objects_select_access ON public.accelerator_portal_objects;
CREATE POLICY accelerator_portal_objects_select_access
  ON public.accelerator_portal_objects FOR SELECT
  USING (public.accelerator_user_can_read_portal_object(tenant_id, portal_id, object_id));

DROP POLICY IF EXISTS accelerator_portal_object_events_select_access ON public.accelerator_portal_object_events;
CREATE POLICY accelerator_portal_object_events_select_access
  ON public.accelerator_portal_object_events FOR SELECT
  USING (public.accelerator_user_can_read_portal_release(tenant_id, portal_id, release_id));

DROP POLICY IF EXISTS accelerator_object_projections_select_access ON public.accelerator_object_projections;
CREATE POLICY accelerator_object_projections_select_access
  ON public.accelerator_object_projections FOR SELECT
  USING (public.accelerator_user_can_read_portal_release(tenant_id, portal_id, release_id));

DROP POLICY IF EXISTS accelerator_release_graph_select_access ON public.accelerator_release_graph;
CREATE POLICY accelerator_release_graph_select_access
  ON public.accelerator_release_graph FOR SELECT
  USING (public.accelerator_user_can_read_portal_release(tenant_id, portal_id, release_id));

DROP POLICY IF EXISTS accelerator_runtime_state_transitions_select_access ON public.accelerator_runtime_state_transitions;
CREATE POLICY accelerator_runtime_state_transitions_select_access
  ON public.accelerator_runtime_state_transitions FOR SELECT
  USING (public.accelerator_user_can_read_portal_release(tenant_id, portal_id, release_id));

DROP POLICY IF EXISTS accelerator_projection_outbox_select_access ON public.accelerator_projection_outbox;
CREATE POLICY accelerator_projection_outbox_select_access
  ON public.accelerator_projection_outbox FOR SELECT
  USING (public.accelerator_user_can_read_portal_release(tenant_id, portal_id, release_id));

DROP POLICY IF EXISTS accelerator_solution_releases_write_access ON public.accelerator_solution_releases;
DROP POLICY IF EXISTS accelerator_solution_connector_bindings_write_access ON public.accelerator_solution_connector_bindings;
DROP POLICY IF EXISTS accelerator_source_events_write_access ON public.accelerator_source_events;
DROP POLICY IF EXISTS accelerator_portal_objects_write_access ON public.accelerator_portal_objects;
DROP POLICY IF EXISTS accelerator_portal_object_events_write_access ON public.accelerator_portal_object_events;
DROP POLICY IF EXISTS accelerator_object_projections_write_access ON public.accelerator_object_projections;

REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_solution_releases FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_solution_connector_bindings FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_source_events FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_portal_objects FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_portal_object_events FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_object_projections FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_portal_instances FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_release_graph FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_runtime_state_transitions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_projection_outbox FROM anon, authenticated;

DROP VIEW IF EXISTS public.accelerator_runtime_snapshots;
CREATE VIEW public.accelerator_runtime_snapshots
WITH (security_invoker = true)
AS
SELECT
  instances.tenant_id,
  instances.portal_id,
  instances.blueprint_release_id AS release_id,
  instances.portal_instance_id,
  instances.runtime_state,
  instances.access_mode,
  instances.selected_user_count,
  instances.app_runtime_json,
  graphs.release_graph_id,
  graphs.nodes_json AS release_graph_nodes,
  COALESCE(transition_counts.transition_count, 0) AS transition_count,
  COALESCE(object_counts.object_count, 0) AS object_count,
  COALESCE(projection_counts.projection_count, 0) AS projection_count,
  instances.updated_at
FROM public.accelerator_portal_instances instances
LEFT JOIN public.accelerator_release_graph graphs
  ON graphs.tenant_id = instances.tenant_id
  AND graphs.portal_id = instances.portal_id
  AND graphs.release_id = instances.blueprint_release_id
LEFT JOIN LATERAL (
  SELECT count(*)::INTEGER AS transition_count
  FROM public.accelerator_runtime_state_transitions transitions
  WHERE transitions.tenant_id = instances.tenant_id
    AND transitions.portal_id = instances.portal_id
    AND transitions.release_id = instances.blueprint_release_id
) transition_counts ON true
LEFT JOIN LATERAL (
  SELECT count(*)::INTEGER AS object_count
  FROM public.accelerator_portal_objects objects
  WHERE objects.tenant_id = instances.tenant_id
    AND objects.portal_id = instances.portal_id
) object_counts ON true
LEFT JOIN LATERAL (
  SELECT count(*)::INTEGER AS projection_count
  FROM public.accelerator_object_projections projections
  WHERE projections.tenant_id = instances.tenant_id
    AND projections.portal_id = instances.portal_id
    AND projections.release_id = instances.blueprint_release_id
) projection_counts ON true;

REVOKE ALL ON TABLE public.accelerator_runtime_snapshots FROM anon;
GRANT SELECT ON TABLE public.accelerator_runtime_snapshots TO authenticated;
