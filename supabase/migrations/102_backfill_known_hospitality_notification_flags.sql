-- Ensure the known Hospitality Brand tenants have explicit lifecycle
-- notification enablement in settings.

UPDATE public.tenants
SET settings = jsonb_set(
  COALESCE(settings, '{}'::jsonb),
  '{notifications,hospitalityLifecycle,enabled}',
  'true'::jsonb,
  true
)
WHERE slug IN ('hospitality-brand', 'thehospitalitybrand');
