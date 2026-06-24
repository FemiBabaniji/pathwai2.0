-- 213: Accelerator platform operation primitive runtime state
-- Durable state for the first callable platform-operation primitives. Contracts can be
-- advertised separately, but callable tools must write through these tables.

CREATE TABLE IF NOT EXISTS public.accelerator_platform_operation_receipts (
  receipt_id TEXT PRIMARY KEY,
  primitive_id TEXT NOT NULL,
  run_id UUID NOT NULL REFERENCES public.accelerator_primitive_runs(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id TEXT,
  actor_id TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  input_hash TEXT NOT NULL,
  output_json JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS accelerator_platform_operation_receipts_tenant_idx
  ON public.accelerator_platform_operation_receipts (tenant_id, portal_id, primitive_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_external_object_binding_intents (
  binding_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id TEXT,
  run_id UUID NOT NULL REFERENCES public.accelerator_primitive_runs(id) ON DELETE CASCADE,
  source_event_id TEXT NOT NULL,
  object_id TEXT NOT NULL,
  object_class TEXT NOT NULL,
  external_system_id TEXT NOT NULL,
  external_object_id TEXT NOT NULL,
  authority_rule_set_id TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('bound')),
  bound_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, external_system_id, external_object_id, object_class)
);

CREATE TABLE IF NOT EXISTS public.accelerator_review_items (
  review_item_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id TEXT,
  run_id UUID NOT NULL REFERENCES public.accelerator_primitive_runs(id) ON DELETE CASCADE,
  managed_object_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  requested_by TEXT NOT NULL,
  evidence_refs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('open', 'approved', 'rejected', 'changes_requested')),
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accelerator_review_items_tenant_status_idx
  ON public.accelerator_review_items (tenant_id, portal_id, status, opened_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_review_decisions (
  review_decision_id TEXT PRIMARY KEY,
  review_item_id TEXT NOT NULL REFERENCES public.accelerator_review_items(review_item_id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id TEXT,
  run_id UUID NOT NULL REFERENCES public.accelerator_primitive_runs(id) ON DELETE CASCADE,
  gate TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('approved', 'rejected', 'changes_requested')),
  decision TEXT NOT NULL CHECK (decision IN ('approve', 'reject', 'request_changes')),
  reviewer_id TEXT NOT NULL,
  notes TEXT,
  approved_output_ref TEXT,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accelerator_review_decisions_gate_idx
  ON public.accelerator_review_decisions (tenant_id, portal_id, gate, status, decided_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_consent_records (
  consent_record_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id TEXT,
  managed_object_id TEXT,
  gate TEXT NOT NULL DEFAULT 'consent_verified',
  status TEXT NOT NULL CHECK (status IN ('verified', 'revoked')),
  source_ref TEXT NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accelerator_consent_records_gate_idx
  ON public.accelerator_consent_records (tenant_id, portal_id, gate, status, verified_at DESC);

CREATE TABLE IF NOT EXISTS public.accelerator_automation_rules (
  rule_id TEXT PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  portal_id TEXT,
  run_id UUID NOT NULL REFERENCES public.accelerator_primitive_runs(id) ON DELETE CASCADE,
  trigger_key TEXT NOT NULL,
  action_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  policy_gates TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL CHECK (status IN ('bound', 'paused', 'archived')),
  bound_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accelerator_automation_rules_tenant_trigger_idx
  ON public.accelerator_automation_rules (tenant_id, portal_id, trigger_key, status);

ALTER TABLE public.accelerator_platform_operation_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_external_object_binding_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_review_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_review_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accelerator_automation_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS accelerator_platform_operation_receipts_select_access
  ON public.accelerator_platform_operation_receipts;
CREATE POLICY accelerator_platform_operation_receipts_select_access
  ON public.accelerator_platform_operation_receipts FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_external_object_binding_intents_select_access
  ON public.accelerator_external_object_binding_intents;
CREATE POLICY accelerator_external_object_binding_intents_select_access
  ON public.accelerator_external_object_binding_intents FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_review_items_select_access
  ON public.accelerator_review_items;
CREATE POLICY accelerator_review_items_select_access
  ON public.accelerator_review_items FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_review_decisions_select_access
  ON public.accelerator_review_decisions;
CREATE POLICY accelerator_review_decisions_select_access
  ON public.accelerator_review_decisions FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_consent_records_select_access
  ON public.accelerator_consent_records;
CREATE POLICY accelerator_consent_records_select_access
  ON public.accelerator_consent_records FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS accelerator_automation_rules_select_access
  ON public.accelerator_automation_rules;
CREATE POLICY accelerator_automation_rules_select_access
  ON public.accelerator_automation_rules FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));
