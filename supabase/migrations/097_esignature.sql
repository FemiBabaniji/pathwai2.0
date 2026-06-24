-- PR 28: E-signature integration (Dropbox Sign primary; provider-agnostic schema)

CREATE TABLE IF NOT EXISTS public.signature_envelopes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  document_id     UUID REFERENCES public.generated_documents(id) ON DELETE SET NULL,
  subject_kind    TEXT NOT NULL,
  subject_id      TEXT NOT NULL,
  provider        TEXT NOT NULL DEFAULT 'dropbox_sign',
  provider_envelope_id TEXT,
  status          TEXT NOT NULL DEFAULT 'created'
                    CHECK (status IN ('created', 'sent', 'in_progress', 'signed', 'declined', 'voided', 'expired', 'failed')),
  subject_email_to TEXT,
  initiated_by    UUID REFERENCES auth.users(id),
  initiated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at    TIMESTAMPTZ,
  cancelled_at    TIMESTAMPTZ,
  embed_url       TEXT,
  download_url    TEXT,
  audit_url       TEXT,
  metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT signature_envelopes_provider_unique UNIQUE (provider, provider_envelope_id)
);

CREATE INDEX IF NOT EXISTS signature_envelopes_tenant_status_idx
  ON public.signature_envelopes(tenant_id, status, initiated_at DESC);

CREATE INDEX IF NOT EXISTS signature_envelopes_subject_idx
  ON public.signature_envelopes(tenant_id, subject_kind, subject_id);

ALTER TABLE public.signature_envelopes ENABLE ROW LEVEL SECURITY;

CREATE POLICY signature_envelopes_tenant_select
  ON public.signature_envelopes
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = signature_envelopes.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE TABLE IF NOT EXISTS public.signature_signers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  envelope_id     UUID NOT NULL REFERENCES public.signature_envelopes(id) ON DELETE CASCADE,
  role            TEXT NOT NULL,
  email           TEXT NOT NULL,
  full_name       TEXT,
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'sent', 'opened', 'signed', 'declined')),
  signed_at       TIMESTAMPTZ,
  declined_at     TIMESTAMPTZ,
  decline_reason  TEXT,
  ip_address      TEXT,
  metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
  ordering        SMALLINT NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS signature_signers_envelope_idx
  ON public.signature_signers(envelope_id, ordering);

ALTER TABLE public.signature_signers ENABLE ROW LEVEL SECURITY;

CREATE POLICY signature_signers_tenant_select
  ON public.signature_signers
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.signature_envelopes e
      INNER JOIN public.tenant_members tm ON tm.tenant_id = e.tenant_id
      WHERE e.id = signature_signers.envelope_id
        AND tm.user_id = auth.uid()
    )
  );

-- Webhook events (audit + idempotency for Dropbox Sign callbacks)
CREATE TABLE IF NOT EXISTS public.signature_webhook_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider        TEXT NOT NULL,
  provider_event_id TEXT,
  event_type      TEXT NOT NULL,
  envelope_id     UUID REFERENCES public.signature_envelopes(id) ON DELETE SET NULL,
  payload         JSONB NOT NULL,
  signature_valid BOOLEAN NOT NULL,
  received_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at    TIMESTAMPTZ,
  processing_error TEXT,
  CONSTRAINT signature_webhook_events_provider_event_unique
    UNIQUE (provider, provider_event_id)
);

CREATE INDEX IF NOT EXISTS signature_webhook_events_received_idx
  ON public.signature_webhook_events(provider, received_at DESC);
