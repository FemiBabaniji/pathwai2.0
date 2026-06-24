import type { SupabaseClient } from "@supabase/supabase-js";
import type { FounderEditableWidgetId, FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  buildUpdatedAcceleratorPortalStateWriteBundle,
  type AcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";
import { applyPortfolioDraftMutation } from "./reducer";
import { applyPortfolioStoredStateMutation, type PortfolioStoredState } from "./provenance";
import { resolveOperatorOverrideCanonicalPaths } from "./conflicts";
import type { PortfolioMutationSource } from "./schema";
import {
  formatPortfolioSourceLabel,
  resolvePortfolioMutationPersistenceMode,
  resolvePortfolioRecordEvidenceSource,
  resolvePortfolioSourceTrustTier,
} from "./source-policy";
import { syncAcceleratorRecordFromPortalSnapshot } from "@/lib/accelerator/records/service";
import {
  applyAtomicAcceleratorPortalMutation,
  type AcceleratorAtomicMutationEvent,
  type AcceleratorAtomicMutationBackgroundJob,
} from "./apply-atomic-accelerator-portal-mutation";
import { persistTenantPortfolioIndexProjection } from "@/lib/accelerator/background-jobs/tenant-index-projections";
import { loadTenantPortfolioIndexFromPublishedPortals } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { buildAcceleratorProfileMutationBlockStream } from "@/lib/accelerator/portal-block-stream";
import { asRecord, resolveFounderProfileMutationStartupName } from "./dispatch-founder-profile-mutation-helpers";
import {
  createProductionSupabasePrimitiveRunStore,
  resolveProductionAcceleratorPrimitiveRecordingMode,
  runAcceleratorPrimitive,
  type AcceleratorPrimitiveActorClass,
} from "@/lib/accelerator/primitives";
import { revalidateAcceleratorPrimitiveCacheTags } from "@/lib/server/next-data-cache";

export type DispatchFounderProfileMutationResult = {
  nextProfile: FounderProfileDraft;
  portalState: unknown;
  startupName: string;
  changedCanonicalPaths: readonly string[];
  updatedAt: string;
  eventId: string | null;
  eventIds: readonly string[];
};

export async function dispatchFounderProfileMutation(args: DispatchFounderProfileMutationArgs) {
  const tenantId = typeof args.context.portal.tenant_id === "string"
    ? args.context.portal.tenant_id
    : null;
  if (!tenantId) {
    throw new Error("Portal tenant could not be resolved for founder profile mutation");
  }

  return runAcceleratorPrimitive<unknown, DispatchFounderProfileMutationResult>({
    primitiveId: "accelerator.mutate.profile",
    actor: {
      actorId: args.actorId,
      actorClass: resolveProfileMutationActorClass(args),
      tenantId,
      portalId: args.context.portal.id,
    },
    scope: {
      tenantId,
      portalId: args.context.portal.id,
      requestedSurface: resolveProfileMutationSurface(args),
      sourceEventId: `${args.eventType}:${args.at ?? "now"}:${args.widgetId ?? "all"}`,
    },
    input: {
      source: args.source,
      widgetId: args.widgetId,
      eventType: args.eventType,
      actorType: args.actorType ?? "user",
      updateKeys: Object.keys(args.updates).sort(),
      summary: args.summary,
    },
    store: createProductionSupabasePrimitiveRunStore(args.db),
    recordingMode: resolveProductionAcceleratorPrimitiveRecordingMode(),
    invalidateCache: revalidateAcceleratorPrimitiveCacheTags,
    handler: () => dispatchFounderProfileMutationImpl(args),
  });
}

export type DispatchFounderProfileMutationArgs = {
  db: SupabaseClient;
  context: AcceleratorPortalContext;
  currentDraft: FounderProfileDraft;
  basePortfolioState?: PortfolioStoredState | null;
  widgetId: FounderEditableWidgetId | null;
  updates: Partial<FounderProfileDraft>;
  source: Extract<PortfolioMutationSource, "founder_portal_update" | "operator_update" | "ai_enrichment">;
  markOperatorOverrides?: boolean;
  summary: string;
  eventType: string;
  actorId: string;
  actorType?: "user" | "system" | "operator";
  at?: string | null;
  additionalPatch?: unknown;
  additionalEvents?: readonly AcceleratorAtomicMutationEvent[];
  additionalBackgroundJobs?: readonly AcceleratorAtomicMutationBackgroundJob[];
  buildEventPayload: (args: {
    nextProfile: FounderProfileDraft;
    startupName: string;
    changedCanonicalPaths: readonly string[];
  }) => Record<string, unknown>;
};

function resolveProfileMutationActorClass(args: DispatchFounderProfileMutationArgs): AcceleratorPrimitiveActorClass {
  if (args.actorType === "system") return "system";
  if (args.actorType === "operator" || args.source === "operator_update") return "operator";
  if (args.source === "ai_enrichment") return "ai";
  return "founder";
}

function resolveProfileMutationSurface(args: DispatchFounderProfileMutationArgs) {
  if (args.source === "operator_update") return "operator" as const;
  if (args.source === "ai_enrichment") return "ai" as const;
  return "portal" as const;
}

async function dispatchFounderProfileMutationImpl(args: DispatchFounderProfileMutationArgs) : Promise<DispatchFounderProfileMutationResult> {
  const updatedAt = args.at ?? new Date().toISOString();
  const persistenceMode = resolvePortfolioMutationPersistenceMode(args.source);
  if (persistenceMode !== "apply_directly") {
    throw new Error(`Source ${args.source} must persist through the proposal queue before applying profile updates`);
  }
  const mutation = applyPortfolioDraftMutation({
    currentDraft: args.currentDraft,
    event: {
      kind: "draft_updated",
      source: args.source,
      widgetId: args.widgetId,
      updates: args.updates,
      summary: args.summary,
      at: updatedAt,
    },
  });
  const nextProfile = mutation.nextDraft;
  const startupName = resolveFounderProfileMutationStartupName({
    profile: nextProfile,
    context: args.context,
  });
  const nextPortfolioState = applyPortfolioStoredStateMutation({
    storedState: args.basePortfolioState ?? args.context.snapshot?.portfolioState ?? null,
    source: args.source,
    changedCanonicalPaths: mutation.changedCanonicalPaths,
    operatorOverrideCanonicalPaths: args.markOperatorOverrides
      ? resolveOperatorOverrideCanonicalPaths({
          currentDraft: args.currentDraft,
          changedDraftKeys: mutation.changedDraftKeys,
          storedState: args.basePortfolioState ?? args.context.snapshot?.portfolioState ?? null,
        })
      : [],
    at: updatedAt,
    summary: args.summary,
    widgetId: args.widgetId,
  });
  const combinedPatch = {
    ...asRecord(mutation.patch),
    ...asRecord(args.additionalPatch),
  };
  const portalStateBundle = buildUpdatedAcceleratorPortalStateWriteBundle({
    context: args.context,
    patch: combinedPatch,
    portalName: startupName,
    updateSource: args.source,
    portfolioState: nextPortfolioState,
  });
  const { portalState, portalStateGated } = portalStateBundle;
  const tenantId = typeof args.context.portal.tenant_id === "string"
    ? args.context.portal.tenant_id
    : null;
  if (!tenantId) {
    throw new Error("Portal tenant could not be resolved for founder profile mutation");
  }

  const eventPayload = args.buildEventPayload({
    nextProfile,
    startupName,
    changedCanonicalPaths: mutation.changedCanonicalPaths,
  });
  const portalBlockStream = buildAcceleratorProfileMutationBlockStream({
    portalId: args.context.portal.id,
    tenantId,
    source: args.source,
    widgetId: args.widgetId,
    updates: args.updates,
    changedCanonicalPaths: mutation.changedCanonicalPaths,
    summary: args.summary,
    generatedAt: updatedAt,
  });
  const recordEvidenceSource = resolvePortfolioRecordEvidenceSource(args.source);
  if (!recordEvidenceSource) {
    throw new Error(`Source ${args.source} does not map to a direct records evidence source`);
  }
  const sourceTrustTier = resolvePortfolioSourceTrustTier(args.source);
  const tenantIndexRefreshIdempotencyKey = `accelerator.tenant-index.refresh:${args.context.portal.id}:${updatedAt}:${args.eventType}`;
  const recordProjectionRefreshIdempotencyKey = `accelerator.records.projection.refresh:${args.context.portal.id}:${updatedAt}:${args.eventType}`;
  const recordCrawlRefreshIdempotencyKey = `accelerator.records.crawl.refresh:${args.context.portal.id}:${updatedAt}:${args.eventType}`;
  const mutationResult = await applyAtomicAcceleratorPortalMutation({
    db: args.db,
    engagementId: args.context.portal.id,
    tenantId,
    portalName: startupName,
    portalState,
    portalStateGated,
    events: [
      {
        eventType: args.eventType,
        payload: {
          portfolioMutationSource: args.source,
          portfolioMutationSourceLabel: formatPortfolioSourceLabel(args.source),
          portfolioMutationTrustTier: sourceTrustTier,
          ...eventPayload,
          portalBlockStream,
          portalBlockStreamVersion: portalBlockStream.version,
        },
        actorId: args.actorId,
        actorType: args.actorType ?? "user",
      },
      ...(args.additionalEvents ?? []),
    ],
    backgroundJobs: [
      {
        jobType: "accelerator.tenant-index.refresh",
        payload: {
          tenantId,
          portalId: args.context.portal.id,
          reason: args.eventType,
          triggerEventType: args.eventType,
        },
        tenantId,
        idempotencyKey: tenantIndexRefreshIdempotencyKey,
      },
      {
        jobType: "accelerator.records.projection.refresh",
        payload: {
          tenantId,
          portalId: args.context.portal.id,
          reason: args.eventType,
          triggerEventType: args.eventType,
        },
        tenantId,
        idempotencyKey: recordProjectionRefreshIdempotencyKey,
      },
      {
        jobType: "accelerator.records.crawl.refresh",
        payload: {
          tenantId,
          portalId: args.context.portal.id,
          reason: args.eventType,
        },
        tenantId,
        idempotencyKey: recordCrawlRefreshIdempotencyKey,
      },
      ...(args.additionalBackgroundJobs ?? []),
    ],
  });
  const eventId = mutationResult.eventIds[0] ?? null;

  try {
    await syncAcceleratorRecordFromPortalSnapshot({
      db: args.db,
      tenantId,
      portalId: args.context.portal.id,
      portalSlug: null,
      portalName: startupName,
      founderClaimed: args.context.claimState?.founderClaimed ?? false,
      updatedAt,
      actorId: args.actorId,
      actorType: (args.actorType ?? "user") === "system"
        ? "system"
        : (args.actorType ?? "user") === "operator"
          ? "operator"
          : "user",
      source: recordEvidenceSource,
      summary: args.summary,
      metadataJson: {
        eventId,
        eventType: args.eventType,
        source: args.source,
        sourceLabel: formatPortfolioSourceLabel(args.source),
        sourceTrustTier,
        widgetId: args.widgetId,
        changedCanonicalPaths: mutation.changedCanonicalPaths,
        eventPayload,
        portalBlockStream,
        portalBlockStreamVersion: portalBlockStream.version,
      },
      externalSourceId: eventId,
      explicitChangedPaths: mutation.changedCanonicalPaths,
      portalState,
      portalStateGated,
    });
  } catch (error) {
    console.error("[dispatch-founder-profile-mutation] records sync failed:", error);
  }

  try {
    const nextIndex = await loadTenantPortfolioIndexFromPublishedPortals({
      db: args.db,
      tenantId,
    });

    if (nextIndex) {
      await persistTenantPortfolioIndexProjection({
        db: args.db,
        index: {
          ...nextIndex,
          source: "controller_projection",
        },
        reason: args.eventType,
        triggerEventType: args.eventType,
        portalId: args.context.portal.id,
      });
    }
  } catch (error) {
    console.error("[dispatch-founder-profile-mutation] tenant index sync failed:", error);
  }

  return {
    nextProfile,
    portalState,
    startupName,
    changedCanonicalPaths: mutation.changedCanonicalPaths,
    updatedAt,
    eventId,
    eventIds: mutationResult.eventIds,
  };
}
