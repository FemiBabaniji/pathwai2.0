-- ============================================================================
-- 087: Billing subscriptions + webhook mirror + usage + dunning
-- ============================================================================

ALTER TABLE public.workspace_settings
  ADD COLUMN IF NOT EXISTS billing_provider TEXT,
  ADD COLUMN IF NOT EXISTS subscription_grace_period_ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS access_suspended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS billing_last_payment_failed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS billing_last_payment_succeeded_at TIMESTAMPTZ;

ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS billing_email TEXT,
  ADD COLUMN IF NOT EXISTS billing_provider TEXT,
  ADD COLUMN IF NOT EXISTS billing_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS billing_subscription_id TEXT,
  ADD COLUMN IF NOT EXISTS billing_price_id TEXT,
  ADD COLUMN IF NOT EXISTS subscription_status TEXT
    CHECK (subscription_status IN ('inactive', 'trialing', 'active', 'past_due', 'canceled', 'incomplete', 'incomplete_expired', 'unpaid')),
  ADD COLUMN IF NOT EXISTS billing_plan TEXT,
  ADD COLUMN IF NOT EXISTS billing_interval TEXT
    CHECK (billing_interval IN ('month', 'year')),
  ADD COLUMN IF NOT EXISTS trial_started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS subscription_started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS subscription_current_period_end TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS billing_last_webhook_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS subscription_grace_period_ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS access_suspended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS billing_last_payment_failed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS billing_last_payment_succeeded_at TIMESTAMPTZ;

ALTER TABLE public.tenants
  ALTER COLUMN subscription_status SET DEFAULT 'inactive',
  ALTER COLUMN billing_plan SET DEFAULT 'starter';

UPDATE public.workspace_settings
SET billing_provider = 'stripe'
WHERE billing_provider IS NULL
  AND (
    stripe_customer_id IS NOT NULL
    OR stripe_subscription_id IS NOT NULL
    OR stripe_price_id IS NOT NULL
    OR billing_status IS DISTINCT FROM 'inactive'
  );

UPDATE public.tenants t
SET billing_email = COALESCE(t.billing_email, ws.billing_email),
    billing_provider = COALESCE(
      t.billing_provider,
      ws.billing_provider,
      CASE
        WHEN ws.stripe_customer_id IS NOT NULL
          OR ws.stripe_subscription_id IS NOT NULL
          OR ws.stripe_price_id IS NOT NULL
          OR ws.billing_status IS DISTINCT FROM 'inactive'
        THEN 'stripe'
        ELSE NULL
      END
    ),
    billing_customer_id = COALESCE(t.billing_customer_id, ws.stripe_customer_id),
    billing_subscription_id = COALESCE(t.billing_subscription_id, ws.stripe_subscription_id),
    billing_price_id = COALESCE(t.billing_price_id, ws.stripe_price_id),
    subscription_status = COALESCE(t.subscription_status, ws.billing_status, 'inactive'),
    billing_plan = COALESCE(t.billing_plan, ws.billing_plan, 'starter'),
    billing_interval = COALESCE(t.billing_interval, ws.billing_interval),
    trial_started_at = COALESCE(t.trial_started_at, ws.trial_started_at),
    trial_ends_at = COALESCE(t.trial_ends_at, ws.trial_ends_at),
    subscription_started_at = COALESCE(t.subscription_started_at, ws.subscription_started_at),
    subscription_current_period_end = COALESCE(t.subscription_current_period_end, ws.subscription_current_period_end),
    billing_last_webhook_at = COALESCE(t.billing_last_webhook_at, ws.billing_last_webhook_at),
    subscription_grace_period_ends_at = COALESCE(t.subscription_grace_period_ends_at, ws.subscription_grace_period_ends_at),
    access_suspended_at = COALESCE(t.access_suspended_at, ws.access_suspended_at),
    billing_last_payment_failed_at = COALESCE(t.billing_last_payment_failed_at, ws.billing_last_payment_failed_at),
    billing_last_payment_succeeded_at = COALESCE(t.billing_last_payment_succeeded_at, ws.billing_last_payment_succeeded_at)
FROM public.workspace_settings ws
WHERE ws.tenant_id = t.id;

UPDATE public.tenants
SET subscription_status = 'inactive'
WHERE subscription_status IS NULL;

