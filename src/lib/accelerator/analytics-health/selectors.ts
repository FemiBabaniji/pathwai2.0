import type {
  AnalyticsHealthDashboardSummary,
  AnalyticsHealthSnapshot,
} from "./schema";

export function buildAnalyticsHealthDashboardSummary(
  snapshot: AnalyticsHealthSnapshot,
) : AnalyticsHealthDashboardSummary {
  return {
    tenantId: snapshot.tenant.id,
    tenantName: snapshot.tenant.name,
    generatedAt: snapshot.generatedAt,
    cohortHealthScore: snapshot.tenantHealthScore.overall,
    completedPortalCount: snapshot.founderProfiles.filter((profile) => profile.completionQualified).length,
    networkReadyCount: snapshot.founderProfiles.filter((profile) => profile.strongNetworkingProfile).length,
    staleProfileCount: snapshot.founderProfiles.filter((profile) => profile.stale).length,
    lowSignalProfileCount: snapshot.founderProfiles.filter((profile) => profile.lowSignal).length,
    proposalConfirmRate: snapshot.metrics.proposalFunnel.proposalConfirmRate,
    campaignResponseRate: snapshot.metrics.campaignPerformance.campaignResponseRate,
    medianTimeToStrongProfileHours: snapshot.metrics.lifecycle.medianTimeFromIntakeToStrongNetworkingProfileHours,
  };
}

export function listWeakFounderProfiles(snapshot: AnalyticsHealthSnapshot) {
  return snapshot.founderProfiles
    .filter((profile) => !profile.strongNetworkingProfile || profile.healthScore.overall < 65)
    .sort((left, right) => left.healthScore.overall - right.healthScore.overall || left.startupName.localeCompare(right.startupName));
}

