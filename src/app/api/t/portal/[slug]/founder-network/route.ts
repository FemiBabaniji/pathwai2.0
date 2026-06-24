import { ANALYTICS_HEALTH_EVENT_TYPES } from "@/lib/accelerator/analytics-health";
import { requestAnalyticsHealthRefresh } from "@/lib/accelerator/background-jobs/request-analytics-health-refresh";
import { loadPersistedTenantCapabilityProjection } from "@/lib/accelerator/background-jobs/tenant-capability-projections";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import {
  buildFounderNetworkMatches,
  buildFounderNetworkMatchesForPortal,
  composeFounderNetworkAnswer,
  inferFounderNetworkMatches,
} from "@/lib/accelerator/founder-network";
import {
  loadFounderPortalEditingSession,
  type FounderPortalEditingSession,
} from "@/lib/accelerator/founder-portal-session";
import { loadTenantRolloutEvaluation } from "@/lib/accelerator/rollout-experiments";
import { buildTenantPortfolioIndexRecord } from "@/lib/accelerator/tenant-controller/build-tenant-portfolio-index-record";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { createFounderNetworkRouteHandlers } from "@/lib/public-runtime/shared/founder-network-route";

type FounderNetworkTenantIndex = NonNullable<Awaited<ReturnType<typeof loadTenantPortfolioIndex>>>;
type FounderNetworkTenantIndexRecord = FounderNetworkTenantIndex["records"][number];
type FounderNetworkFeedback = Parameters<typeof buildFounderNetworkMatches>[0]["feedback"];
type FounderNetworkFeedbackEntry = NonNullable<FounderNetworkFeedback>[number];
type FounderNetworkSettings = Awaited<ReturnType<typeof loadAcceleratorAdminSettingsForTenant>>;
type FounderNetworkCapabilityProjection = NonNullable<Awaited<ReturnType<typeof loadPersistedTenantCapabilityProjection>>>;
type FounderNetworkMatchEdges = FounderNetworkCapabilityProjection["matchEdges"];
type FounderNetworkMatch = ReturnType<typeof buildFounderNetworkMatches>[number];
type FounderNetworkSessionContext = FounderPortalEditingSession["context"];
type FounderNetworkRolloutEvaluation = Awaited<ReturnType<typeof loadTenantRolloutEvaluation>>;
type FounderNetworkQueryResult = Awaited<ReturnType<typeof inferFounderNetworkMatches>>;

const buildFounderNetworkMatchesForPortalAdapter = (
  args: {
    sourcePortalId: string;
    index: FounderNetworkTenantIndex;
    edges: FounderNetworkMatchEdges | null | undefined;
    feedback: FounderNetworkFeedback;
    settings: FounderNetworkSettings;
  },
) => buildFounderNetworkMatchesForPortal({
  ...args,
  edges: args.edges ?? undefined,
});

const composeFounderNetworkAnswerAdapter = (
  args: {
    founderName: string;
    message: string | null;
    matches: readonly FounderNetworkMatch[];
  },
) => composeFounderNetworkAnswer({
  ...args,
  matches: [...args.matches],
});

export const { GET, POST } = createFounderNetworkRouteHandlers<
  FounderNetworkFeedbackEntry,
  FounderNetworkSessionContext,
  FounderNetworkTenantIndexRecord,
  FounderNetworkTenantIndex,
  FounderNetworkMatch,
  FounderNetworkSettings,
  FounderNetworkMatchEdges,
  FounderNetworkCapabilityProjection | null,
  FounderNetworkRolloutEvaluation,
  FounderNetworkQueryResult
>({
  analyticsEventTypes: ANALYTICS_HEALTH_EVENT_TYPES,
  analyticsRefreshKeyPrefix: "accelerator.analytics-health.refresh",
  buildFounderNetworkMatches,
  buildFounderNetworkMatchesForPortal: buildFounderNetworkMatchesForPortalAdapter,
  composeFounderNetworkAnswer: composeFounderNetworkAnswerAdapter,
  inferFounderNetworkMatches,
  loadFounderPortalEditingSession,
  loadTenantRolloutEvaluation,
  buildTenantPortfolioIndexRecord,
  loadTenantPortfolioIndex,
  loadPersistedTenantCapabilityProjection,
  loadAcceleratorAdminSettingsForTenant,
  requestAnalyticsHealthRefresh,
});
