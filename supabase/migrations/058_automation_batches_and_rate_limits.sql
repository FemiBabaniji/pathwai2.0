-- ============================================================================
-- 058: Automation bulk batches and rate limits
-- ============================================================================
-- Adds:
-- - automation_batches (tracks bulk portal creation requests)
-- - automation_batch_items (per-item records within a batch)
-- - engagements.automation_batch_id (links created portals to their batch)
-- - automation_rate_limits (token-bucket counters per account/bucket/window)

CREATE TABLE IF NOT EXISTS public.automation_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  automation_account_id UUID NOT NULL REFERENCES public.automation_accounts(id) ON DELETE CASCADE,
  automation_api_key_id UUID REFERENCES public.automation_api_keys(id) ON DELETE SET NULL,
  source TEXT NOT NULL DEFAULT 'bulk_api',
  source_ref TEXT,
  idempotency_key TEXT,
  request_hash TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'running', 'succeeded', 'partial', 'failed')),
  failure_policy TEXT NOT NULL DEFAULT 'continue'
    CHECK (failure_policy IN ('continue', 'abort')),
  mode TEXT NOT NULL DEFAULT 'sync'
    CHECK (mode IN ('sync', 'async')),
  total_items INTEGER NOT NULL DEFAULT 0 CHECK (total_items >= 0),
  succeeded_items INTEGER NOT NULL DEFAULT 0 CHECK (succeeded_items >= 0),
  failed_items INTEGER NOT NULL DEFAULT 0 CHECK (failed_items >= 0),
  skipped_items INTEGER NOT NULL DEFAULT 0 CHECK (skipped_items >= 0),
  claim_token TEXT,
  claim_expires_at TIMESTAMPTZ,
  default_payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS automation_batches_tenant_idempotency_idx
  ON public.automation_batches(tenant_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS automation_batches_tenant_status_idx
  ON public.automation_batches(tenant_id, status);

CREATE INDEX IF NOT EXISTS automation_batches_pending_claim_idx
  ON public.automation_batches(status, claim_expires_at, created_at)
  WHERE status IN ('pending', 'running');

CREATE INDEX IF NOT EXISTS automation_batches_account_created_idx
  ON public.automation_batches(automation_account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.automation_batch_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  batch_id UUID NOT NULL REFERENCES public.automation_batches(id) ON DELETE CASCADE,
  sequence INTEGER NOT NULL CHECK (sequence >= 0),
  client_ref TEXT,
  item_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'running', 'ok', 'skipped', 'error')),
  engagement_id UUID REFERENCES public.engagements(id) ON DELETE SET NULL,
  error_code TEXT,
  error_message TEXT,
  request_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  response_json JSONB,
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS automation_batch_items_batch_sequence_idx
  ON public.automation_batch_items(batch_id, sequence);

CREATE UNIQUE INDEX IF NOT EXISTS automation_batch_items_batch_item_hash_idx
  ON public.automation_batch_items(batch_id, item_hash);

CREATE INDEX IF NOT EXISTS automation_batch_items_batch_status_idx
  ON public.automation_batch_items(batch_id, status);

CREATE INDEX IF NOT EXISTS automation_batch_items_tenant_engagement_idx
  ON public.automation_batch_items(tenant_id, engagement_id)
  WHERE engagement_id IS NOT NULL;

