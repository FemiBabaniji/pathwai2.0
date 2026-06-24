-- ============================================================================
-- 125: Accelerator tenant productization config
-- ============================================================================
-- Backfills explicit accelerator product configuration so BFN becomes a named
-- preset and other accelerator tenants resolve through the same product layer.

UPDATE public.tenants
SET metadata = (
  coalesce(metadata, '{}'::jsonb)
  || jsonb_build_object(
    'vertical',
    'accelerator',
    'accelerator',
    (
      coalesce(metadata->'accelerator', '{}'::jsonb)
      || jsonb_build_object(
        'product',
        jsonb_build_object(
          'presetKey',
          'bfn_networking',
          'overrides',
          jsonb_build_object(
            'publicRouteStyle',
            'default_host',
            'brandName',
            'BFN Incubator UofT'
          )
        )
      )
    )
  )
)
WHERE slug = 'bfn-uoft';

UPDATE public.tenants
SET metadata = (
  coalesce(metadata, '{}'::jsonb)
  || jsonb_build_object(
    'vertical',
    'accelerator',
    'accelerator',
    (
      coalesce(metadata->'accelerator', '{}'::jsonb)
      || jsonb_build_object(
        'product',
        coalesce(
          metadata->'accelerator'->'product',
          jsonb_build_object(
            'presetKey',
            'generic_accelerator',
            'overrides',
            jsonb_build_object(
              'publicRouteStyle',
              'tenant_slug'
            )
          )
        )
      )
    )
  )
)
WHERE coalesce(metadata->>'vertical', '') = 'accelerator'
  AND slug <> 'bfn-uoft';
