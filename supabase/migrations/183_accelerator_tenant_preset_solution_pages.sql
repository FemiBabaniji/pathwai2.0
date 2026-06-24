-- ============================================================================
-- 183: Accelerator tenant preset solution pages
-- ============================================================================
-- Keeps database-backed preset rows aligned with the code presets after the
-- Solutions workspace and smart intake pages became first-class workspace pages.

UPDATE public.accelerator_tenant_preset_registry
SET
  enabled_pages = ARRAY[
    'directory',
    'solutions',
    'fleet',
    'requests',
    'results',
    'campaigns',
    'questionnaires',
    'records',
    'ask',
    'rollout',
    'settings'
  ]::TEXT[],
  updated_at = now()
WHERE key IN ('bfn_networking', 'generic_accelerator');

UPDATE public.accelerator_tenant_preset_registry
SET
  enabled_pages = ARRAY[
    'directory',
    'solutions',
    'fleet',
    'requests',
    'results',
    'questionnaires',
    'smartIntakes',
    'ask',
    'rollout',
    'settings'
  ]::TEXT[],
  updated_at = now()
WHERE key = 'immigration_workspace_accelerator_v1';
