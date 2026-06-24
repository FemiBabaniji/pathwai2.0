import type {
  TenantControllerEventActor,
  TenantControllerEventRequest,
  TenantControllerInsight,
  TenantControllerRecommendation,
  TenantControllerWritePolicy,
  TenantFounderMatchEdge,
} from "./schema";
import {
  buildTenantControllerEventSummary,
  readTenantControllerEventString,
  resolveTenantControllerActor,
  resolveTenantControllerGeneratedAt,
  sortUniqueTenantControllerStrings,
} from "./dispatch-tenant-controller-event-core";

export function buildTenantIndexRefreshRequestedEvent(args: {
  tenantId: string;
  reason: string;
  relatedPortalIds?: ReadonlyArray<string>;
  targetPortalIds?: ReadonlyArray<string>;
  generatedAt?: string | null;
  writePolicy?: TenantControllerWritePolicy;
  actor?: TenantControllerEventActor;
}) : TenantControllerEventRequest {
  const relatedPortalIds = sortUniqueTenantControllerStrings(args.relatedPortalIds ?? []);
  const targetPortalIds = sortUniqueTenantControllerStrings(args.targetPortalIds ?? relatedPortalIds);
  const generatedAt = resolveTenantControllerGeneratedAt(args.generatedAt);
  const reason = readTenantControllerEventString(args.reason) ?? "Tenant portfolio index refresh requested.";

  return {
    tenantId: args.tenantId,
    kind: "TENANT_INDEX_REFRESH_REQUESTED",
    actor: resolveTenantControllerActor({
      actor: args.actor,
    }),
    summary: `Request tenant portfolio index refresh: ${reason}`,
    relatedPortalIds,
    targetPortalIds,
    generatedAt,
    writePolicy: args.writePolicy ?? "propose_only",
    payload: {
      reason,
    },
  };
}

export function buildTenantMatchesRecomputedEvent(args: {
  tenantId: string;
  matchEdges: ReadonlyArray<TenantFounderMatchEdge>;
  recordCount: number;
  relatedPortalIds?: ReadonlyArray<string>;
  targetPortalIds?: ReadonlyArray<string>;
  generatedAt?: string | null;
  writePolicy?: TenantControllerWritePolicy;
  actor?: TenantControllerEventActor;
}) : TenantControllerEventRequest {
  const inferredPortalIds = sortUniqueTenantControllerStrings([
    ...(args.relatedPortalIds ?? []),
    ...args.matchEdges.flatMap((edge) => [edge.sourcePortalId, edge.targetPortalId]),
  ]);
  const targetPortalIds = sortUniqueTenantControllerStrings(args.targetPortalIds ?? inferredPortalIds);
  const generatedAt = resolveTenantControllerGeneratedAt(args.generatedAt ?? args.matchEdges[0]?.generatedAt ?? null);

  return {
    tenantId: args.tenantId,
    kind: "TENANT_MATCHES_RECOMPUTED",
    actor: resolveTenantControllerActor({
      actor: args.actor,
      inferenceMode: args.matchEdges[0]?.inferenceMode ?? "rules",
    }),
    summary: `Recomputed ${args.matchEdges.length} tenant founder match edge${args.matchEdges.length === 1 ? "" : "s"} across ${args.recordCount} portfolio record${args.recordCount === 1 ? "" : "s"}.`,
    relatedPortalIds: inferredPortalIds,
    targetPortalIds,
    generatedAt,
    writePolicy: args.writePolicy ?? "read_only",
    payload: {
      matchCount: args.matchEdges.length,
      recordCount: args.recordCount,
    },
  };
}

