-- Adds per-template branding (logos, colors, fonts, radius, density). Templates
-- inherit from tenants.settings.branding if unset. Rendered into the portal
-- via CSS custom properties on a wrapper — no component rewrites needed.

ALTER TABLE portal_templates
  ADD COLUMN IF NOT EXISTS branding JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS portal_templates_branding_gin
  ON portal_templates USING GIN (branding);
