-- ============================================================================
-- 049: Automation auth, idempotency, and webhook foundation
-- ============================================================================
-- Adds:
-- - tenant-scoped automation accounts and API keys
-- - outbound webhook subscription and delivery queue tables
-- - idempotency key storage for automation routes
-- - integrity triggers, RLS, and updated_at triggers for automation entities

CREATE TABLE IF NOT EXISTS public.automation_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  acting_user_id UUID NOT NULL,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS automation_accounts_tenant_id_idx
  ON public.automation_accounts(tenant_id);

CREATE INDEX IF NOT EXISTS automation_accounts_tenant_id_status_idx
  ON public.automation_accounts(tenant_id, status);

CREATE UNIQUE INDEX IF NOT EXISTS automation_accounts_tenant_id_name_idx
  ON public.automation_accounts(tenant_id, name);

CREATE TABLE IF NOT EXISTS public.automation_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  automation_account_id UUID NOT NULL REFERENCES public.automation_accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'default',
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  scopes TEXT[] NOT NULL DEFAULT '{}'::text[],
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS automation_api_keys_key_prefix_idx
  ON public.automation_api_keys(key_prefix);

CREATE UNIQUE INDEX IF NOT EXISTS automation_api_keys_key_hash_idx
  ON public.automation_api_keys(key_hash);

CREATE INDEX IF NOT EXISTS automation_api_keys_tenant_id_account_id_idx
  ON public.automation_api_keys(tenant_id, automation_account_id);

CREATE INDEX IF NOT EXISTS automation_api_keys_tenant_id_revoked_at_idx
  ON public.automation_api_keys(tenant_id, revoked_at);

CREATE TABLE IF NOT EXISTS public.automation_webhook_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  automation_account_id UUID NOT NULL REFERENCES public.automation_accounts(id) ON DELETE CASCADE,
  target_url TEXT NOT NULL CHECK (target_url ~* '^https?://'),
  secret_encrypted TEXT NOT NULL,
  events TEXT[] NOT NULL DEFAULT '{}'::text[],
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'disabled')),
  last_success_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS automation_webhook_subscriptions_tenant_id_idx
  ON public.automation_webhook_subscriptions(tenant_id);

CREATE INDEX IF NOT EXISTS automation_webhook_subscriptions_tenant_id_status_idx
  ON public.automation_webhook_subscriptions(tenant_id, status);

CREATE INDEX IF NOT EXISTS automation_webhook_subscriptions_account_id_idx
  ON public.automation_webhook_subscriptions(automation_account_id);

CREATE TABLE IF NOT EXISTS public.automation_webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  subscription_id UUID NOT NULL REFERENCES public.automation_webhook_subscriptions(id) ON DELETE CASCADE,
  room_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  room_sequence BIGINT,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'retrying', 'delivered', 'dead_letter')),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  next_attempt_at TIMESTAMPTZ,
  last_response_code INTEGER,
  last_error TEXT,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS automation_webhook_deliveries_subscription_event_idx
  ON public.automation_webhook_deliveries(subscription_id, event_id);

CREATE INDEX IF NOT EXISTS automation_webhook_deliveries_tenant_id_status_next_attempt_idx
  ON public.automation_webhook_deliveries(tenant_id, status, next_attempt_at);

CREATE INDEX IF NOT EXISTS automation_webhook_deliveries_tenant_id_event_type_idx
  ON public.automation_webhook_deliveries(tenant_id, event_type);

