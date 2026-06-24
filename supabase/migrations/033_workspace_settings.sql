CREATE TABLE IF NOT EXISTS workspace_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  company TEXT,
  domain TEXT,
  referral TEXT,
  intake_mode TEXT NOT NULL DEFAULT 'hybrid',
  sources JSONB NOT NULL DEFAULT '{"crm":true,"email":false,"calendar":false,"docs":false}'::jsonb,
  auto_create BOOLEAN NOT NULL DEFAULT true,
  hold_for_review BOOLEAN NOT NULL DEFAULT true,
  notify_owners BOOLEAN NOT NULL DEFAULT true,
  source_setup_engagement_id UUID REFERENCES engagements(id) ON DELETE SET NULL,
  onboarding_completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE workspace_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS workspace_settings_owner_access ON workspace_settings;
CREATE POLICY workspace_settings_owner_access ON workspace_settings
  FOR ALL USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP TRIGGER IF EXISTS update_workspace_settings_updated_at ON workspace_settings;
CREATE TRIGGER update_workspace_settings_updated_at
  BEFORE UPDATE ON workspace_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
