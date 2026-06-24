UPDATE public.tenants
SET settings = (
  WITH current_value AS (
    SELECT COALESCE(settings, '{}'::jsonb) AS value
  ),
  preset_key_rewritten AS (
    SELECT CASE
      WHEN value#>>'{accelerator,product,presetKey}' = 'cantova_bfn_clone'
        THEN jsonb_set(
          value,
          '{accelerator,product,presetKey}',
          to_jsonb('immigration_workspace_accelerator_v1'::text),
          true
        )
      ELSE value
    END AS value
    FROM current_value
  ),
  widget_set_rewritten AS (
    SELECT CASE
      WHEN value#>>'{accelerator,product,overrides,widgetSetKey}' = 'cantova_founder_portfolio_v1'
        THEN jsonb_set(
          value,
          '{accelerator,product,overrides,widgetSetKey}',
          to_jsonb('immigration_workspace_founder_portfolio_v1'::text),
          true
        )
      ELSE value
    END AS value
    FROM preset_key_rewritten
  )
  SELECT CASE
    WHEN value#>>'{accelerator,product,overrides,terminologyProfileKey}' = 'cantova_immigration_bracketed_v1'
      THEN jsonb_set(
        value,
        '{accelerator,product,overrides,terminologyProfileKey}',
        to_jsonb('immigration_workspace_bracketed_v1'::text),
        true
      )
    ELSE value
  END
  FROM widget_set_rewritten
)
WHERE COALESCE(settings#>>'{accelerator,product,presetKey}', '') = 'cantova_bfn_clone'
  OR COALESCE(settings#>>'{accelerator,product,overrides,widgetSetKey}', '') = 'cantova_founder_portfolio_v1'
  OR COALESCE(settings#>>'{accelerator,product,overrides,terminologyProfileKey}', '') = 'cantova_immigration_bracketed_v1';

UPDATE public.tenants
SET metadata = (
  WITH current_value AS (
    SELECT COALESCE(metadata, '{}'::jsonb) AS value
  ),
  preset_key_rewritten AS (
    SELECT CASE
      WHEN value#>>'{accelerator,product,presetKey}' = 'cantova_bfn_clone'
        THEN jsonb_set(
          value,
          '{accelerator,product,presetKey}',
          to_jsonb('immigration_workspace_accelerator_v1'::text),
          true
        )
      ELSE value
    END AS value
    FROM current_value
  ),
  widget_set_rewritten AS (
    SELECT CASE
      WHEN value#>>'{accelerator,product,overrides,widgetSetKey}' = 'cantova_founder_portfolio_v1'
        THEN jsonb_set(
          value,
          '{accelerator,product,overrides,widgetSetKey}',
          to_jsonb('immigration_workspace_founder_portfolio_v1'::text),
          true
        )
      ELSE value
    END AS value
    FROM preset_key_rewritten
  )
  SELECT CASE
    WHEN value#>>'{accelerator,product,overrides,terminologyProfileKey}' = 'cantova_immigration_bracketed_v1'
      THEN jsonb_set(
        value,
        '{accelerator,product,overrides,terminologyProfileKey}',
        to_jsonb('immigration_workspace_bracketed_v1'::text),
        true
      )
    ELSE value
  END
  FROM widget_set_rewritten
)
WHERE COALESCE(metadata#>>'{accelerator,product,presetKey}', '') = 'cantova_bfn_clone'
  OR COALESCE(metadata#>>'{accelerator,product,overrides,widgetSetKey}', '') = 'cantova_founder_portfolio_v1'
  OR COALESCE(metadata#>>'{accelerator,product,overrides,terminologyProfileKey}', '') = 'cantova_immigration_bracketed_v1';

DO $$
BEGIN
  IF to_regclass('public.accelerator_tenant_preset_registry') IS NOT NULL THEN
    DELETE FROM public.accelerator_tenant_preset_registry
    WHERE key = 'cantova_bfn_clone';
  END IF;
END $$;

DELETE FROM public.tenant_domains
WHERE hostname = 'cantova.coarray.com';

DELETE FROM public.tenants
WHERE slug = 'cantova';
