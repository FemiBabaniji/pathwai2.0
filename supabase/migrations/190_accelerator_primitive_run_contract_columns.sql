-- Repair primitive runtime contract columns on linked environments where
-- migration 177 was recorded before the run-store metadata columns existed.

ALTER TABLE public.accelerator_primitive_runs
  ADD COLUMN IF NOT EXISTS cache_tags TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS resource_handles JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS policy_decision JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS observability_context JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}';

NOTIFY pgrst, 'reload schema';
