-- PR 38: Multi-currency + tax foundations (NA-lite scope)
-- Per Santiago checklist: Canada + Colombia + (US deferred until customer #3 needs it)
-- Stores FX snapshots so audit-time conversion never uses "current" rate.
-- Stores tax engine evaluations so each invoice records the rate that applied.

CREATE TABLE IF NOT EXISTS public.fx_rate_snapshots (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  base_currency CHAR(3) NOT NULL,
  quote_currency CHAR(3) NOT NULL,
  rate          NUMERIC(18, 8) NOT NULL CHECK (rate > 0),
  source        TEXT NOT NULL,
  effective_at  TIMESTAMPTZ NOT NULL,
  captured_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata      JSONB NOT NULL DEFAULT '{}'::jsonb,
  CHECK (base_currency <> quote_currency)
);

CREATE INDEX IF NOT EXISTS fx_rate_snapshots_pair_at_idx
  ON public.fx_rate_snapshots(base_currency, quote_currency, effective_at DESC);

CREATE INDEX IF NOT EXISTS fx_rate_snapshots_captured_idx
  ON public.fx_rate_snapshots(captured_at DESC);

ALTER TABLE public.fx_rate_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY fx_rate_snapshots_read_authenticated
  ON public.fx_rate_snapshots
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Tax engine evaluations (audit trail; one row per invoice line at compute time)
CREATE TABLE IF NOT EXISTS public.tax_evaluations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  source_kind     TEXT NOT NULL CHECK (source_kind IN ('invoice', 'payout', 'preview', 'manual')),
  source_id       TEXT NOT NULL,
  jurisdiction    TEXT NOT NULL,
  buyer_country   CHAR(2),
  buyer_state     TEXT,
  seller_country  CHAR(2) NOT NULL,
  seller_state    TEXT,
  category        TEXT,
  net_amount      NUMERIC(18, 4) NOT NULL,
  net_currency    CHAR(3) NOT NULL,
  tax_amount      NUMERIC(18, 4) NOT NULL,
  tax_currency    CHAR(3) NOT NULL,
  effective_rate  NUMERIC(8, 6) NOT NULL CHECK (effective_rate >= 0),
  components      JSONB NOT NULL DEFAULT '[]'::jsonb,
  computed_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  provider        TEXT NOT NULL,
  provider_ref    TEXT,
  metadata        JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS tax_evaluations_tenant_source_idx
  ON public.tax_evaluations(tenant_id, source_kind, source_id);

CREATE INDEX IF NOT EXISTS tax_evaluations_computed_idx
  ON public.tax_evaluations(tenant_id, computed_at DESC);

ALTER TABLE public.tax_evaluations ENABLE ROW LEVEL SECURITY;

CREATE POLICY tax_evaluations_tenant_select
  ON public.tax_evaluations
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_members tm
      WHERE tm.tenant_id = tax_evaluations.tenant_id
        AND tm.user_id = auth.uid()
    )
  );

-- Tenant default currency + jurisdictions (CA + CO etc.)
ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS default_currency CHAR(3) NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS jurisdiction_country CHAR(2),
  ADD COLUMN IF NOT EXISTS jurisdiction_state TEXT,
  ADD COLUMN IF NOT EXISTS tax_settings JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Audit trail for currency-bearing field additions on tenants. Subsequent migrations
-- that add money fields to other tables should append corresponding rows here.
CREATE TABLE IF NOT EXISTS public.currency_field_audit (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name    TEXT NOT NULL,
  column_name   TEXT NOT NULL,
  default_currency CHAR(3) NOT NULL,
  added_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes         TEXT,
  UNIQUE (table_name, column_name)
);

INSERT INTO public.currency_field_audit (table_name, column_name, default_currency, notes)
VALUES ('tenants', 'default_currency', 'USD',
        'PR 38: tenant default currency added; per-tenant override via tax_settings.default_currency')
ON CONFLICT (table_name, column_name) DO NOTHING;
