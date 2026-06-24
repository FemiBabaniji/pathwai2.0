ALTER TABLE workspace_settings
  ADD COLUMN IF NOT EXISTS portal_template TEXT NOT NULL DEFAULT 'client_delivery'
    CHECK (portal_template IN ('client_delivery', 'advisory', 'onboarding', 'board_reporting', 'investor_update', 'project_delivery')),
  ADD COLUMN IF NOT EXISTS portal_brand_name TEXT,
  ADD COLUMN IF NOT EXISTS portal_accent_color TEXT,
  ADD COLUMN IF NOT EXISTS portal_blueprint JSONB NOT NULL DEFAULT '{}'::jsonb;
