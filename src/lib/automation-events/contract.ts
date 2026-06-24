export const AUTOMATION_WEBHOOK_EVENT_TYPES = [
  "room.created",
  "room.observation.received",
  "room.signal.extracted",
  "room.stage.changed",
  "room.stage.promoted",
  "room.portal.accessed",
  "room.document.queued",
  "room.document.completed",
  "room.document.approved",
  "room.processing.failed",
] as const;

export const AUTOMATION_WEBHOOK_TEST_EVENT_TYPE = "webhook.test" as const;

export const AUTOMATION_WEBHOOK_SUBSCRIPTION_STATUSES = [
  "active",
  "paused",
  "disabled",
] as const;

export const AUTOMATION_WEBHOOK_DELIVERY_STATUSES = [
  "pending",
  "retrying",
  "delivered",
  "dead_letter",
] as const;

export type AutomationWebhookEventType = typeof AUTOMATION_WEBHOOK_EVENT_TYPES[number];
export type AutomationWebhookSubscriptionStatus = typeof AUTOMATION_WEBHOOK_SUBSCRIPTION_STATUSES[number];
export type AutomationWebhookDeliveryStatus = typeof AUTOMATION_WEBHOOK_DELIVERY_STATUSES[number];

export type AutomationWebhookSubscriptionRow = {
  id: string;
  tenant_id: string;
  automation_account_id: string;
  target_url: string;
  secret_encrypted: string;
  events: string[] | null;
  status: string;
  last_success_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
};

export function isAutomationWebhookEventType(value: string): value is AutomationWebhookEventType {
  return AUTOMATION_WEBHOOK_EVENT_TYPES.includes(value as AutomationWebhookEventType);
}

export function isAutomationWebhookSubscriptionStatus(
  value: string,
): value is AutomationWebhookSubscriptionStatus {
  return AUTOMATION_WEBHOOK_SUBSCRIPTION_STATUSES.includes(
    value as AutomationWebhookSubscriptionStatus,
  );
}

export function normalizeAutomationWebhookEvents(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as AutomationWebhookEventType[];
  }

  const seen = new Set<AutomationWebhookEventType>();
  const events: AutomationWebhookEventType[] = [];

  for (const item of value) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!isAutomationWebhookEventType(trimmed)) continue;
    if (seen.has(trimmed)) continue;
    seen.add(trimmed);
    events.push(trimmed);
  }

  return events;
}

export function sanitizeAutomationWebhookSubscription(row: AutomationWebhookSubscriptionRow) {
  return {
    id: row.id,
    automationAccountId: row.automation_account_id,
    targetUrl: row.target_url,
    events: normalizeAutomationWebhookEvents(row.events ?? []),
    status: isAutomationWebhookSubscriptionStatus(row.status) ? row.status : "disabled",
    hasSecret: Boolean(row.secret_encrypted),
    lastSuccessAt: row.last_success_at,
    lastError: row.last_error,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