ALTER TABLE public.engagements
  ADD COLUMN IF NOT EXISTS automation_batch_id UUID
    REFERENCES public.automation_batches(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS engagements_automation_batch_id_idx
  ON public.engagements(automation_batch_id)
  WHERE automation_batch_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.automation_rate_limits (
  automation_account_id UUID NOT NULL REFERENCES public.automation_accounts(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  bucket TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (automation_account_id, bucket, window_start)
);

CREATE INDEX IF NOT EXISTS automation_rate_limits_tenant_bucket_idx
  ON public.automation_rate_limits(tenant_id, bucket, window_start DESC);

-- ---------------------------------------------------------------------------
-- Integrity triggers
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.validate_automation_batch_links()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  account_row public.automation_accounts%ROWTYPE;
  api_key_row public.automation_api_keys%ROWTYPE;
BEGIN
  SELECT *
  INTO account_row
  FROM public.automation_accounts
  WHERE id = NEW.automation_account_id;

  IF account_row.id IS NULL THEN
    RAISE EXCEPTION 'Automation account % does not exist', NEW.automation_account_id;
  END IF;

  IF account_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Automation batch tenant_id must match automation account tenant_id';
  END IF;

  IF NEW.automation_api_key_id IS NOT NULL THEN
    SELECT *
    INTO api_key_row
    FROM public.automation_api_keys
    WHERE id = NEW.automation_api_key_id;

    IF api_key_row.id IS NULL THEN
      RAISE EXCEPTION 'Automation API key % does not exist', NEW.automation_api_key_id;
    END IF;

    IF api_key_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
      RAISE EXCEPTION 'Automation batch tenant_id must match API key tenant_id';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_automation_batch_links ON public.automation_batches;
CREATE TRIGGER validate_automation_batch_links
  BEFORE INSERT OR UPDATE ON public.automation_batches
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_automation_batch_links();

CREATE OR REPLACE FUNCTION public.validate_automation_batch_item_links()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  batch_row public.automation_batches%ROWTYPE;
  engagement_row public.engagements%ROWTYPE;
BEGIN
  SELECT *
  INTO batch_row
  FROM public.automation_batches
  WHERE id = NEW.batch_id;

  IF batch_row.id IS NULL THEN
    RAISE EXCEPTION 'Automation batch % does not exist', NEW.batch_id;
  END IF;

  IF batch_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'Automation batch item tenant_id must match batch tenant_id';
  END IF;

  IF NEW.engagement_id IS NOT NULL THEN
    SELECT *
    INTO engagement_row
    FROM public.engagements
    WHERE id = NEW.engagement_id;

    IF engagement_row.id IS NULL THEN
      RAISE EXCEPTION 'Engagement % does not exist', NEW.engagement_id;
    END IF;

    IF engagement_row.tenant_id IS DISTINCT FROM NEW.tenant_id THEN
      RAISE EXCEPTION 'Automation batch item tenant_id must match engagement tenant_id';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_automation_batch_item_links ON public.automation_batch_items;
CREATE TRIGGER validate_automation_batch_item_links
  BEFORE INSERT OR UPDATE ON public.automation_batch_items
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_automation_batch_item_links();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

ALTER TABLE public.automation_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_batch_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_rate_limits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS automation_batches_select_access ON public.automation_batches;
CREATE POLICY automation_batches_select_access ON public.automation_batches
  FOR SELECT USING (public.user_can_access_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_batches_manage_editor_or_above ON public.automation_batches;
CREATE POLICY automation_batches_manage_editor_or_above ON public.automation_batches
  FOR ALL
  USING (public.user_can_manage_tenant_automation(tenant_id))
  WITH CHECK (public.user_can_manage_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_batch_items_select_access ON public.automation_batch_items;
CREATE POLICY automation_batch_items_select_access ON public.automation_batch_items
  FOR SELECT USING (public.user_can_access_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_batch_items_manage_editor_or_above ON public.automation_batch_items;
CREATE POLICY automation_batch_items_manage_editor_or_above ON public.automation_batch_items
  FOR ALL
  USING (public.user_can_manage_tenant_automation(tenant_id))
  WITH CHECK (public.user_can_manage_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_rate_limits_select_admin_only ON public.automation_rate_limits;
CREATE POLICY automation_rate_limits_select_admin_only ON public.automation_rate_limits
  FOR SELECT USING (public.user_can_administer_tenant_automation(tenant_id));

DROP POLICY IF EXISTS automation_rate_limits_manage_admin_only ON public.automation_rate_limits;
CREATE POLICY automation_rate_limits_manage_admin_only ON public.automation_rate_limits
  FOR ALL
  USING (public.user_can_administer_tenant_automation(tenant_id))
  WITH CHECK (public.user_can_administer_tenant_automation(tenant_id));

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

DROP TRIGGER IF EXISTS automation_batches_updated_at ON public.automation_batches;
CREATE TRIGGER automation_batches_updated_at
  BEFORE UPDATE ON public.automation_batches
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS automation_batch_items_updated_at ON public.automation_batch_items;
CREATE TRIGGER automation_batch_items_updated_at
  BEFORE UPDATE ON public.automation_batch_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS automation_rate_limits_updated_at ON public.automation_rate_limits;
CREATE TRIGGER automation_rate_limits_updated_at
  BEFORE UPDATE ON public.automation_rate_limits
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
