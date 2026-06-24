import type { SupabaseClient } from "@supabase/supabase-js";
import { buildAnalyticsHealthDashboardSummary } from "@/lib/accelerator/analytics-health";
import {
  groupPersistedPortfolioProposalProjectionsByPortalId,
} from "@/lib/accelerator/background-jobs/proposal-projections";
import type { PortfolioProvenanceViewer } from "@/lib/accelerator/portfolio/provenance";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import {
  buildTenantRolloutHealthSummary,
} from "@/lib/accelerator/rollout-experiments";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import { buildOperatorJourneyAudits } from "@/lib/accelerator/system-connection";
import { resolveAcceleratorPortfolioViewer } from "@/lib/accelerator/portfolio/viewer-state";
import { loadOperatorWorkspaceTenantHealthSummary } from "@/lib/accelerator/operator-workspace/tenant-health";
import {
  countPendingFounderResponses,
  loadOperatorWorkspacePortalsAndEvents,
} from "./load-helpers";
import { loadOperatorWorkspaceSnapshotDependencies } from "./load-snapshot-dependencies";
import { buildOperatorWorkspaceSnapshot } from "./selectors";
import type { TenantPortfolioIndexAuthority } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import type { TenantRole } from "@/lib/tenant/auth";

const OPERATOR_WORKSPACE_SNAPSHOT_TTL_MS = 15 * 1000;

export async function loadOperatorWorkspaceSnapshot(args: {
  db: SupabaseClient;
  tenantId: string;
  founderProfileAuthority?: TenantPortfolioIndexAuthority;
  projectionStalenessThresholdMs?: number | null;
  viewer?: PortfolioProvenanceViewer | null;
  tenantRole?: TenantRole | null;
  includeAllScopes?: boolean;
}) {
  const founderProfileAuthority = args.founderProfileAuthority ?? "controller_projection";
  const viewer = resolveAcceleratorPortfolioViewer({
    viewer: args.viewer,
    tenantRole: args.tenantRole,
    includeAllScopes: args.includeAllScopes,
  });
  const viewerScopeCacheKey = JSON.stringify({
    actorClass: viewer.actorClass,
    scopes: [...viewer.fieldScopes].sort(),
    accessGates: [...viewer.accessGates].sort(),
  });
  return readThroughRuntimeCache(
    buildRuntimeCacheKey([
      "operator-workspace-snapshot",
      args.tenantId,
      founderProfileAuthority,
      args.projectionStalenessThresholdMs ?? null,
      viewerScopeCacheKey,
    ]),
    OPERATOR_WORKSPACE_SNAPSHOT_TTL_MS,
    async () => {
      const index = await loadTenantPortfolioIndex({
        db: args.db,
        tenantId: args.tenantId,
        authority: founderProfileAuthority,
        projectionStalenessThresholdMs: args.projectionStalenessThresholdMs ?? null,
      });

      if (!index) {
        throw new Error("Failed to load operator workspace tenant portfolio index");
      }

      const { portalRows, portalIds, normalizedEvents } = await loadOperatorWorkspacePortalsAndEvents({
        db: args.db,
        tenantId: args.tenantId,
      });
      const {
        adminSettings,
        airtableFounderIntake,
        analyticsSnapshot,
        automationRequests,
        automationRules,
        capabilityProjection,
        founderCampaignRuns,
        founderCampaignTemplates,
        founderHistoryProjections,
        intakeReviews,
        mentorRecommendations,
        mentorRegistry,
        notificationPreset,
        onboardingState,
        productConfig,
        proposalProjections,
        recordSnapshots,
        rollout,
        staleSignals,
      } = await loadOperatorWorkspaceSnapshotDependencies({
        db: args.db,
        tenantId: args.tenantId,
        tenant: index.tenant,
        portalIds,
      });
      const workspaceSnapshot = buildOperatorWorkspaceSnapshot({
        index,
        portals: portalRows,
        events: normalizedEvents,
        proposalProjectionsByPortalId: groupPersistedPortfolioProposalProjectionsByPortalId(proposalProjections),
        founderHistoryByPortalId: new Map(
          founderHistoryProjections.map((projection) => [projection.portalId, projection] as const),
        ),
        recordSnapshotsByPortalId: new Map(recordSnapshots.map((snapshot) => [snapshot.portalId ?? "", snapshot] as const)),
        staleSignals,
        mentors: mentorRegistry.mentors,
        mentorAssignments: mentorRegistry.assignments,
        matchEdges: capabilityProjection?.matchEdges,
        productConfig,
        notificationPreset,
        insights: capabilityProjection?.insights,
        recommendations: mentorRegistry.mentors.length > 0
          ? undefined
          : capabilityProjection?.recommendations,
        automationRequests,
        intakeReviews,
        mentorRecommendations,
        founderCampaignTemplates,
        founderCampaignRuns,
        onboardingState,
        adminSettings,
        viewer,
      });
      const blockedDeliveryCount = normalizedEvents.filter((event) => (
        event.eventType === "founder_notification_delivery_failed"
        || event.eventType === "founder_notification_delivery_suppressed"
      )).length;
      const pendingFounderResponseCount = countPendingFounderResponses(normalizedEvents);
      const tenantHealthSummary = await loadOperatorWorkspaceTenantHealthSummary({
        db: args.db,
        tenantId: args.tenantId,
        capabilityProjectionGeneratedAt: capabilityProjection?.generatedAt ?? null,
        capabilityProjectionIndexGeneratedAt: capabilityProjection?.indexGeneratedAt ?? null,
        analyticsSnapshotGeneratedAt: analyticsSnapshot?.generatedAt ?? null,
      });
      const connectionSummary = buildOperatorJourneyAudits({
        reviewTaskCount: workspaceSnapshot.reviewTasks.length,
        recordsNeedingAttention: workspaceSnapshot.records.filter((record) => (
          record.status === "needs_attention"
          || record.status === "blocked"
          || record.status === "in_review"
        )).length,
        blockedDeliveryCount,
        pendingFounderResponseCount,
        staleProfileCount: analyticsSnapshot?.founderProfiles.filter((profile) => profile.stale).length
          ?? workspaceSnapshot.records.filter((record) => record.attentionReasons.some((reason) => reason.kind === "stale_profile")).length,
        lowSignalProfileCount: analyticsSnapshot?.founderProfiles.filter((profile) => profile.lowSignal).length
          ?? workspaceSnapshot.records.filter((record) => record.attentionReasons.some((reason) => reason.kind === "sparse_profile")).length,
        analyticsSummaryGeneratedAt: analyticsSnapshot?.generatedAt ?? null,
        rolloutState: rollout.rolloutState,
        founderRecommendationPanelEnabled: rollout.features.operator_recommendation_panel?.enabled ?? true,
        hasProductConfig: Boolean(productConfig),
      });

      return {
        ...workspaceSnapshot,
        connectionSummary,
        tenantHealthSummary,
        analyticsSummary: analyticsSnapshot
          ? buildAnalyticsHealthDashboardSummary(analyticsSnapshot)
          : workspaceSnapshot.analyticsSummary,
        rolloutSummary: {
          rollout,
          automationRules,
          health: buildTenantRolloutHealthSummary({
            snapshot: analyticsSnapshot,
            rollout,
          }),
          airtableFounderIntake,
        },
      };
    },
  );
}
