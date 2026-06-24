-- Harden connector publish readiness so tenant-authenticated clients cannot
-- self-attest durable production connectivity.

DROP POLICY IF EXISTS accelerator_solution_connector_bindings_write_access
  ON public.accelerator_solution_connector_bindings;

CREATE POLICY accelerator_solution_connector_bindings_write_access
  ON public.accelerator_solution_connector_bindings FOR ALL
  USING (false)
  WITH CHECK (false);
