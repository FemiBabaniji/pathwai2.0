import type { SupabaseClient } from "@supabase/supabase-js";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { listOperatorWorkspaceEventTypes } from "./selectors";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function compareIso(left: string | null | undefined, right: string | null | undefined) {
  return new Date(left ?? 0).getTime() - new Date(right ?? 0).getTime();
}

function readRequestIdentifier(payload: Record<string, unknown>, key: string) {
  const campaign = asRecord(payload.campaign);
  const metadata = asRecord(payload.metadata);
  return readString(payload[key])
    ?? readString(campaign[key])
    ?? readString(metadata[key]);
}

function readQuestionnaireId(payload: Record<string, unknown>) {
  const campaign = asRecord(payload.campaign);
  const questionnaire = asRecord(campaign.questionnaire);
  return readRequestIdentifier(payload, "questionnaireId")
    ?? readString(questionnaire.id);
}

function hasRequestIdentifiers(entry: {
  campaignId: string | null;
  requestId: string | null;
  questionnaireId: string | null;
}) {
  return Boolean(entry.campaignId || entry.requestId || entry.questionnaireId);
}

function matchesRequest(args: {
  delivery: {
    campaignId: string | null;
    requestId: string | null;
    questionnaireId: string | null;
  };
  response: {
    campaignId: string | null;
    requestId: string | null;
    questionnaireId: string | null;
  };
}) {
  if (args.delivery.campaignId && args.delivery.campaignId === args.response.campaignId) return true;
  if (args.delivery.requestId && args.delivery.requestId === args.response.requestId) return true;
  if (args.delivery.campaignId || args.delivery.requestId) return false;
  if (args.delivery.questionnaireId) return args.delivery.questionnaireId === args.response.questionnaireId;
  return !hasRequestIdentifiers(args.delivery) && !hasRequestIdentifiers(args.response);
}

function listOperatorWorkspaceEventTypesWithFounderHelp() {
  return [...new Set([
    ...listOperatorWorkspaceEventTypes(),
    "founder_requested_help",
  ])];
}

function normalizeOperatorWorkspaceEvent(args: {
  id?: string | null;
  createdAt: string | null;
  payload: unknown;
  portalId: string;
  rawEventType: string | null;
}) {
  if (args.rawEventType !== "founder_requested_help") {
    return {
      id: args.id ?? null,
      portalId: args.portalId,
      eventType: args.rawEventType,
      payload: args.payload,
      createdAt: args.createdAt,
    };
  }

  const payload = asRecord(args.payload);
  return {
    id: args.id ?? null,
    portalId: args.portalId,
    eventType: "founder_context_submitted",
    payload: {
      ...payload,
      originalEventType: args.rawEventType,
      summary: readString(payload.summary)
        ?? readString(payload.requestTitle)
        ?? readString(payload.requestDescription)
        ?? "Founder submitted a help request for review.",
    },
    createdAt: args.createdAt,
  };
}

export function countPendingFounderResponses(events: ReadonlyArray<{
  id?: string | null;
  portalId: string;
  eventType: string | null;
  createdAt: string | null;
  payload?: unknown;
}>) {
  const latestSentByPortalId = new Map<string, (typeof events)[number]>();
  const respondedPortalIds = new Set<string>();

  for (const event of events) {
    if (event.eventType === "founder_notification_delivery_sent" && event.createdAt) {
      const current = latestSentByPortalId.get(event.portalId);
      if (!current?.createdAt || compareIso(current.createdAt, event.createdAt) < 0) {
        latestSentByPortalId.set(event.portalId, event);
      }
    }
  }

  for (const event of events) {
    if (
      (event.eventType === "founder_questionnaire_submitted"
        || event.eventType === "founder_context_submitted"
        || event.eventType === "founder_portal_updated"
        || event.eventType === "founder_ai_enrichment_confirmed")
      && event.createdAt
    ) {
      const delivery = latestSentByPortalId.get(event.portalId);
      if (!delivery?.createdAt || compareIso(delivery.createdAt, event.createdAt) > 0) {
        continue;
      }
      const deliveryPayload = asRecord(delivery.payload);
      const eventPayload = asRecord(event.payload);
      if (matchesRequest({
        delivery: {
          campaignId: readRequestIdentifier(deliveryPayload, "campaignId"),
          requestId: readRequestIdentifier(deliveryPayload, "requestId") ?? delivery.id ?? null,
          questionnaireId: readQuestionnaireId(deliveryPayload),
        },
        response: {
          campaignId: readRequestIdentifier(eventPayload, "campaignId"),
          requestId: readRequestIdentifier(eventPayload, "requestId"),
          questionnaireId: readQuestionnaireId(eventPayload),
        },
      })) {
        respondedPortalIds.add(event.portalId);
      }
    }
  }

  return [...latestSentByPortalId.keys()].filter((portalId) => !respondedPortalIds.has(portalId)).length;
}

export async function loadOperatorWorkspacePortalsAndEvents(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data: portals, error: portalsError } = await args.db
    .from("engagements")
    .select("id, slug, name, updated_at, portal_state, portal_state_gated, share_token, share_token_expires_at, share_token_revoked_at")
    .eq("tenant_id", args.tenantId)
    .neq("phase", "archived")
    .order("updated_at", { ascending: false });

  if (portalsError) {
    throw new Error(portalsError.message || "Failed to load operator workspace portals");
  }

  const portalRows = ((portals ?? []) as Array<Record<string, unknown>>).map((portal) => ({
    id: String(portal.id),
    slug: readString(portal.slug) ?? String(portal.id),
    name: readString(portal.name),
    updatedAt: readString(portal.updated_at),
    portalState: loadPortalStateForViewer({
      portalState: portal.portal_state,
      portalStateGated: portal.portal_state_gated,
      viewer: {
        actorClass: "operator_owner",
      },
    }),
    shareToken: readString(portal.share_token),
    shareTokenExpiresAt: readString(portal.share_token_expires_at),
    shareTokenRevokedAt: readString(portal.share_token_revoked_at),
  }));

  const portalIds = portalRows.map((portal) => portal.id);
  const { data: events, error: eventsError } = portalIds.length > 0
    ? await args.db
        .from("engagement_events")
        .select("id, engagement_id, event_type, payload, created_at")
        .in("engagement_id", portalIds)
        .in("event_type", listOperatorWorkspaceEventTypesWithFounderHelp())
        .order("created_at", { ascending: false })
    : { data: [], error: null };

  if (eventsError) {
    throw new Error(eventsError.message || "Failed to load operator workspace activity events");
  }

  const normalizedEvents = ((events ?? []) as Array<Record<string, unknown>>).map((event) => normalizeOperatorWorkspaceEvent({
    portalId: String(event.engagement_id),
    id: readString(event.id),
    rawEventType: readString(event.event_type),
    payload: event.payload,
    createdAt: readString(event.created_at),
  }));

  return {
    portalRows,
    portalIds,
    normalizedEvents,
  };
}
