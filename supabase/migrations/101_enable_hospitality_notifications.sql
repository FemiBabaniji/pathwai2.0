-- Backfill hospitality lifecycle notifications for hospitality tenants.
--
-- We only set the flag when it is absent so explicit tenant-level opt-outs stay
-- respected.

UPDATE public.tenants
SET settings = jsonb_set(
  COALESCE(settings, '{}'::jsonb),
  '{notifications,hospitalityLifecycle,enabled}',
  'true'::jsonb,
  true
)
WHERE COALESCE(metadata->>'vertical', '') = 'hospitality'
  AND settings #> '{notifications,hospitalityLifecycle,enabled}' IS NULL;
