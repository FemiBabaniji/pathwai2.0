ALTER TABLE public.accelerator_tenant_preset_registry
  ADD COLUMN IF NOT EXISTS brand_logo_src TEXT,
  ADD COLUMN IF NOT EXISTS brand_logo_alt TEXT,
  ADD COLUMN IF NOT EXISTS default_ai_highlight_color TEXT;

UPDATE public.accelerator_tenant_preset_registry
SET
  brand_logo_src = CASE key
    WHEN 'bfn_networking' THEN '/brand/bfn-logo-colour.png'
    ELSE brand_logo_src
  END,
  brand_logo_alt = CASE key
    WHEN 'bfn_networking' THEN 'Black Founders Network'
    ELSE brand_logo_alt
  END,
  default_ai_highlight_color = CASE key
    WHEN 'bfn_networking' THEN '#2F5DD7'
    WHEN 'immigration_workspace_accelerator_v1' THEN '#2F5DD7'
    ELSE default_ai_highlight_color
  END,
  updated_at = now()
WHERE key IN ('bfn_networking', 'immigration_workspace_accelerator_v1');
