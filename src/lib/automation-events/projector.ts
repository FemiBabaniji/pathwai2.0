import type { SupabaseClient } from "@supabase/supabase-js";
import {
  type AutomationWebhookEventType,
  type AutomationWebhookSubscriptionRow,
  normalizeAutomationWebhookEvents,
} from "@/lib/automation-events/contract";

type JsonObject = Record<string, unknown>;

type EngagementEventRow = {
  id: string;
  engagement_id: string;
  event_type: string;
  payload: unknown;
  sequence: number;
  created_at: string;
};

type RoomRow = {
  id: string;
  tenant_id: string | null;
  slug: string | null;
  name: string | null;
  phase: string | null;
};

type AutomationEventEnvelope = {
  eventId: string;
  eventType: AutomationWebhookEventType;
  occurredAt: string;
  tenantId: string;
  roomId: string;
  roomSlug: string | null;
  roomSequence: number;
  data: JsonObject;
};

const PROJECTABLE_INTERNAL_EVENT_TYPES = [
  "engagement_created",
  "observation_received",
  "signal_extracted",
  "engagement_phase_changed",
  "stage_suggestion_promoted",
  "portal_viewed",
  "document_generation_queued",
  "document_generation_completed",
  "document_generation_approved",
  "observation_processing_failed",
  "document_generation_failed",
] as const;

function asObject(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as JsonObject) }
    : {};
}

function asString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asNullableJsonObject(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as JsonObject) }
    : null;
}

function mapEventType(internalEventType: string): AutomationWebhookEventType | null {
  switch (internalEventType) {
    case "engagement_created":
      return "room.created";
    case "observation_received":
      return "room.observation.received";
    case "signal_extracted":
      return "room.signal.extracted";
    case "engagement_phase_changed":
      return "room.stage.changed";
    case "stage_suggestion_promoted":
      return "room.stage.promoted";
    case "portal_viewed":
      return "room.portal.accessed";
    case "document_generation_queued":
      return "room.document.queued";
    case "document_generation_completed":
      return "room.document.completed";
    case "document_generation_approved":
      return "room.document.approved";
    case "observation_processing_failed":
    case "document_generation_failed":
      return "room.processing.failed";
    default:
      return null;
  }
}

function buildAutomationEventData(
  event: EngagementEventRow,
  room: RoomRow,
): JsonObject | null {
  const payload = asObject(event.payload);

  switch (event.event_type) {
    case "engagement_created":
      return {
        room: {
          id: room.id,
          slug: room.slug,
          name: room.name,
          phase: asString(payload.initialPhase) ?? room.phase,
        },
        metadata: asNullableJsonObject(payload.metadata) ?? {},
      };
    case "observation_received":
      return {
        observationId: asString(payload.observationId),
        sourceKind: asString(payload.sourceKind),
        observationType: asString(payload.observationType),
        provider: asString(payload.provider),
      };
    case "signal_extracted":
      return {
        signal: {
          id: asString(payload.signalId),
          signalType: asString(payload.signalType),
          status: asString(payload.status) ?? "active",
          confidence: asNumber(payload.confidence),
          title: asString(payload.title),
          body: asString(payload.body),
        },
        observationId: asString(payload.observationId),
      };
    case "engagement_phase_changed":
      return {
        fromPhase: asString(payload.fromPhase),
        toPhase: asString(payload.toPhase),
        source: asString(payload.source),
        signalId: asString(payload.signalId),
      };
    case "stage_suggestion_promoted":
      return {
        signalId: asString(payload.signalId),
        fromPhase: asString(payload.fromPhase),
        toPhase: asString(payload.toPhase),
        reason: asString(payload.reason),
        automationAccountId: asString(payload.automationAccountId),
      };
    case "portal_viewed":
      if (payload.isFirstView !== true) return null;
      return {
        viewerToken: asString(payload.viewerToken),
        isFirstView: true,
      };
    case "document_generation_queued":
      return {
        runId: asString(payload.runId),
        providerKind: asString(payload.providerKind),
        outputKind: asString(payload.outputKind),
        recipeKey: asString(payload.recipeKey),
      };
    case "document_generation_completed":
      return {
        runId: asString(payload.runId),
        providerKind: asString(payload.providerKind),
        outputKind: asString(payload.outputKind),
      };
    case "document_generation_approved":
      return {
        runId: asString(payload.runId),
        outputKind: asString(payload.outputKind),
        automationAccountId: asString(payload.automationAccountId),
      };
    case "observation_processing_failed":
      return {
        scope: "observation",
        observationId: asString(payload.observationId),
        message: asString(payload.error),
      };
    case "document_generation_failed":
      return {
        scope: "document",
        runId: asString(payload.runId),
        message: asString(payload.error),
      };
    default:
      return null;
  }
}

function buildAutomationEventEnvelope(
  event: EngagementEventRow,
  room: RoomRow,
): AutomationEventEnvelope | null {
  if (!room.tenant_id) {
    return null;
  }

  const eventType = mapEventType(event.event_type);
  if (!eventType) {
    return null;
  }

  const data = buildAutomationEventData(event, room);
  if (!data) {
    return null;
  }

  return {
    eventId: event.id,
    eventType,
    occurredAt: event.created_at,
    tenantId: room.tenant_id,
    roomId: room.id,
    roomSlug: room.slug,
    roomSequence: event.sequence,
    data,
  };
}