CREATE INDEX IF NOT EXISTS automation_webhook_deliveries_room_id_created_at_idx
  ON public.automation_webhook_deliveries(room_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.automation_idempotency_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  route_key TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  response_status INTEGER NOT NULL,
  response_body_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS automation_idempotency_keys_tenant_route_key_idx
  ON public.automation_idempotency_keys(tenant_id, route_key, idempotency_key);

CREATE INDEX IF NOT EXISTS automation_idempotency_keys_tenant_id_created_at_idx
  ON public.automation_idempotency_keys(tenant_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.validate_automation_api_key_links()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  account_row public.automation_accounts%ROWTYPE;
BEGIN
  SELECT *
  INTO account_row
  FROM public.automation_accounts
  WHERE id = NEW.automation_account_id;

  IF account_row.id IS NULL THEN
    RAISE EXCEPTION 'Automation account % does not exist', NEW.automation_account_id;
  END IF;

  IF account_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Automation API key tenant_id must match automation account tenant_id';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_automation_api_key_links ON public.automation_api_keys;
CREATE TRIGGER validate_automation_api_key_links
  BEFORE INSERT OR UPDATE ON public.automation_api_keys
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_automation_api_key_links();

CREATE OR REPLACE FUNCTION public.validate_automation_webhook_subscription_links()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  account_row public.automation_accounts%ROWTYPE;
BEGIN
  SELECT *
  INTO account_row
  FROM public.automation_accounts
  WHERE id = NEW.automation_account_id;

  IF account_row.id IS NULL THEN
    RAISE EXCEPTION 'Automation account % does not exist', NEW.automation_account_id;
  END IF;

  IF account_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Automation webhook subscription tenant_id must match automation account tenant_id';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_automation_webhook_subscription_links ON public.automation_webhook_subscriptions;
CREATE TRIGGER validate_automation_webhook_subscription_links
  BEFORE INSERT OR UPDATE ON public.automation_webhook_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_automation_webhook_subscription_links();

CREATE OR REPLACE FUNCTION public.validate_automation_webhook_delivery_links()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  subscription_row public.automation_webhook_subscriptions%ROWTYPE;
  room_row public.engagements%ROWTYPE;
BEGIN
  SELECT *
  INTO subscription_row
  FROM public.automation_webhook_subscriptions
  WHERE id = NEW.subscription_id;

  IF subscription_row.id IS NULL THEN
    RAISE EXCEPTION 'Automation webhook subscription % does not exist', NEW.subscription_id;
  END IF;

  IF subscription_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Automation webhook delivery tenant_id must match subscription tenant_id';
  END IF;

  IF NEW.room_id IS NOT NULL THEN
    SELECT *
    INTO room_row
    FROM public.engagements
    WHERE id = NEW.room_id;

    IF room_row.id IS NULL THEN
      RAISE EXCEPTION 'Room % does not exist', NEW.room_id;
    END IF;

    IF room_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
      RAISE EXCEPTION 'Automation webhook delivery tenant_id must match room tenant_id';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_automation_webhook_delivery_links ON public.automation_webhook_deliveries;
CREATE TRIGGER validate_automation_webhook_delivery_links
  BEFORE INSERT OR UPDATE ON public.automation_webhook_deliveries
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_automation_webhook_delivery_links();

CREATE OR REPLACE FUNCTION public.user_can_access_tenant_automation(target_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.user_has_tenant_access(target_tenant_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.user_can_manage_tenant_automation(target_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.user_has_tenant_role(target_tenant_id, ARRAY['owner', 'admin', 'editor']);
END;
$$;

CREATE OR REPLACE FUNCTION public.user_can_administer_tenant_automation(target_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public.user_has_tenant_role(target_tenant_id, ARRAY['owner', 'admin']);
END;
$$;

REVOKE ALL ON FUNCTION public.user_can_access_tenant_automation(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.user_can_manage_tenant_automation(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.user_can_administer_tenant_automation(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.user_can_access_tenant_automation(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_can_manage_tenant_automation(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_can_administer_tenant_automation(UUID) TO authenticated;

ALTER TABLE public.automation_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_webhook_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_webhook_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_idempotency_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS automation_accounts_select_access ON public.automation_accounts;
CREATE POLICY automation_accounts_select_access ON public.automation_accounts
  FOR SELECT USING (public.user_can_access_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_accounts_manage_editor_or_above ON public.automation_accounts;
CREATE POLICY automation_accounts_manage_editor_or_above ON public.automation_accounts
  FOR ALL
  USING (public.user_can_manage_tenant_automation(tenant_id))
  WITH CHECK (public.user_can_manage_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_api_keys_select_owner_admin_only ON public.automation_api_keys;
CREATE POLICY automation_api_keys_select_owner_admin_only ON public.automation_api_keys
  FOR SELECT USING (public.user_can_administer_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_api_keys_manage_owner_admin_only ON public.automation_api_keys;
CREATE POLICY automation_api_keys_manage_owner_admin_only ON public.automation_api_keys
  FOR ALL
  USING (public.user_can_administer_tenant_automation(tenant_id))
  WITH CHECK (public.user_can_administer_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_webhook_subscriptions_select_access ON public.automation_webhook_subscriptions;
CREATE POLICY automation_webhook_subscriptions_select_access ON public.automation_webhook_subscriptions
  FOR SELECT USING (public.user_can_access_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_webhook_subscriptions_manage_editor_or_above ON public.automation_webhook_subscriptions;
CREATE POLICY automation_webhook_subscriptions_manage_editor_or_above ON public.automation_webhook_subscriptions
  FOR ALL
  USING (public.user_can_manage_tenant_automation(tenant_id))
  WITH CHECK (public.user_can_manage_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_webhook_deliveries_select_access ON public.automation_webhook_deliveries;
CREATE POLICY automation_webhook_deliveries_select_access ON public.automation_webhook_deliveries
  FOR SELECT USING (public.user_can_access_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_webhook_deliveries_manage_editor_or_above ON public.automation_webhook_deliveries;
CREATE POLICY automation_webhook_deliveries_manage_editor_or_above ON public.automation_webhook_deliveries
  FOR ALL
  USING (public.user_can_manage_tenant_automation(tenant_id))
  WITH CHECK (public.user_can_manage_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_idempotency_keys_select_owner_admin_only ON public.automation_idempotency_keys;
CREATE POLICY automation_idempotency_keys_select_owner_admin_only ON public.automation_idempotency_keys
  FOR SELECT USING (public.user_can_administer_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_idempotency_keys_manage_owner_admin_only ON public.automation_idempotency_keys;
CREATE POLICY automation_idempotency_keys_manage_owner_admin_only ON public.automation_idempotency_keys
  FOR ALL
  USING (public.user_can_administer_tenant_automation(tenant_id))
  WITH CHECK (public.user_can_administer_tenant_automation(tenant_id));

DROP TRIGGER IF EXISTS automation_accounts_updated_at ON public.automation_accounts;
CREATE TRIGGER automation_accounts_updated_at
  BEFORE UPDATE ON public.automation_accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS automation_api_keys_updated_at ON public.automation_api_keys;
CREATE TRIGGER automation_api_keys_updated_at
  BEFORE UPDATE ON public.automation_api_keys
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS automation_webhook_subscriptions_updated_at ON public.automation_webhook_subscriptions;
CREATE TRIGGER automation_webhook_subscriptions_updated_at
  BEFORE UPDATE ON public.automation_webhook_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS automation_webhook_deliveries_updated_at ON public.automation_webhook_deliveries;
CREATE TRIGGER automation_webhook_deliveries_updated_at
  BEFORE UPDATE ON public.automation_webhook_deliveries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