export function buildTenantInsightProposedEvent(args: {
  insight: TenantControllerInsight;
  actor?: TenantControllerEventActor;
}) : TenantControllerEventRequest {
  const relatedPortalIds = sortUniqueTenantControllerStrings(args.insight.relatedPortalIds);

  return {
    tenantId: args.insight.tenantId,
    kind: "TENANT_INSIGHT_PROPOSED",
    actor: resolveTenantControllerActor({
      actor: args.actor,
      inferenceMode: args.insight.inferenceMode,
    }),
    summary: `Proposed tenant insight: ${args.insight.title}`,
    relatedPortalIds,
    targetPortalIds: [],
    generatedAt: resolveTenantControllerGeneratedAt(args.insight.generatedAt),
    writePolicy: "propose_only",
    payload: {
      capability: args.insight.capability,
      title: args.insight.title,
      summary: args.insight.summary,
      priority: args.insight.priority,
    },
  };
}

export function buildTenantPortalEnrichmentRequestedEvent(args: {
  tenantId: string;
  capability: TenantControllerRecommendation["capability"];
  action: string;
  rationale: string;
  targetPortalId: string;
  relatedPortalIds?: ReadonlyArray<string>;
  targetWidgetId?: string | null;
  generatedAt?: string | null;
  writePolicy?: TenantControllerWritePolicy;
  actor?: TenantControllerEventActor;
}) : TenantControllerEventRequest {
  const targetPortalId = readTenantControllerEventString(args.targetPortalId);
  if (!targetPortalId) {
    throw new Error("targetPortalId is required for TENANT_PORTAL_ENRICHMENT_REQUESTED events");
  }

  const relatedPortalIds = sortUniqueTenantControllerStrings([
    ...(args.relatedPortalIds ?? []),
    targetPortalId,
  ]);

  return {
    tenantId: args.tenantId,
    kind: "TENANT_PORTAL_ENRICHMENT_REQUESTED",
    actor: resolveTenantControllerActor({
      actor: args.actor,
    }),
    summary: `Requested tenant portal enrichment for ${targetPortalId}: ${args.action}`,
    relatedPortalIds,
    targetPortalIds: [targetPortalId],
    generatedAt: resolveTenantControllerGeneratedAt(args.generatedAt),
    writePolicy: args.writePolicy ?? "propose_only",
    payload: {
      capability: args.capability,
      action: args.action,
      rationale: args.rationale,
      targetPortalId,
      targetWidgetId: readTenantControllerEventString(args.targetWidgetId) ?? null,
    },
  };
}

export function buildTenantControllerEventRequestFromRecommendation(args: {
  recommendation: TenantControllerRecommendation;
  actor?: TenantControllerEventActor;
}) : TenantControllerEventRequest {
  const relatedPortalIds = sortUniqueTenantControllerStrings(args.recommendation.relatedPortalIds);
  const targetWidgetId = readTenantControllerEventString(args.recommendation.targetWidgetId) ?? null;

  if (targetWidgetId && relatedPortalIds.length === 1) {
    return buildTenantPortalEnrichmentRequestedEvent({
      tenantId: args.recommendation.tenantId,
      capability: args.recommendation.capability,
      action: args.recommendation.action,
      rationale: args.recommendation.rationale,
      targetPortalId: relatedPortalIds[0] ?? "",
      relatedPortalIds,
      targetWidgetId,
      generatedAt: args.recommendation.generatedAt,
      writePolicy: args.recommendation.writePolicy,
      actor: args.actor,
    });
  }

  return {
    tenantId: args.recommendation.tenantId,
    kind: "TENANT_INSIGHT_PROPOSED",
    actor: resolveTenantControllerActor({
      actor: args.actor,
    }),
    summary: `Proposed tenant recommendation: ${args.recommendation.action}`,
    relatedPortalIds,
    targetPortalIds: [],
    generatedAt: resolveTenantControllerGeneratedAt(args.recommendation.generatedAt),
    writePolicy: args.recommendation.writePolicy,
    payload: {
      capability: args.recommendation.capability,
      title: args.recommendation.action,
      summary: args.recommendation.rationale,
      priority: "medium",
    },
  };
}

export function buildTenantControllerEventProposalSummary(event: TenantControllerEventRequest) {
  return buildTenantControllerEventSummary({
    kind: event.kind,
    tenantId: event.tenantId,
    summary: event.summary,
  });
}
