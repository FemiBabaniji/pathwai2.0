-- Persist connector readiness for MiPad and future Accelerator solution builds.
-- Production connector checks must be database-backed so fixture readiness and
-- operator credential readiness cannot drift between runtime code and storage.

ALTER TABLE public.accelerator_solution_connector_bindings
  ADD COLUMN IF NOT EXISTS readiness_json JSONB NOT NULL DEFAULT '{}'::jsonb;
