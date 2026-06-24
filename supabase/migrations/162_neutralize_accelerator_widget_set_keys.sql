-- 162: Neutralize accelerator widget-set keys
-- Rewrites founder-specific widget-set identifiers to neutral portfolio keys
-- in tenant product config JSON and the preset registry.

UPDATE tenants
SET settings = jsonb_set(
  settings,
  '{accelerator,product,overrides,widgetSetKey}',
  to_jsonb(
    CASE settings#>>'{accelerator,product,overrides,widgetSetKey}'
      WHEN 'accelerator_founder_portfolio_editorial_v1' THEN 'accelerator_portfolio_editorial_v1'
      WHEN 'accelerator_founder_portfolio_v1' THEN 'accelerator_portfolio_v1'
      WHEN 'immigration_workspace_founder_portfolio_v1' THEN 'immigration_workspace_portfolio_v1'
      ELSE settings#>>'{accelerator,product,overrides,widgetSetKey}'
    END
  ),
  true
)
WHERE settings ? 'accelerator'
  AND COALESCE(settings#>>'{accelerator,product,overrides,widgetSetKey}', '') IN (
    'accelerator_founder_portfolio_editorial_v1',
    'accelerator_founder_portfolio_v1',
    'immigration_workspace_founder_portfolio_v1'
  );

UPDATE tenants
SET metadata = jsonb_set(
  metadata,
  '{accelerator,product,overrides,widgetSetKey}',
  to_jsonb(
    CASE metadata#>>'{accelerator,product,overrides,widgetSetKey}'
      WHEN 'accelerator_founder_portfolio_editorial_v1' THEN 'accelerator_portfolio_editorial_v1'
      WHEN 'accelerator_founder_portfolio_v1' THEN 'accelerator_portfolio_v1'
      WHEN 'immigration_workspace_founder_portfolio_v1' THEN 'immigration_workspace_portfolio_v1'
      ELSE metadata#>>'{accelerator,product,overrides,widgetSetKey}'
    END
  ),
  true
)
WHERE metadata ? 'accelerator'
  AND COALESCE(metadata#>>'{accelerator,product,overrides,widgetSetKey}', '') IN (
    'accelerator_founder_portfolio_editorial_v1',
    'accelerator_founder_portfolio_v1',
    'immigration_workspace_founder_portfolio_v1'
  );

UPDATE accelerator_tenant_preset_registry
SET widget_set_key = CASE widget_set_key
  WHEN 'accelerator_founder_portfolio_editorial_v1' THEN 'accelerator_portfolio_editorial_v1'
  WHEN 'accelerator_founder_portfolio_v1' THEN 'accelerator_portfolio_v1'
  WHEN 'immigration_workspace_founder_portfolio_v1' THEN 'immigration_workspace_portfolio_v1'
  ELSE widget_set_key
END
WHERE widget_set_key IN (
  'accelerator_founder_portfolio_editorial_v1',
  'accelerator_founder_portfolio_v1',
  'immigration_workspace_founder_portfolio_v1'
);
