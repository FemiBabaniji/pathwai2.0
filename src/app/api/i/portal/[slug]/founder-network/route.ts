import { ANALYTICS_HEALTH_EVENT_TYPES } from "@/lib/immigration/analytics-health";
import { requestAnalyticsHealthRefresh } from "@/lib/immigration/background-jobs/request-analytics-health-refresh";
import { loadPersistedTenantCapabilityProjection } from "@/lib/immigration/background-jobs/tenant-capability-projections";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/immigration/admin-settings";
import {
  buildFounderNetworkMatches,
  buildFounderNetworkMatchesForPortal,
  composeFounderNetworkAnswer,
  inferFounderNetworkMatches,
} from "@/lib/immigration/founder-network";
import {
  loadFounderPortalEditingSession,
  type FounderPortalEditingSession,
} from "@/lib/immigration/founder-portal-session";
import { loadTenantRolloutEvaluation } from "@/lib/immigration/rollout-experiments";
import {
  buildTenantPortfolioIndexRecord,
  loadTenantPortfolioIndex,
} from "@/lib/immigration/tenant-controller";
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
