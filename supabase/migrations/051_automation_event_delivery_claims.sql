-- ============================================================================
-- 051: Automation event delivery claim function
-- ============================================================================
-- Adds:
-- - atomic claim function for outbound automation webhook deliveries

CREATE OR REPLACE FUNCTION public.claim_automation_webhook_delivery(
  p_tenant_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  tenant_id UUID,
  subscription_id UUID,
  room_id UUID,
  event_id TEXT,
  event_type TEXT,
  room_sequence BIGINT,
  payload_json JSONB,
  status TEXT,
  attempt_count INTEGER,
  target_url TEXT,
  secret_encrypted TEXT
)
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  claimed_delivery public.automation_webhook_deliveries%ROWTYPE;
  claimed_subscription public.automation_webhook_subscriptions%ROWTYPE;
BEGIN
  SELECT d.*
  INTO claimed_delivery
  FROM public.automation_webhook_deliveries d
  INNER JOIN public.automation_webhook_subscriptions s
    ON s.id = d.subscription_id
  WHERE d.status IN ('pending', 'retrying')
    AND s.status = 'active'
    AND (d.next_attempt_at IS NULL OR d.next_attempt_at <= now())
    AND (p_tenant_id IS NULL OR d.tenant_id = p_tenant_id)
  ORDER BY COALESCE(d.next_attempt_at, d.created_at) ASC, d.created_at ASC
  LIMIT 1
  FOR UPDATE OF d SKIP LOCKED;

  IF claimed_delivery.id IS NULL THEN
    RETURN;
  END IF;

  SELECT *
  INTO claimed_subscription
  FROM public.automation_webhook_subscriptions
  WHERE public.automation_webhook_subscriptions.id = claimed_delivery.subscription_id;

  UPDATE public.automation_webhook_deliveries
  SET
    status = 'retrying',
    attempt_count = claimed_delivery.attempt_count + 1,
    next_attempt_at = now() + interval '5 minutes',
    updated_at = now()
  WHERE public.automation_webhook_deliveries.id = claimed_delivery.id
  RETURNING
    public.automation_webhook_deliveries.id,
    public.automation_webhook_deliveries.tenant_id,
    public.automation_webhook_deliveries.subscription_id,
    public.automation_webhook_deliveries.room_id,
    public.automation_webhook_deliveries.event_id,
    public.automation_webhook_deliveries.event_type,
    public.automation_webhook_deliveries.room_sequence,
    public.automation_webhook_deliveries.payload_json,
    public.automation_webhook_deliveries.status,
    public.automation_webhook_deliveries.attempt_count
  INTO
    id,
    tenant_id,
    subscription_id,
    room_id,
    event_id,
    event_type,
    room_sequence,
    payload_json,
    status,
    attempt_count;

  target_url := claimed_subscription.target_url;
  secret_encrypted := claimed_subscription.secret_encrypted;

  RETURN NEXT;
END;
$$;
