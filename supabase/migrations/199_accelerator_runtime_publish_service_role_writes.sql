-- Runtime publish state is produced only by service-role Temporal activities.
-- Tenant-scoped clients may read their runtime state, but must not mutate rows
-- that public generated portals trust as published.

DROP POLICY IF EXISTS accelerator_portal_instances_write_access
  ON public.accelerator_portal_instances;
DROP POLICY IF EXISTS accelerator_release_graph_write_access
  ON public.accelerator_release_graph;
DROP POLICY IF EXISTS accelerator_runtime_state_transitions_write_access
  ON public.accelerator_runtime_state_transitions;
DROP POLICY IF EXISTS accelerator_projection_outbox_write_access
  ON public.accelerator_projection_outbox;

REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_portal_instances FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_release_graph FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_runtime_state_transitions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.accelerator_projection_outbox FROM anon, authenticated;

COMMENT ON TABLE public.accelerator_portal_instances IS
  'Service-role-written generated portal runtime state. Tenant roles have read access only; publish writes must come through signed Super Admin Temporal provisioning.';
COMMENT ON TABLE public.accelerator_release_graph IS
  'Service-role-written generated portal release graph. Tenant roles have read access only; publish writes must come through signed Super Admin Temporal provisioning.';
COMMENT ON TABLE public.accelerator_runtime_state_transitions IS
  'Service-role-written runtime transition ledger. Tenant roles have read access only; writes must come from trusted runtime workers.';
COMMENT ON TABLE public.accelerator_projection_outbox IS
  'Service-role-written projection outbox. Tenant roles have read access only; writes must come from trusted runtime workers.';
