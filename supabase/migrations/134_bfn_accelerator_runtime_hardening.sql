-- ============================================================================
-- 134: BFN accelerator runtime hardening
-- ============================================================================
-- Makes BFN host-style/public behavior explicit in tenant product config and
-- backfills the typed directory access policy for accelerator tenants.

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
        (
          coalesce(metadata->'accelerator'->'product', '{}'::jsonb)
          || jsonb_build_object(
            'presetKey',
            'bfn_networking',
            'overrides',
            (
              coalesce(metadata->'accelerator'->'product'->'overrides', '{}'::jsonb)
              || jsonb_build_object(
                'shellPresetKey',
                'bfn_networking_shell',
                'publicRouteStyle',
                'default_host',
                'directoryAccessPolicy',
                'member_or_portal_holder',
                'brandName',
                'BFN Incubator UofT'
              )
            )
          )
        )
      )
    )
  )
),
settings = (
  coalesce(settings, '{}'::jsonb)
  || jsonb_build_object(
    'accelerator',
    (
      coalesce(settings->'accelerator', '{}'::jsonb)
      || jsonb_build_object(
        'product',
        (
          coalesce(settings->'accelerator'->'product', '{}'::jsonb)
          || jsonb_build_object(
            'presetKey',
            'bfn_networking',
            'overrides',
            (
              coalesce(settings->'accelerator'->'product'->'overrides', '{}'::jsonb)
              || jsonb_build_object(
                'shellPresetKey',
                'bfn_networking_shell',
                'publicRouteStyle',
                'default_host',
                'directoryAccessPolicy',
                'member_or_portal_holder',
                'brandName',
                'BFN Incubator UofT'
              )
            )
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
    coalesce(metadata->>'vertical', 'accelerator'),
    'accelerator',
    (
      coalesce(metadata->'accelerator', '{}'::jsonb)
      || jsonb_build_object(
        'product',
        jsonb_build_object(
          'presetKey',
          coalesce(metadata->'accelerator'->'product'->>'presetKey', 'generic_accelerator'),
          'overrides',
          jsonb_build_object(
            'publicRouteStyle',
            coalesce(metadata->'accelerator'->'product'->'overrides'->>'publicRouteStyle', 'tenant_slug'),
            'directoryAccessPolicy',
            coalesce(metadata->'accelerator'->'product'->'overrides'->>'directoryAccessPolicy', 'tenant_members_only')
          )
          || (coalesce(metadata->'accelerator'->'product'->'overrides', '{}'::jsonb) - 'publicRouteStyle' - 'directoryAccessPolicy')
        )
      )
    )
  )
),
settings = (
  coalesce(settings, '{}'::jsonb)
  || jsonb_build_object(
    'accelerator',
    (
      coalesce(settings->'accelerator', '{}'::jsonb)
      || jsonb_build_object(
        'product',
        jsonb_build_object(
          'presetKey',
          coalesce(settings->'accelerator'->'product'->>'presetKey', metadata->'accelerator'->'product'->>'presetKey', 'generic_accelerator'),
          'overrides',
          jsonb_build_object(
            'publicRouteStyle',
            coalesce(settings->'accelerator'->'product'->'overrides'->>'publicRouteStyle', metadata->'accelerator'->'product'->'overrides'->>'publicRouteStyle', 'tenant_slug'),
            'directoryAccessPolicy',
            coalesce(settings->'accelerator'->'product'->'overrides'->>'directoryAccessPolicy', metadata->'accelerator'->'product'->'overrides'->>'directoryAccessPolicy', 'tenant_members_only')
          )
          || (coalesce(settings->'accelerator'->'product'->'overrides', '{}'::jsonb) - 'publicRouteStyle' - 'directoryAccessPolicy')
        )
      )
    )
  )
)
WHERE coalesce(metadata->>'vertical', '') = 'accelerator'
  AND slug <> 'bfn-uoft';
