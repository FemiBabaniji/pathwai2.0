-- PR 34: PMS integrations (Hostaway + Guesty)
-- Multi-tenant: each tenant connects one or more PMS accounts. Listings and
-- bookings are normalized into provider-agnostic shapes so the operator
-- workspace doesn't care which PMS the data came from.

CREATE TABLE IF NOT EXISTS public.pms_connections (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  provider        TEXT NOT NULL CHECK (provider IN ('hostaway', 'guesty')),
  display_name    TEXT NOT NULL,
  account_id      TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'paused', 'failed', 'disconnected')),
  credentials     JSONB NOT NULL DEFAULT '{}'::jsonb,
  webhook_secret  TEXT NOT NULL,
  last_sync_at    TIMESTAMPTZ,
  last_sync_status TEXT,
  last_error      TEXT,
  metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT pms_connections_tenant_provider_account UNIQUE (tenant_id, provider, account_id)
);

CREATE INDEX IF NOT EXISTS pms_connections_tenant_idx
  ON public.pms_connections(tenant_id, provider);

CREATE TRIGGER pms_connections_set_updated_at
  BEFORE UPDATE ON public.pms_connections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.pms_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY pms_connections_tenant_select
  ON public.pms_connections
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = pms_connections.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY pms_connections_tenant_manage
  ON public.pms_connections
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = pms_connections.tenant_id
        AND tm.user_id = auth.uid()
        AND tm.role IN ('owner', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = pms_connections.tenant_id
        AND tm.user_id = auth.uid()
        AND tm.role IN ('owner', 'admin')
    )
  );

-- Normalized listings
CREATE TABLE IF NOT EXISTS public.pms_listings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  connection_id   UUID NOT NULL REFERENCES public.pms_connections(id) ON DELETE CASCADE,
  provider        TEXT NOT NULL,
  provider_listing_id TEXT NOT NULL,
  title           TEXT NOT NULL,
  address_line1   TEXT,
  city            TEXT,
  region          TEXT,
  country         CHAR(2),
  postal_code     TEXT,
  bedrooms        INTEGER,
  max_guests      INTEGER,
  base_currency   CHAR(3),
  status          TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'inactive', 'archived')),
  raw_payload     JSONB NOT NULL DEFAULT '{}'::jsonb,
  synced_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT pms_listings_provider_listing_unique UNIQUE (provider, provider_listing_id)
);

CREATE INDEX IF NOT EXISTS pms_listings_tenant_idx
  ON public.pms_listings(tenant_id, status);

CREATE INDEX IF NOT EXISTS pms_listings_connection_idx
  ON public.pms_listings(connection_id);

CREATE TRIGGER pms_listings_set_updated_at
  BEFORE UPDATE ON public.pms_listings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.pms_listings ENABLE ROW LEVEL SECURITY;

CREATE POLICY pms_listings_tenant_select
  ON public.pms_listings
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = pms_listings.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

-- Normalized bookings
CREATE TABLE IF NOT EXISTS public.pms_bookings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  connection_id   UUID NOT NULL REFERENCES public.pms_connections(id) ON DELETE CASCADE,
  listing_id      UUID REFERENCES public.pms_listings(id) ON DELETE SET NULL,
  provider        TEXT NOT NULL,
  provider_booking_id TEXT NOT NULL,
  provider_listing_id TEXT NOT NULL,
  guest_name      TEXT,
  guest_email     TEXT,
  check_in        DATE NOT NULL,
  check_out       DATE NOT NULL,
  guests_total    INTEGER,
  status          TEXT NOT NULL CHECK (status IN ('inquiry', 'reserved', 'confirmed', 'cancelled', 'completed', 'no_show')),
  total_amount_minor BIGINT,
  total_currency  CHAR(3),
  source_channel  TEXT,
  raw_payload     JSONB NOT NULL DEFAULT '{}'::jsonb,
  received_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT pms_bookings_provider_booking_unique UNIQUE (provider, provider_booking_id),
  CONSTRAINT pms_bookings_dates_sane CHECK (check_out >= check_in)
);

CREATE INDEX IF NOT EXISTS pms_bookings_tenant_status_idx
  ON public.pms_bookings(tenant_id, status, check_in DESC);

CREATE INDEX IF NOT EXISTS pms_bookings_listing_idx
  ON public.pms_bookings(listing_id, check_in);

CREATE TRIGGER pms_bookings_set_updated_at
  BEFORE UPDATE ON public.pms_bookings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.pms_bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY pms_bookings_tenant_select
  ON public.pms_bookings
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = pms_bookings.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

-- Webhook intake events (raw + signature audit)
CREATE TABLE IF NOT EXISTS public.pms_webhook_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  connection_id   UUID REFERENCES public.pms_connections(id) ON DELETE SET NULL,
  provider        TEXT NOT NULL,
  provider_event_id TEXT,
  event_type      TEXT NOT NULL,
  signature_valid BOOLEAN NOT NULL,
  payload         JSONB NOT NULL,
  received_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at    TIMESTAMPTZ,
  processing_error TEXT,
  CONSTRAINT pms_webhook_events_provider_event_unique
    UNIQUE (provider, provider_event_id)
);

CREATE INDEX IF NOT EXISTS pms_webhook_events_received_idx
  ON public.pms_webhook_events(provider, received_at DESC);
