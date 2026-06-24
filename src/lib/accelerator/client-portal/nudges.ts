import {
  buildAcceleratorSourceEvent,
  patchAcceleratorPortalObject,
  persistAcceleratorSourceEvent,
  type AcceleratorPortalObject,
  type AcceleratorPortalObjectEvent,
  type AcceleratorSourceEvent,
  type AcceleratorSourceEventStore,
} from "@/lib/accelerator/object-system";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type { ClientPortalDashboardRelease } from "./dashboard-releases";

export const ACCELERATOR_CLIENT_PORTAL_NUDGE_SCHEMA = "accelerator.client_portal.nudge_request";
export const ACCELERATOR_CLIENT_PORTAL_NUDGE_VERSION = 1;

export type ClientPortalNudgeStatus = "queued" | "sent" | "viewed" | "completed" | "expired" | "stale";
export type ClientPortalNudgeAction = "upload_document" | "answer_form" | "update_profile" | "review_resource" | "confirm_next_step";

export type ClientPortalNudgeRequest = {
  schema: typeof ACCELERATOR_CLIENT_PORTAL_NUDGE_SCHEMA;
  version: typeof ACCELERATOR_CLIENT_PORTAL_NUDGE_VERSION;
  nudgeId: string;
  tenantId: string;
  portalId: string | null;
  objectId: string;
  objectClass: AcceleratorPortalObject["objectClass"];
  reason: string;
  requestedAction: ClientPortalNudgeAction;
  dueAt: string | null;
  status: ClientPortalNudgeStatus;
  primitiveId: "accelerator.nudge.request";
  releaseId: string;
};

export type ClientPortalNudgeDelivery = {
  deliveryId: string;
  nudgeId: string;
  channel: "portal_task" | "email" | "slack" | "discord" | "operator_queue" | "mcp_warning";
  status: Extract<ClientPortalNudgeStatus, "sent" | "viewed" | "completed" | "expired" | "stale">;
  deliveredAt: string;
};

export type ClientPortalNudgeCompletion = {
  nudge: ClientPortalNudgeRequest;
  sourceEvent: AcceleratorSourceEvent;
  object: AcceleratorPortalObject;
  objectEvent: AcceleratorPortalObjectEvent;
};

export function buildClientPortalNudgeRequest(args: {
  object: AcceleratorPortalObject;
  release: ClientPortalDashboardRelease;
  reason: string;
  requestedAction: ClientPortalNudgeAction;
  dueAt?: string | null;
}) {
  const hash = hashAcceleratorPrimitiveValue({
    objectId: args.object.objectId,
    releaseId: args.release.blueprintReleaseId,
    reason: args.reason,
    requestedAction: args.requestedAction,
  });

  return {
    schema: ACCELERATOR_CLIENT_PORTAL_NUDGE_SCHEMA,
    version: ACCELERATOR_CLIENT_PORTAL_NUDGE_VERSION,
    nudgeId: `portal_nudge_${hash.slice(0, 24)}`,
    tenantId: args.object.tenantId,
    portalId: args.object.portalId,
    objectId: args.object.objectId,
    objectClass: args.object.objectClass,
    reason: args.reason,
    requestedAction: args.requestedAction,
    dueAt: args.dueAt ?? null,
    status: "queued",
    primitiveId: "accelerator.nudge.request",
    releaseId: args.release.blueprintReleaseId,
  } satisfies ClientPortalNudgeRequest;
}

export function buildClientPortalNudgeDelivery(args: {
  nudge: ClientPortalNudgeRequest;
  channel: ClientPortalNudgeDelivery["channel"];
  status?: ClientPortalNudgeDelivery["status"];
  deliveredAt?: string | null;
}) {
  return {
    deliveryId: `portal_nudge_delivery_${hashAcceleratorPrimitiveValue(args).slice(0, 24)}`,
    nudgeId: args.nudge.nudgeId,
    channel: args.channel,
    status: args.status ?? "sent",
    deliveredAt: args.deliveredAt ?? new Date().toISOString(),
  } satisfies ClientPortalNudgeDelivery;
}

export async function completeClientPortalNudge(args: {
  nudge: ClientPortalNudgeRequest;
  object: AcceleratorPortalObject;
  responsePayload: Record<string, unknown>;
  sourceEventStore: AcceleratorSourceEventStore;
  primitiveRunId: string;
  completedAt?: string | null;
}): Promise<ClientPortalNudgeCompletion> {
  const completedAt = args.completedAt ?? new Date().toISOString();
  const sourceEvent = buildAcceleratorSourceEvent({
    sourceKind: sourceKindForNudge(args.nudge.requestedAction),
    tenantId: args.nudge.tenantId,
    portalId: args.nudge.portalId,
    externalId: args.nudge.nudgeId,
    acceptedAt: completedAt,
    normalizedPayload: {
      ...args.responsePayload,
      nudgeId: args.nudge.nudgeId,
      requestedAction: args.nudge.requestedAction,
      completedAt,
    },
  });
  await persistAcceleratorSourceEvent(args.sourceEventStore, sourceEvent);
  const patched = patchAcceleratorPortalObject({
    object: args.object,
    sourceEventId: sourceEvent.sourceEventId,
    primitiveRunId: args.primitiveRunId,
    releaseId: args.nudge.releaseId,
    patch: {
      lastNudgeCompletedAt: completedAt,
      lastNudgeId: args.nudge.nudgeId,
      ...args.responsePayload,
    },
    occurredAt: completedAt,
  });

  return {
    nudge: { ...args.nudge, status: "completed" },
    sourceEvent,
    object: patched.object,
    objectEvent: patched.event,
  };
}

function sourceKindForNudge(action: ClientPortalNudgeAction) {
  return action === "upload_document" ? "portal_upload" : "portal_form";
}
