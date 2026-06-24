import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptAutomationWebhookSecret } from "@/lib/automation-auth";
import { projectRecentAutomationEvents } from "@/lib/automation-events/projector";
import { buildAutomationWebhookSignature } from "@/lib/automation-events/signing";
import { getLogger, serializeError } from "@/lib/observability/logger";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type ClaimedDeliveryRow = { id: string; tenant_id: string; subscription_id: string; room_id: string | null; event_id: string; event_type: string; room_sequence: number | null; payload_json: unknown; status: string; attempt_count: number; target_url: string; secret_encrypted: string };

export type AutomationEventRuntimeResult = { workerId: string; projectedEvents: number; queuedDeliveries: number; delivered: number; retried: number; deadLettered: number; errors: string[] };

const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000] as const;
const DELIVERY_TIMEOUT_MS = 30_000;

function asObject(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as Record<string, unknown>) }
    : {};
}

function truncateText(value: string, limit = 500) {
  if (value.length <= limit) return value;
  return `${value.slice(0, limit - 3).trimEnd()}...`;
}

function nextRetryAt(attemptCount: number) {
  const delay = RETRY_DELAYS_MS[attemptCount - 1];
  if (!delay) {
    return null;
  }
  return new Date(Date.now() + delay).toISOString();
}

export function getAutomationEventsDb() {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Supabase service role client is not configured");
  }
  return db;
}

async function claimNextAutomationWebhookDelivery(db: SupabaseClient, tenantId?: string | null) {
  const { data, error } = await db.rpc("claim_automation_webhook_delivery", {
    p_tenant_id: tenantId ?? null,
  });

  if (error) {
    throw new Error(error.message || "Failed to claim automation webhook delivery");
  }

  const rows = (data ?? []) as ClaimedDeliveryRow[];
  return rows[0] ?? null;
}

async function markDeliverySucceeded(db: SupabaseClient, delivery: ClaimedDeliveryRow, responseCode: number) {
  const now = new Date().toISOString();
  const [{ error: deliveryError }, { error: subscriptionError }] = await Promise.all([
    db
      .from("automation_webhook_deliveries")
      .update({
        status: "delivered",
        delivered_at: now,
        next_attempt_at: null,
        last_response_code: responseCode,
        last_error: null,
      })
      .eq("id", delivery.id),
    db
      .from("automation_webhook_subscriptions")
      .update({
        last_success_at: now,
        last_error: null,
      })
      .eq("id", delivery.subscription_id),
  ]);

  if (deliveryError) {
    throw new Error(deliveryError.message || "Failed to mark automation webhook delivery as delivered");
  }

  if (subscriptionError) {
    getLogger({ component: "automation-events.dispatcher" }).warn(
      { err: serializeError(subscriptionError), subscriptionId: delivery.subscription_id },
      "Failed to update automation webhook subscription success timestamp",
    );
  }
}

async function markDeliveryFailed(db: SupabaseClient, delivery: ClaimedDeliveryRow, errorMessage: string, responseCode?: number | null) {
  const nextAttempt = nextRetryAt(delivery.attempt_count);
  const status = nextAttempt ? "retrying" : "dead_letter";

  const [{ error: deliveryError }, { error: subscriptionError }] = await Promise.all([
    db
      .from("automation_webhook_deliveries")
      .update({
        status,
        next_attempt_at: nextAttempt,
        last_response_code: responseCode ?? null,
        last_error: truncateText(errorMessage),
      })
      .eq("id", delivery.id),
    db
      .from("automation_webhook_subscriptions")
      .update({
        last_error: truncateText(errorMessage),
      })
      .eq("id", delivery.subscription_id),
  ]);

  if (deliveryError) {
    throw new Error(deliveryError.message || "Failed to update failed automation webhook delivery");
  }

  if (subscriptionError) {
    getLogger({ component: "automation-events.dispatcher" }).warn(
      { err: serializeError(subscriptionError), subscriptionId: delivery.subscription_id },
      "Failed to update automation webhook subscription error",
    );
  }

  return status;
}

async function dispatchClaimedDelivery(db: SupabaseClient, delivery: ClaimedDeliveryRow) {
  const payload = asObject(delivery.payload_json);
  const occurredAt = typeof payload.occurredAt === "string"
    ? payload.occurredAt
    : new Date().toISOString();
  const outgoingPayload = {
    ...payload,
    deliveryAttempt: delivery.attempt_count,
  };
  const rawBody = JSON.stringify(outgoingPayload);
  const secret = decryptAutomationWebhookSecret(delivery.secret_encrypted);
  const signature = buildAutomationWebhookSignature(secret, occurredAt, rawBody);

  let response: Response;
  try {
    response = await fetch(delivery.target_url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-coarray-event-id": delivery.event_id,
        "x-coarray-event-type": delivery.event_type,
        "x-coarray-event-timestamp": occurredAt,
        "x-coarray-signature": `sha256=${signature}`,
      },
      body: rawBody,
      signal: AbortSignal.timeout(DELIVERY_TIMEOUT_MS),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook delivery failed";
    const status = await markDeliveryFailed(db, delivery, message, null);
    return { delivered: false, deadLettered: status === "dead_letter" };
  }

  if (response.ok) {
    await markDeliverySucceeded(db, delivery, response.status);
    return { delivered: true, deadLettered: false };
  }

  let responseBody = "";
  try {
    responseBody = await response.text();
  } catch {
    responseBody = "";
  }

  const status = await markDeliveryFailed(
    db,
    delivery,
    responseBody || `Webhook delivery returned ${response.status}`,
    response.status,
  );
  return { delivered: false, deadLettered: status === "dead_letter" };
}

export async function processAutomationEventRuntime(db: SupabaseClient, args?: { tenantId?: string | null; maxEvents?: number; sinceHours?: number; maxDeliveries?: number; workerId?: string }): Promise<AutomationEventRuntimeResult> {
  const workerId = args?.workerId || `automation-events-${Date.now()}`;
  const result: AutomationEventRuntimeResult = {
    workerId,
    projectedEvents: 0,
    queuedDeliveries: 0,
    delivered: 0,
    retried: 0,
    deadLettered: 0,
    errors: [],
  };

  const projection = await projectRecentAutomationEvents(db, {
    tenantId: args?.tenantId ?? null,
    maxEvents: args?.maxEvents ?? 250,
    sinceHours: args?.sinceHours ?? 24,
  });
  result.projectedEvents = projection.projectedEvents;
  result.queuedDeliveries = projection.queuedDeliveries;

  const maxDeliveries = args?.maxDeliveries ?? 25;
  for (let index = 0; index < maxDeliveries; index += 1) {
    let delivery: ClaimedDeliveryRow | null = null;

    try {
      delivery = await claimNextAutomationWebhookDelivery(db, args?.tenantId ?? null);
      if (!delivery) {
        break;
      }

      const dispatched = await dispatchClaimedDelivery(db, delivery);
      if (dispatched.delivered) {
        result.delivered += 1;
      } else if (dispatched.deadLettered) {
        result.deadLettered += 1;
      } else {
        result.retried += 1;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown automation delivery error";
      result.errors.push(message);

      if (delivery?.id) {
        try {
          const status = await markDeliveryFailed(db, delivery, message, null);
          if (status === "dead_letter") {
            result.deadLettered += 1;
          } else {
            result.retried += 1;
          }
        } catch (markError) {
          result.errors.push(markError instanceof Error ? markError.message : "Failed to mark delivery failure");
        }
      }
    }
  }

  return result;
}