UPDATE public.tenants
SET billing_plan = 'starter'
WHERE billing_plan IS NULL;

CREATE INDEX IF NOT EXISTS tenants_billing_customer_id_idx
  ON public.tenants (billing_customer_id)
  WHERE billing_customer_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS tenants_billing_subscription_id_idx
  ON public.tenants (billing_subscription_id)
  WHERE billing_subscription_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.billing_subscriptions (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  provider TEXT NOT NULL DEFAULT 'stripe',
  billing_email TEXT,
  provider_customer_id TEXT,
  provider_subscription_id TEXT,
  provider_price_id TEXT,
  status TEXT NOT NULL DEFAULT 'inactive'
    CHECK (status IN ('inactive', 'trialing', 'active', 'past_due', 'canceled', 'incomplete', 'incomplete_expired', 'unpaid')),
  plan_code TEXT NOT NULL DEFAULT 'starter',
  interval TEXT
    CHECK (interval IN ('month', 'year')),
  trial_started_at TIMESTAMPTZ,
  trial_ends_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  current_period_end_at TIMESTAMPTZ,
  grace_period_ends_at TIMESTAMPTZ,
  access_suspended_at TIMESTAMPTZ,
  last_payment_failed_at TIMESTAMPTZ,
  last_payment_succeeded_at TIMESTAMPTZ,
  last_webhook_event_id TEXT,
  last_webhook_at TIMESTAMPTZ,
  raw_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS billing_subscriptions_provider_customer_idx
  ON public.billing_subscriptions (provider, provider_customer_id)
  WHERE provider_customer_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS billing_subscriptions_provider_subscription_idx
  ON public.billing_subscriptions (provider, provider_subscription_id)
  WHERE provider_subscription_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS billing_subscriptions_owner_user_id_idx
  ON public.billing_subscriptions (owner_user_id)
  WHERE owner_user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.billing_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  provider_event_id TEXT NOT NULL,
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL
    CHECK (status IN ('received', 'processed', 'skipped', 'failed')),
  error_message TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT billing_webhook_events_provider_event_key UNIQUE (provider, provider_event_id)
);

CREATE INDEX IF NOT EXISTS billing_webhook_events_tenant_received_idx
  ON public.billing_webhook_events (tenant_id, received_at DESC)
  WHERE tenant_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.billing_usage_daily (
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  usage_date DATE NOT NULL,
  metric_key TEXT NOT NULL
    CHECK (metric_key IN ('engagements_created', 'documents_generated', 'active_engagements', 'connected_sources')),
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, usage_date, metric_key)
);

CREATE INDEX IF NOT EXISTS billing_usage_daily_tenant_usage_date_idx
  ON public.billing_usage_daily (tenant_id, usage_date DESC);

CREATE TABLE IF NOT EXISTS public.billing_dunning_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  provider_subscription_id TEXT,
  failure_started_at TIMESTAMPTZ NOT NULL,
  reminder_day INTEGER NOT NULL CHECK (reminder_day IN (1, 3, 7, 14)),
  event_type TEXT NOT NULL CHECK (event_type IN ('payment_failed_email', 'access_suspended')),
  billing_email TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'skipped', 'failed', 'completed')),
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT billing_dunning_events_unique_event
    UNIQUE (tenant_id, failure_started_at, reminder_day, event_type)
);

CREATE INDEX IF NOT EXISTS billing_dunning_events_tenant_failure_idx
  ON public.billing_dunning_events (tenant_id, failure_started_at DESC);

CREATE INDEX IF NOT EXISTS billing_dunning_events_provider_subscription_idx
  ON public.billing_dunning_events (provider_subscription_id)
  WHERE provider_subscription_id IS NOT NULL;