async function loadRoomsById(
  db: SupabaseClient,
  roomIds: string[],
) {
  if (roomIds.length === 0) {
    return new Map<string, RoomRow>();
  }

  const { data, error } = await db
    .from("engagements")
    .select("id, tenant_id, slug, name, phase")
    .in("id", roomIds);

  if (error) {
    throw new Error(error.message || "Failed to load rooms for automation event projection");
  }

  return new Map(
    ((data ?? []) as RoomRow[]).map((row) => [row.id, row]),
  );
}

async function loadActiveSubscriptionsForTenant(
  db: SupabaseClient,
  tenantId: string,
) {
  const { data, error } = await db
    .from("automation_webhook_subscriptions")
    .select("id, tenant_id, automation_account_id, target_url, secret_encrypted, events, status, last_success_at, last_error, created_at, updated_at")
    .eq("tenant_id", tenantId)
    .eq("status", "active");

  if (error) {
    throw new Error(error.message || "Failed to load automation webhook subscriptions");
  }

  return (data ?? []) as AutomationWebhookSubscriptionRow[];
}

async function upsertDeliveriesForEnvelope(
  db: SupabaseClient,
  subscriptions: AutomationWebhookSubscriptionRow[],
  envelope: AutomationEventEnvelope,
) {
  const matchingSubscriptions = subscriptions.filter((subscription) => {
    if (new Date(subscription.created_at).getTime() > new Date(envelope.occurredAt).getTime()) {
      return false;
    }

    const subscribedEvents = normalizeAutomationWebhookEvents(subscription.events ?? []);
    return subscribedEvents.includes(envelope.eventType);
  });

  if (matchingSubscriptions.length === 0) {
    return 0;
  }

  const rows = matchingSubscriptions.map((subscription) => ({
    tenant_id: envelope.tenantId,
    subscription_id: subscription.id,
    room_id: envelope.roomId,
    event_id: envelope.eventId,
    event_type: envelope.eventType,
    room_sequence: envelope.roomSequence,
    payload_json: envelope,
    status: "pending",
    attempt_count: 0,
    next_attempt_at: null,
  }));

  const { error } = await db
    .from("automation_webhook_deliveries")
    .upsert(rows, {
      onConflict: "subscription_id,event_id",
      ignoreDuplicates: true,
    });

  if (error) {
    throw new Error(error.message || "Failed to enqueue automation webhook deliveries");
  }

  return rows.length;
}

export async function queueAutomationDeliveriesForEngagementEvent(
  db: SupabaseClient,
  event: EngagementEventRow,
) {
  const roomsById = await loadRoomsById(db, [event.engagement_id]);
  const room = roomsById.get(event.engagement_id);
  if (!room?.tenant_id) {
    return { queuedDeliveries: 0, eventType: null as AutomationWebhookEventType | null };
  }

  const envelope = buildAutomationEventEnvelope(event, room);
  if (!envelope) {
    return { queuedDeliveries: 0, eventType: null as AutomationWebhookEventType | null };
  }

  const subscriptions = await loadActiveSubscriptionsForTenant(db, room.tenant_id);
  const queuedDeliveries = await upsertDeliveriesForEnvelope(db, subscriptions, envelope);

  return {
    queuedDeliveries,
    eventType: envelope.eventType,
  };
}

export async function projectRecentAutomationEvents(
  db: SupabaseClient,
  args?: {
    tenantId?: string | null;
    maxEvents?: number;
    sinceHours?: number;
  },
) {
  const maxEvents = args?.maxEvents ?? 250;
  const sinceHours = args?.sinceHours ?? 24;
  const sinceIso = new Date(Date.now() - sinceHours * 60 * 60 * 1000).toISOString();

  const { data, error } = await db
    .from("engagement_events")
    .select("id, engagement_id, event_type, payload, sequence, created_at")
    .in("event_type", [...PROJECTABLE_INTERNAL_EVENT_TYPES])
    .gte("created_at", sinceIso)
    .order("created_at", { ascending: false })
    .limit(maxEvents);

  if (error) {
    throw new Error(error.message || "Failed to load recent engagement events");
  }

  const events = ((data ?? []) as EngagementEventRow[]).reverse();
  if (events.length === 0) {
    return {
      projectedEvents: 0,
      queuedDeliveries: 0,
    };
  }

  const roomsById = await loadRoomsById(
    db,
    Array.from(new Set(events.map((event) => event.engagement_id))),
  );

  const subscriptionsByTenant = new Map<string, AutomationWebhookSubscriptionRow[]>();
  let projectedEvents = 0;
  let queuedDeliveries = 0;

  for (const event of events) {
    const room = roomsById.get(event.engagement_id);
    if (!room?.tenant_id) continue;
    if (args?.tenantId && room.tenant_id !== args.tenantId) continue;

    const envelope = buildAutomationEventEnvelope(event, room);
    if (!envelope) continue;

    if (!subscriptionsByTenant.has(room.tenant_id)) {
      subscriptionsByTenant.set(
        room.tenant_id,
        await loadActiveSubscriptionsForTenant(db, room.tenant_id),
      );
    }

    queuedDeliveries += await upsertDeliveriesForEnvelope(
      db,
      subscriptionsByTenant.get(room.tenant_id) ?? [],
      envelope,
    );
    projectedEvents += 1;
  }

  return {
    projectedEvents,
    queuedDeliveries,
  };
}
