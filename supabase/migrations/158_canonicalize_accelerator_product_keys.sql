UPDATE public.tenants
SET settings = jsonb_set(
  jsonb_set(
    jsonb_set(
      COALESCE(settings, '{}'::jsonb),
      '{accelerator,product,overrides,shellPresetKey}',
      to_jsonb(
        CASE COALESCE(settings#>>'{accelerator,product,overrides,shellPresetKey}', '')
          WHEN 'bfn_networking_shell' THEN 'accelerator_editorial_shell'
          ELSE settings#>>'{accelerator,product,overrides,shellPresetKey}'
        END
      ),
      true
    ),
    '{accelerator,product,overrides,themePresetKey}',
    to_jsonb(
      CASE COALESCE(settings#>>'{accelerator,product,overrides,themePresetKey}', '')
        WHEN 'bfn_editorial' THEN 'accelerator_editorial'
        ELSE settings#>>'{accelerator,product,overrides,themePresetKey}'
      END
    ),
    true
  ),
  '{accelerator,product,overrides,widgetSetKey}',
  to_jsonb(
    CASE COALESCE(settings#>>'{accelerator,product,overrides,widgetSetKey}', '')
      WHEN 'bfn_founder_portfolio_v2' THEN 'accelerator_founder_portfolio_editorial_v1'
      WHEN 'cantova_founder_portfolio_v1' THEN 'immigration_workspace_founder_portfolio_v1'
      ELSE settings#>>'{accelerator,product,overrides,widgetSetKey}'
    END
  ),
  true
)
WHERE COALESCE(settings#>>'{accelerator,product,overrides,shellPresetKey}', '') = 'bfn_networking_shell'
  OR COALESCE(settings#>>'{accelerator,product,overrides,themePresetKey}', '') = 'bfn_editorial'
  OR COALESCE(settings#>>'{accelerator,product,overrides,widgetSetKey}', '') IN ('bfn_founder_portfolio_v2', 'cantova_founder_portfolio_v1');

UPDATE public.tenants
SET metadata = jsonb_set(
  jsonb_set(
    jsonb_set(
      COALESCE(metadata, '{}'::jsonb),
      '{accelerator,product,overrides,shellPresetKey}',
      to_jsonb(
        CASE COALESCE(metadata#>>'{accelerator,product,overrides,shellPresetKey}', '')
          WHEN 'bfn_networking_shell' THEN 'accelerator_editorial_shell'
          ELSE metadata#>>'{accelerator,product,overrides,shellPresetKey}'
        END
      ),
      true
    ),
    '{accelerator,product,overrides,themePresetKey}',
    to_jsonb(
      CASE COALESCE(metadata#>>'{accelerator,product,overrides,themePresetKey}', '')
        WHEN 'bfn_editorial' THEN 'accelerator_editorial'
        ELSE metadata#>>'{accelerator,product,overrides,themePresetKey}'
      END
    ),
    true
  ),
  '{accelerator,product,overrides,widgetSetKey}',
  to_jsonb(
    CASE COALESCE(metadata#>>'{accelerator,product,overrides,widgetSetKey}', '')
      WHEN 'bfn_founder_portfolio_v2' THEN 'accelerator_founder_portfolio_editorial_v1'
      WHEN 'cantova_founder_portfolio_v1' THEN 'immigration_workspace_founder_portfolio_v1'
      ELSE metadata#>>'{accelerator,product,overrides,widgetSetKey}'
    END
  ),
  true
)
WHERE COALESCE(metadata#>>'{accelerator,product,overrides,shellPresetKey}', '') = 'bfn_networking_shell'
  OR COALESCE(metadata#>>'{accelerator,product,overrides,themePresetKey}', '') = 'bfn_editorial'
  OR COALESCE(metadata#>>'{accelerator,product,overrides,widgetSetKey}', '') IN ('bfn_founder_portfolio_v2', 'cantova_founder_portfolio_v1');
