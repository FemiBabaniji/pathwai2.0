-- PR 16: Data subject requests (GDPR / privacy primitives, NA-lite scope)
-- Tracks deletion / export requests submitted by tenant admins on behalf of subjects.
-- Operator-side records: which tables the worker scanned, which rows were redacted/exported,
-- when the request closed. The actual redaction/export logic lives in src/lib/privacy/*.

CREATE TABLE IF NOT EXISTS public.data_subject_requests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  request_type    TEXT NOT NULL CHECK (request_type IN ('deletion', 'export')),
  subject_email   TEXT NOT NULL,
  subject_user_id UUID,
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'in_progress', 'completed', 'failed', 'cancelled')),
  submitted_by    UUID REFERENCES auth.users(id),
  submitted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  payload_url     TEXT,
  scan_summary    JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_message   TEXT,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS data_subject_requests_tenant_idx
  ON public.data_subject_requests(tenant_id, submitted_at DESC);

CREATE INDEX IF NOT EXISTS data_subject_requests_email_idx
  ON public.data_subject_requests(tenant_id, lower(subject_email));

CREATE INDEX IF NOT EXISTS data_subject_requests_status_idx
  ON public.data_subject_requests(status, submitted_at)
  WHERE status IN ('pending', 'in_progress');

CREATE TRIGGER data_subject_requests_set_updated_at
  BEFORE UPDATE ON public.data_subject_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.data_subject_requests ENABLE ROW LEVEL SECURITY;

-- Tenant owners and admins can see + manage their tenant's requests
CREATE POLICY data_subject_requests_tenant_select
  ON public.data_subject_requests
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = data_subject_requests.tenant_id
        AND tm.user_id = auth.uid()
        AND tm.role IN ('owner', 'admin')
    )
  );

CREATE POLICY data_subject_requests_tenant_insert
  ON public.data_subject_requests
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = data_subject_requests.tenant_id
        AND tm.user_id = auth.uid()
        AND tm.role IN ('owner', 'admin')
    )
  );

-- Tenant-side audit log retention configuration (default 7y financial / 30d low-risk
-- per PR 16 acceptance criteria)
CREATE TABLE IF NOT EXISTS public.tenant_audit_retention_policies (
  tenant_id           UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  financial_days      INTEGER NOT NULL DEFAULT 2555 CHECK (financial_days >= 0),  -- 7y default
  low_risk_days       INTEGER NOT NULL DEFAULT 30   CHECK (low_risk_days >= 0),
  pii_redact_after_days INTEGER NOT NULL DEFAULT 30 CHECK (pii_redact_after_days >= 0),
  updated_by          UUID REFERENCES auth.users(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER tenant_audit_retention_policies_set_updated_at
  BEFORE UPDATE ON public.tenant_audit_retention_policies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.tenant_audit_retention_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_audit_retention_select
  ON public.tenant_audit_retention_policies
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = tenant_audit_retention_policies.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY tenant_audit_retention_upsert
  ON public.tenant_audit_retention_policies
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = tenant_audit_retention_policies.tenant_id
        AND tm.user_id = auth.uid()
        AND tm.role IN ('owner', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = tenant_audit_retention_policies.tenant_id
        AND tm.user_id = auth.uid()
        AND tm.role IN ('owner', 'admin')
    )
  );

-- Per-subject consent records. One row per (tenant, subject, purpose).
CREATE TABLE IF NOT EXISTS public.subject_consents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  subject_email TEXT NOT NULL,
  purpose       TEXT NOT NULL,
  granted       BOOLEAN NOT NULL,
  granted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at    TIMESTAMPTZ,
  source        TEXT,
  metadata      JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS subject_consents_unique_per_purpose
  ON public.subject_consents (tenant_id, lower(subject_email), purpose);

CREATE INDEX IF NOT EXISTS subject_consents_subject_idx
  ON public.subject_consents(tenant_id, lower(subject_email));

CREATE TRIGGER subject_consents_set_updated_at
  BEFORE UPDATE ON public.subject_consents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.subject_consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY subject_consents_tenant_select
  ON public.subject_consents
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = subject_consents.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY subject_consents_tenant_upsert
  ON public.subject_consents
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = subject_consents.tenant_id
        AND tm.user_id = auth.uid()
        AND tm.role IN ('owner', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = subject_consents.tenant_id
        AND tm.user_id = auth.uid()
        AND tm.role IN ('owner', 'admin')
    )
  );
