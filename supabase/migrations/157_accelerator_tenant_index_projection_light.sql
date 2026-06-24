-- ============================================================================
-- 157: Lightweight accelerator tenant index projections
-- ============================================================================
-- The full tenant index projection can include raw founder data packs that are
-- unnecessary for browse-only directory and shell paths. Persist a stripped
-- projection alongside the full one so lightweight consumers avoid parsing that
-- heavier JSON payload on every request.

ALTER TABLE public.accelerator_tenant_index_projections
  ADD COLUMN IF NOT EXISTS projection_json_light JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(projection_json_light) = 'object');

UPDATE public.accelerator_tenant_index_projections
SET projection_json_light = jsonb_set(
  projection_json,
  '{records}',
  COALESCE((
    SELECT jsonb_agg(record - 'rawDataPack')
    FROM jsonb_array_elements(COALESCE(projection_json->'records', '[]'::jsonb)) AS record
  ), '[]'::jsonb)
)
WHERE projection_json IS NOT NULL
  AND (
    projection_json_light = '{}'::jsonb
    OR projection_json_light IS NULL
  );
