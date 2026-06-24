-- Durable metric contracts for Accelerator solution releases.
-- The Solutions builder writes these before publish. Temporal updates the same
-- records through write_metric_snapshot during instantiation and run events.

CREATE TABLE IF NOT EXISTS public.solution_metric_contracts (
  contract_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  solution_design_session_id TEXT REFERENCES public.accelerator_solution_design_sessions(solution_design_session_id) ON DELETE CASCADE,
  solution_id TEXT NOT NULL,
  solution_slug TEXT NOT NULL,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  release_id TEXT REFERENCES public.accelerator_solution_releases(id) ON DELETE SET NULL,
  metric_key TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  operator TEXT NOT NULL CHECK (operator IN ('gte', 'lte')),
  threshold TEXT NOT NULL CHECK (threshold ~ '^([1-9][0-9]*|0)(\.[0-9]+)?(%|ms|s|m|h|d)$'),
  primitive TEXT NOT NULL CHECK (primitive = 'accelerator.solution.define_metrics'),
  writes_to TEXT NOT NULL CHECK (writes_to = 'solution_metric_contracts'),
  temporal_workflow TEXT NOT NULL CHECK (temporal_workflow = 'accelerator.workflow.source_event_ingestion'),
  activity_name TEXT NOT NULL CHECK (activity_name = 'write_metric_snapshot'),
  evaluated_by TEXT NOT NULL,
  required_for_publish BOOLEAN NOT NULL DEFAULT true,
  record_state TEXT NOT NULL DEFAULT 'persisted' CHECK (record_state IN ('persisted', 'proposed')),
  last_status TEXT CHECK (last_status IN ('passed', 'failed', 'not_evaluated')),
  last_evaluated_at TIMESTAMPTZ,
  last_evaluation_json JSONB,
  contract_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, solution_id, metric_key),
  CHECK (length(trim(metric_key)) > 0),
  CHECK (length(trim(title)) > 0)
);

CREATE INDEX IF NOT EXISTS solution_metric_contracts_solution_idx
  ON public.solution_metric_contracts (tenant_id, solution_id, metric_key);

CREATE INDEX IF NOT EXISTS solution_metric_contracts_portal_release_idx
  ON public.solution_metric_contracts (tenant_id, portal_id, release_id)
  WHERE portal_id IS NOT NULL;

ALTER TABLE public.solution_metric_contracts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS solution_metric_contracts_select_access
  ON public.solution_metric_contracts;
CREATE POLICY solution_metric_contracts_select_access
  ON public.solution_metric_contracts FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS solution_metric_contracts_write_access
  ON public.solution_metric_contracts;
CREATE POLICY solution_metric_contracts_write_access
  ON public.solution_metric_contracts FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));
