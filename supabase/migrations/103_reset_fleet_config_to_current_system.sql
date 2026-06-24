-- 103: Reset fleet configure storage to the current explicit-key system only.
-- This is intentionally destructive for legacy fleet configure storage.
-- It preserves current live values by decomposing legacy current rows into the
-- explicit ownership keys, then deletes the legacy blob rows and any legacy
-- audit/history traces so the database contains only the current system.

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.stage_order',
  value_json -> 'stageOrder',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'stageOrder') = 'array'
  AND jsonb_array_length(value_json -> 'stageOrder') > 0
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.stage_labels',
  value_json -> 'stageLabels',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'stageLabels') = 'object'
  AND (value_json -> 'stageLabels') <> '{}'::jsonb
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.stage_guidance',
  value_json -> 'stageGuidance',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'stageGuidance') = 'object'
  AND (value_json -> 'stageGuidance') <> '{}'::jsonb
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.stage_gate_proofs',
  value_json -> 'stageGateProofs',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'stageGateProofs') = 'object'
  AND (value_json -> 'stageGateProofs') <> '{}'::jsonb
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.document_library',
  value_json -> 'documentLibrary',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'documentLibrary') = 'object'
  AND (value_json -> 'documentLibrary') <> '{}'::jsonb
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.gate_requirements',
  value_json -> 'gateRequirements',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'gateRequirements') = 'object'
  AND (value_json -> 'gateRequirements') <> '{}'::jsonb
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.next_steps',
  value_json -> 'nextSteps',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'nextSteps') = 'object'
  AND (value_json -> 'nextSteps') <> '{}'::jsonb
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.response_sla_hours',
  value_json -> 'responseSlaHours',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'responseSlaHours') = 'number'
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.default_owner_label',
  to_jsonb(value_json ->> 'defaultOwnerLabel'),
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'defaultOwnerLabel') = 'string'
  AND length(trim(COALESCE(value_json ->> 'defaultOwnerLabel', ''))) > 0
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.auto_advance_on_gate_met',
  value_json -> 'autoAdvanceOnGateMet',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'autoAdvanceOnGateMet') = 'boolean'
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.idle_threshold_days',
  value_json -> 'idleThresholdDays',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'idleThresholdDays') = 'number'
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.qualification_ai',
  value_json -> 'qualificationAi',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'qualificationAi') = 'object'
  AND (value_json -> 'qualificationAi') <> '{}'::jsonb
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.commercial_documents',
  value_json -> 'commercialDocuments',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'commercialDocuments') = 'object'
  AND (value_json -> 'commercialDocuments') <> '{}'::jsonb
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

WITH legacy_rows AS (
  SELECT tenant_id, fleet_id, value_json, updated_by, updated_at
  FROM public.fleet_overrides
  WHERE ownership_key = 'field.fleet.surface_policy'
    AND jsonb_typeof(value_json) = 'object'
)
INSERT INTO public.fleet_overrides (
  tenant_id,
  fleet_id,
  ownership_key,
  value_json,
  updated_by,
  updated_at
)
SELECT
  tenant_id,
  fleet_id,
  'field.fleet.portal_engine',
  value_json -> 'portalEngine',
  updated_by,
  updated_at
FROM legacy_rows
WHERE jsonb_typeof(value_json -> 'portalEngine') = 'object'
  AND (value_json -> 'portalEngine') <> '{}'::jsonb
ON CONFLICT (tenant_id, fleet_id, ownership_key) DO NOTHING;

DELETE FROM public.fleet_overrides
WHERE ownership_key = 'field.fleet.surface_policy';

ALTER TABLE public.fleet_override_history DISABLE TRIGGER USER;
ALTER TABLE public.fleet_override_audit_events DISABLE TRIGGER USER;

DELETE FROM public.fleet_override_history
WHERE ownership_key = 'field.fleet.surface_policy';

DELETE FROM public.fleet_override_audit_events
WHERE diff_json @> '[{"ownershipKey":"field.fleet.surface_policy"}]'::jsonb;

ALTER TABLE public.fleet_override_audit_events ENABLE TRIGGER USER;
ALTER TABLE public.fleet_override_history ENABLE TRIGGER USER;
