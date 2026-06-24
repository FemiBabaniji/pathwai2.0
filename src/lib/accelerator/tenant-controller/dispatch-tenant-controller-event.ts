import type { SupabaseClient } from "@supabase/supabase-js";
import { buildTenantControllerTrustPolicyAuditContext } from "@/lib/accelerator/trust-policy";
import type {
  TenantControllerEventDispatchResult,
  TenantControllerEventRequest,
} from "./schema";
import {
  buildTenantControllerDispatchFailure,
  buildTenantControllerPortalEventPayload,
  readTenantControllerEventString,
  resolveTenantControllerPortalEventActorType,
  resolveTenantControllerPortalEventType,
  resolveTenantControllerTargetPortalIds,
  resolveTenantControllerTrustPolicyActorClass,
} from "./dispatch-tenant-controller-event-core";
export {
  buildTenantControllerEventProposalSummary,
  buildTenantControllerEventRequestFromRecommendation,
  buildTenantIndexRefreshRequestedEvent,
  buildTenantInsightProposedEvent,
  buildTenantMatchesRecomputedEvent,
  buildTenantPortalEnrichmentRequestedEvent,
} from "./dispatch-tenant-controller-event-builders";

export async function dispatchTenantControllerEvent(args: {
  db?: SupabaseClient | { rpc: SupabaseClient["rpc"] };
  event: TenantControllerEventRequest;
}) : Promise<TenantControllerEventDispatchResult> {
  if (args.event.writePolicy === "read_only") {
    return buildTenantControllerDispatchFailure(
      args.event,
      400,
      "read_only tenant-controller events cannot be dispatched or proposed as write-capable actions",
    );
  }

  if (args.event.writePolicy === "propose_only") {
    return {
      ok: true,
      tenantId: args.event.tenantId,
      kind: args.event.kind,
      writePolicy: args.event.writePolicy,
      applied: false,
      proposed: true,
      eventIds: [],
      relatedPortalIds: [...args.event.relatedPortalIds],
      targetPortalIds: [...args.event.targetPortalIds],
    };
  }

  if (!args.db?.rpc) {
    return buildTenantControllerDispatchFailure(
      args.event,
      500,
      "A database client with rpc support is required for apply_via_portal_event events",
    );
  }

  const targetPortalIds = resolveTenantControllerTargetPortalIds(args.event);
  const trustPolicy = buildTenantControllerTrustPolicyAuditContext({
    event: args.event,
    actorClass: resolveTenantControllerTrustPolicyActorClass(args.event.actor),
  });
  if (targetPortalIds.length === 0) {
    return buildTenantControllerDispatchFailure(
      args.event,
      400,
      "apply_via_portal_event requires at least one target portal id",
    );
  }

  const eventType = resolveTenantControllerPortalEventType(args.event);
  const actorType = resolveTenantControllerPortalEventActorType(args.event.actor);
  const eventIds: string[] = [];

  for (const targetPortalId of targetPortalIds) {
    const { data, error } = await args.db.rpc("insert_engagement_event", {
      p_engagement_id: targetPortalId,
      p_event_type: eventType,
      p_payload: {
        ...buildTenantControllerPortalEventPayload(args.event, targetPortalId),
        trustPolicy,
      },
      p_actor_id: readTenantControllerEventString(args.event.actor.id) ?? null,
      p_actor_type: actorType,
    });

    if (error) {
      return buildTenantControllerDispatchFailure(
        args.event,
        500,
        error.message || `Failed to dispatch ${args.event.kind} for portal ${targetPortalId}`,
      );
    }

    if (typeof data === "string" && data.trim().length > 0) {
      eventIds.push(data);
    }
  }

  return {
    ok: true,
    tenantId: args.event.tenantId,
    kind: args.event.kind,
    writePolicy: args.event.writePolicy,
    applied: true,
    proposed: true,
    eventIds,
    relatedPortalIds: [...args.event.relatedPortalIds],
    targetPortalIds,
  };
}