INSERT INTO public.billing_subscriptions (
  tenant_id,
  owner_user_id,
  provider,
  billing_email,
  provider_customer_id,
  provider_subscription_id,
  provider_price_id,
  status,
  plan_code,
  interval,
  trial_started_at,
  trial_ends_at,
  started_at,
  current_period_end_at,
  grace_period_ends_at,
  access_suspended_at,
  last_payment_failed_at,
  last_payment_succeeded_at,
  last_webhook_at,
  raw_metadata
)
SELECT
  t.id,
  t.owner_user_id,
  COALESCE(t.billing_provider, ws.billing_provider, 'stripe') AS provider,
  COALESCE(t.billing_email, ws.billing_email),
  COALESCE(t.billing_customer_id, ws.stripe_customer_id),
  COALESCE(t.billing_subscription_id, ws.stripe_subscription_id),
  COALESCE(t.billing_price_id, ws.stripe_price_id),
  COALESCE(t.subscription_status, ws.billing_status, 'inactive'),
  COALESCE(t.billing_plan, ws.billing_plan, 'starter'),
  COALESCE(t.billing_interval, ws.billing_interval),
  COALESCE(t.trial_started_at, ws.trial_started_at),
  COALESCE(t.trial_ends_at, ws.trial_ends_at),
  COALESCE(t.subscription_started_at, ws.subscription_started_at),
  COALESCE(t.subscription_current_period_end, ws.subscription_current_period_end),
  COALESCE(t.subscription_grace_period_ends_at, ws.subscription_grace_period_ends_at),
  COALESCE(t.access_suspended_at, ws.access_suspended_at),
  COALESCE(t.billing_last_payment_failed_at, ws.billing_last_payment_failed_at),
  COALESCE(t.billing_last_payment_succeeded_at, ws.billing_last_payment_succeeded_at),
  COALESCE(t.billing_last_webhook_at, ws.billing_last_webhook_at),
  jsonb_build_object('migrated_from', 'workspace_settings')
FROM public.tenants t
LEFT JOIN public.workspace_settings ws
  ON ws.tenant_id = t.id
ON CONFLICT (tenant_id) DO NOTHING;

ALTER TABLE public.billing_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_usage_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_dunning_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS billing_subscriptions_select_access ON public.billing_subscriptions;
CREATE POLICY billing_subscriptions_select_access ON public.billing_subscriptions
  FOR SELECT
  USING (
    public.is_platform_admin()
    OR public.user_has_tenant_access(tenant_id)
  );

DROP POLICY IF EXISTS billing_subscriptions_write_service_only ON public.billing_subscriptions;
CREATE POLICY billing_subscriptions_write_service_only ON public.billing_subscriptions
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS billing_webhook_events_platform_admin_select ON public.billing_webhook_events;
CREATE POLICY billing_webhook_events_platform_admin_select ON public.billing_webhook_events
  FOR SELECT
  USING (public.is_platform_admin());

DROP POLICY IF EXISTS billing_webhook_events_write_service_only ON public.billing_webhook_events;
CREATE POLICY billing_webhook_events_write_service_only ON public.billing_webhook_events
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS billing_usage_daily_select_access ON public.billing_usage_daily;
CREATE POLICY billing_usage_daily_select_access ON public.billing_usage_daily
  FOR SELECT
  USING (
    public.is_platform_admin()
    OR public.user_has_tenant_access(tenant_id)
  );

DROP POLICY IF EXISTS billing_usage_daily_write_service_only ON public.billing_usage_daily;
CREATE POLICY billing_usage_daily_write_service_only ON public.billing_usage_daily
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS billing_dunning_events_select_access ON public.billing_dunning_events;
CREATE POLICY billing_dunning_events_select_access ON public.billing_dunning_events
  FOR SELECT
  USING (
    public.is_platform_admin()
    OR public.user_has_tenant_access(tenant_id)
  );

DROP POLICY IF EXISTS billing_dunning_events_write_service_only ON public.billing_dunning_events;
CREATE POLICY billing_dunning_events_write_service_only ON public.billing_dunning_events
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP TRIGGER IF EXISTS billing_subscriptions_updated_at ON public.billing_subscriptions;
CREATE TRIGGER billing_subscriptions_updated_at
  BEFORE UPDATE ON public.billing_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS billing_webhook_events_updated_at ON public.billing_webhook_events;
CREATE TRIGGER billing_webhook_events_updated_at
  BEFORE UPDATE ON public.billing_webhook_events
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS billing_usage_daily_updated_at ON public.billing_usage_daily;
CREATE TRIGGER billing_usage_daily_updated_at
  BEFORE UPDATE ON public.billing_usage_daily
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS billing_dunning_events_updated_at ON public.billing_dunning_events;
CREATE TRIGGER billing_dunning_events_updated_at
  BEFORE UPDATE ON public.billing_dunning_events
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
