CREATE TABLE IF NOT EXISTS public.email_sending_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  domain TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'resend' CHECK (provider = 'resend'),
  provider_domain_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'failed', 'disabled')),
  region TEXT,
  is_default BOOLEAN NOT NULL DEFAULT false,
  dmarc_record TEXT,
  spf_status TEXT,
  dkim_status TEXT,
  last_error TEXT,
  last_synced_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  dns_records JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE UNIQUE INDEX IF NOT EXISTS email_sending_domains_tenant_domain_idx
  ON public.email_sending_domains (tenant_id, lower(domain));

CREATE UNIQUE INDEX IF NOT EXISTS email_sending_domains_default_idx
  ON public.email_sending_domains (tenant_id)
  WHERE is_default;

CREATE INDEX IF NOT EXISTS email_sending_domains_provider_domain_id_idx
  ON public.email_sending_domains (provider_domain_id);

CREATE TABLE IF NOT EXISTS public.email_delivery_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  sending_domain_id UUID REFERENCES public.email_sending_domains(id) ON DELETE SET NULL,
  provider TEXT NOT NULL DEFAULT 'resend' CHECK (provider = 'resend'),
  provider_message_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  recipient_email TEXT NOT NULL DEFAULT '',
  sender_email TEXT,
  subject TEXT,
  bounce_category TEXT CHECK (bounce_category IS NULL OR bounce_category IN ('hard', 'soft', 'complaint')),
  event_created_at TIMESTAMPTZ NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  processed_at TIMESTAMPTZ,
  tags JSONB NOT NULL DEFAULT '{}'::jsonb,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb
);

ALTER TABLE public.email_delivery_events
  ALTER COLUMN provider_message_id SET NOT NULL,
  ALTER COLUMN recipient_email SET DEFAULT '',
  ALTER COLUMN recipient_email SET NOT NULL;

DROP INDEX IF EXISTS email_delivery_events_dedupe_idx;
CREATE UNIQUE INDEX email_delivery_events_dedupe_idx
  ON public.email_delivery_events (provider, event_type, provider_message_id, recipient_email);

CREATE INDEX IF NOT EXISTS email_delivery_events_tenant_event_idx
  ON public.email_delivery_events (tenant_id, event_type, event_created_at DESC);

CREATE TABLE IF NOT EXISTS public.email_suppressions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('hard_bounce', 'soft_bounce_threshold', 'spam_complaint', 'manual')),
  source_event_id UUID REFERENCES public.email_delivery_events(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  suppressed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  unsuppressed_at TIMESTAMPTZ,
  unsuppressed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  unsuppression_reason TEXT,
  bounce_count INTEGER NOT NULL DEFAULT 0 CHECK (bounce_count >= 0),
  last_event_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE UNIQUE INDEX IF NOT EXISTS email_suppressions_active_tenant_email_idx
  ON public.email_suppressions (tenant_id, lower(email))
  WHERE is_active;

CREATE INDEX IF NOT EXISTS email_suppressions_tenant_active_idx
  ON public.email_suppressions (tenant_id, is_active, suppressed_at DESC);

CREATE TABLE IF NOT EXISTS public.email_suppression_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  suppression_id UUID NOT NULL REFERENCES public.email_suppressions(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('added', 'removed')),
  reason TEXT,
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  justification TEXT,
  source_event_id UUID REFERENCES public.email_delivery_events(id) ON DELETE SET NULL,
  snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS email_suppression_audit_events_tenant_idx
  ON public.email_suppression_audit_events (tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.email_reputation_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  window_started_at TIMESTAMPTZ NOT NULL,
  window_ended_at TIMESTAMPTZ NOT NULL,
  sent_count INTEGER NOT NULL DEFAULT 0,
  delivered_count INTEGER NOT NULL DEFAULT 0,
  bounced_count INTEGER NOT NULL DEFAULT 0,
  complaint_count INTEGER NOT NULL DEFAULT 0,
  suppressed_count INTEGER NOT NULL DEFAULT 0,
  delivery_rate NUMERIC(8, 5),
  bounce_rate NUMERIC(8, 5),
  complaint_rate NUMERIC(8, 5),
  status TEXT NOT NULL DEFAULT 'healthy' CHECK (status IN ('healthy', 'warning', 'critical')),
  alert_triggered BOOLEAN NOT NULL DEFAULT false,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (tenant_id, window_started_at, window_ended_at)
);

CREATE INDEX IF NOT EXISTS email_reputation_daily_tenant_window_idx
  ON public.email_reputation_daily (tenant_id, window_ended_at DESC);

DROP TRIGGER IF EXISTS email_sending_domains_updated_at ON public.email_sending_domains;
CREATE TRIGGER email_sending_domains_updated_at
  BEFORE UPDATE ON public.email_sending_domains
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS email_suppressions_updated_at ON public.email_suppressions;
CREATE TRIGGER email_suppressions_updated_at
  BEFORE UPDATE ON public.email_suppressions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS email_reputation_daily_updated_at ON public.email_reputation_daily;
CREATE TRIGGER email_reputation_daily_updated_at
  BEFORE UPDATE ON public.email_reputation_daily
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.email_sending_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_delivery_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_suppressions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_suppression_audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_reputation_daily ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS email_sending_domains_select_tenant ON public.email_sending_domains;
CREATE POLICY email_sending_domains_select_tenant
  ON public.email_sending_domains
  FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS email_sending_domains_manage_tenant ON public.email_sending_domains;
CREATE POLICY email_sending_domains_manage_tenant
  ON public.email_sending_domains
  FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS email_delivery_events_select_tenant ON public.email_delivery_events;
CREATE POLICY email_delivery_events_select_tenant
  ON public.email_delivery_events
  FOR SELECT
  USING (tenant_id IS NOT NULL AND public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS email_delivery_events_service_only ON public.email_delivery_events;
CREATE POLICY email_delivery_events_service_only
  ON public.email_delivery_events
  FOR ALL
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS email_suppressions_select_tenant ON public.email_suppressions;
CREATE POLICY email_suppressions_select_tenant
  ON public.email_suppressions
  FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS email_suppressions_manage_tenant ON public.email_suppressions;
CREATE POLICY email_suppressions_manage_tenant
  ON public.email_suppressions
  FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS email_suppression_audit_events_select_tenant ON public.email_suppression_audit_events;
CREATE POLICY email_suppression_audit_events_select_tenant
  ON public.email_suppression_audit_events
  FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS email_suppression_audit_events_manage_tenant ON public.email_suppression_audit_events;
CREATE POLICY email_suppression_audit_events_manage_tenant
  ON public.email_suppression_audit_events
  FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS email_reputation_daily_select_tenant ON public.email_reputation_daily;
CREATE POLICY email_reputation_daily_select_tenant
  ON public.email_reputation_daily
  FOR SELECT
  USING (public.user_has_tenant_access(tenant_id));

DROP POLICY IF EXISTS email_reputation_daily_manage_tenant ON public.email_reputation_daily;
CREATE POLICY email_reputation_daily_manage_tenant
  ON public.email_reputation_daily
  FOR ALL
  USING (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin']));
