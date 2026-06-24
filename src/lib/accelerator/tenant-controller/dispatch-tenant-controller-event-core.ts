import type { TrustPolicyActorClass } from "@/lib/accelerator/trust-policy";
import type {
  TenantControllerEventActor,
  TenantControllerEventDispatchResult,
  TenantControllerEventRequest,
  TenantControllerInsight,
  TenantFounderMatchEdge,
} from "./schema";

export function readTenantControllerEventString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function sortUniqueTenantControllerStrings(values: ReadonlyArray<string | null | undefined>) {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const value of values) {
    if (typeof value !== "string") continue;
    const nextValue = value.trim();
    if (!nextValue) continue;
    const key = nextValue.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(nextValue);
  }

  return normalized.sort((left, right) => left.localeCompare(right));
}

export function resolveTenantControllerGeneratedAt(value: string | null | undefined) {
  return value ?? new Date().toISOString();
}

export function resolveTenantControllerActor(args: {
  actor?: TenantControllerEventActor;
  inferenceMode?: TenantControllerInsight["inferenceMode"] | TenantFounderMatchEdge["inferenceMode"] | null;
}) : TenantControllerEventActor {
  if (args.actor) {
    return {
      type: args.actor.type,
      id: readTenantControllerEventString(args.actor.id) ?? null,
    };
  }

  if (args.inferenceMode === "ai" || args.inferenceMode === "hybrid") {
    return {
      type: "ai",
      id: null,
    };
  }

  return {
    type: "system",
    id: null,
  };
}

export function resolveTenantControllerPortalEventType(event: TenantControllerEventRequest) {
  switch (event.kind) {
    case "TENANT_INDEX_REFRESH_REQUESTED":
      return "tenant_controller_index_refresh_requested";
    case "TENANT_MATCHES_RECOMPUTED":
      return "tenant_controller_matches_recomputed";
    case "TENANT_INSIGHT_PROPOSED":
      return "tenant_controller_insight_proposed";
    case "TENANT_PORTAL_ENRICHMENT_REQUESTED":
      return "tenant_controller_portal_enrichment_requested";
  }
}

export function resolveTenantControllerPortalEventActorType(actor: TenantControllerEventActor) {
  switch (actor.type) {
    case "operator":
      return "user";
    case "ai":
      return "ai";
    case "system":
    default:
      return "system";
  }
}

export function resolveTenantControllerTargetPortalIds(event: TenantControllerEventRequest) {
  return event.targetPortalIds.length > 0
    ? [...event.targetPortalIds]
    : [...event.relatedPortalIds];
}

export function buildTenantControllerDispatchFailure(
  event: TenantControllerEventRequest,
  status: number,
  error: string,
): TenantControllerEventDispatchResult {
  return {
    ok: false,
    status,
    error,
    tenantId: event.tenantId,
    kind: event.kind,
    writePolicy: event.writePolicy,
  };
}

export function buildTenantControllerEventSummary(args: {
  kind: TenantControllerEventRequest["kind"];
  tenantId: string;
  summary: string;
}) {
  return readTenantControllerEventString(args.summary)
    ?? `${args.kind} for tenant ${args.tenantId}`;
}

export function buildTenantControllerPortalEventPayload(
  event: TenantControllerEventRequest,
  targetPortalId: string,
) {
  return {
    tenantControllerEventKind: event.kind,
    tenantId: event.tenantId,
    writePolicy: event.writePolicy,
    relatedPortalIds: [...event.relatedPortalIds],
    targetPortalIds: [...event.targetPortalIds],
    targetPortalId,
    summary: event.summary,
    generatedAt: event.generatedAt,
    payload: event.payload,
  };
}

export function resolveTenantControllerTrustPolicyActorClass(
  actor: TenantControllerEventActor,
): TrustPolicyActorClass | null {
  switch (actor.type) {
    case "ai":
      return "ai_system";
    case "system":
      return "automation_account";
    default:
      return null;
  }
}
