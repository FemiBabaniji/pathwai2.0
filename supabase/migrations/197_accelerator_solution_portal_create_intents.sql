-- Durable idempotency records for Super Admin solution publish portal creation.

CREATE TABLE IF NOT EXISTS public.accelerator_solution_portal_create_intents (
  intent_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  solution_id TEXT NOT NULL,
  solution_slug TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  portal_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  portal_name TEXT NOT NULL,
  portal_slug TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('creating', 'created', 'failed')),
  error_message TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, solution_id),
  UNIQUE (tenant_id, solution_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS accelerator_solution_portal_create_intents_portal_idx
  ON public.accelerator_solution_portal_create_intents (tenant_id, portal_id)
  WHERE portal_id IS NOT NULL;

ALTER TABLE public.accelerator_solution_portal_create_intents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_solution_portal_create_intents_select_access
  ON public.accelerator_solution_portal_create_intents;

DROP POLICY IF EXISTS accelerator_solution_portal_create_intents_write_access
  ON public.accelerator_solution_portal_create_intents;

REVOKE ALL ON TABLE public.accelerator_solution_portal_create_intents FROM anon, authenticated;

COMMENT ON TABLE public.accelerator_solution_portal_create_intents IS
  'Super Admin control-plane idempotency state. Access is service-role only; tenant-scoped clients must not read or mutate portal create intents.';
