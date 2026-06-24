-- ============================================================================
-- 029: Email Source Authority Foundation
-- ============================================================================
-- Adds explicit lifecycle/readiness fields for integration sources and
-- introduces first-class engagement email scopes.

ALTER TABLE engagement_integrations
  ADD COLUMN IF NOT EXISTS lifecycle_state TEXT
  CHECK (
    lifecycle_state IS NULL OR lifecycle_state IN (
      'draft',
      'awaiting_authorization',
      'authorized',
      'identity_unresolved',
      'scope_incomplete',
      'ready_to_sync',
      'syncing',
      'degraded',
      'revoked'
    )
  );

ALTER TABLE engagement_integrations
  ADD COLUMN IF NOT EXISTS readiness_reasons TEXT[] NOT NULL DEFAULT '{}';

ALTER TABLE engagement_integrations
  ADD COLUMN IF NOT EXISTS provider_account_email TEXT;

ALTER TABLE engagement_integrations
  ADD COLUMN IF NOT EXISTS provider_account_id TEXT;

ALTER TABLE engagement_integrations
  ADD COLUMN IF NOT EXISTS identity_resolved_at TIMESTAMPTZ;

ALTER TABLE engagement_integrations
  ADD COLUMN IF NOT EXISTS auth_completed_at TIMESTAMPTZ;

ALTER TABLE engagement_integrations
  ADD COLUMN IF NOT EXISTS last_successful_sync_at TIMESTAMPTZ;

ALTER TABLE engagement_integrations
  ADD COLUMN IF NOT EXISTS last_failed_sync_at TIMESTAMPTZ;

ALTER TABLE engagement_integrations
  ADD COLUMN IF NOT EXISTS last_failure_code TEXT;

ALTER TABLE engagement_integrations
  ADD COLUMN IF NOT EXISTS last_failure_message TEXT;

ALTER TABLE engagement_integrations
  ADD COLUMN IF NOT EXISTS needs_reconsent BOOLEAN NOT NULL DEFAULT false;

UPDATE engagement_integrations
SET lifecycle_state = CASE
  WHEN settings->>'connectionStatus' = 'pending' THEN 'awaiting_authorization'
  WHEN settings->>'connectionStatus' = 'connected' THEN 'authorized'
  WHEN settings->>'connectionStatus' = 'syncing' THEN 'syncing'
  WHEN settings->>'connectionStatus' = 'error' THEN 'degraded'
  ELSE 'draft'
END
WHERE lifecycle_state IS NULL;

CREATE TABLE IF NOT EXISTS engagement_email_scopes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id UUID NOT NULL REFERENCES engagement_integrations(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
  mailbox_owner_email TEXT,
  mailbox_owner_provider_id TEXT,
  communication_scope_participant_emails TEXT[] NOT NULL DEFAULT '{}',
  since_date DATE,
  until_date DATE,
  allowed_senders TEXT[] NOT NULL DEFAULT '{}',
  allowed_domains TEXT[] NOT NULL DEFAULT '{}',
  confirmed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  confirmed_at TIMESTAMPTZ,
  readiness_state TEXT NOT NULL DEFAULT 'scope_incomplete'
  CHECK (
    readiness_state IN (
      'scope_incomplete',
      'ready_to_sync',
      'degraded',
      'revoked'
    )
  ),
  readiness_reasons TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(integration_id)
);

CREATE INDEX IF NOT EXISTS idx_engagement_email_scopes_integration
  ON engagement_email_scopes(integration_id);

CREATE INDEX IF NOT EXISTS idx_engagement_email_scopes_engagement
  ON engagement_email_scopes(engagement_id);

ALTER TABLE engagement_email_scopes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "engagement_email_scopes_access"
  ON engagement_email_scopes FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE TRIGGER engagement_email_scopes_updated_at
  BEFORE UPDATE ON engagement_email_scopes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();
