-- ============================================================================
-- 079: Contact-scoped WhatsApp consent evidence
-- ============================================================================
-- Aligns WhatsApp consent with contact-level opt-in evidence instead of a
-- single engagement-wide toggle.

ALTER TABLE public.consent_grants
  ADD COLUMN IF NOT EXISTS contact_identity TEXT,
  ADD COLUMN IF NOT EXISTS contact_display_name TEXT,
  ADD COLUMN IF NOT EXISTS consent_basis TEXT,
  ADD COLUMN IF NOT EXISTS evidence_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(evidence_json) = 'object'),
  ADD COLUMN IF NOT EXISTS last_inbound_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS service_window_expires_at TIMESTAMPTZ;

UPDATE public.consent_grants
SET
  status = 'expired',
  updated_at = now()
WHERE source_kind = 'whatsapp_inbox'
  AND status = 'active'
  AND contact_identity IS NULL;

DROP INDEX IF EXISTS public.consent_grants_one_active_per_source_idx;

CREATE UNIQUE INDEX IF NOT EXISTS consent_grants_one_active_per_contact_idx
  ON public.consent_grants(
    engagement_id,
    source_kind,
    COALESCE(contact_identity, '__engagement__')
  )
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS consent_grants_contact_identity_status_idx
  ON public.consent_grants(engagement_id, source_kind, contact_identity, status);
