import {
  countTenantPortfolioIndexRecordSignalCategories,
  isLowSignalTenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/capability-helpers";
import type { TenantFounderMatchEdge } from "@/lib/accelerator/tenant-controller/schema";
import {
  ANALYTICS_HEALTH_STALE_PROFILE_DAYS,
  PORTAL_COMPLETION_THRESHOLD_V1,
  STRONG_NETWORKING_PROFILE_THRESHOLD_V1,
} from "./metric-definitions";
import type {
  AnalyticsHealthEventRow,
  AnalyticsHealthPortalStateRecord,
  FounderProfileAnalyticsSnapshot,
  PortalHealthMetrics,
  ProfileFreshnessMetrics,
} from "./schema";
import {
  average,
  daysBetween,
  roundPercent,
  roundTo,
} from "./utils";
import { buildFounderProfileHealthScore } from "./scoring";
import {
  buildAverageWidgetCompleteness,
  buildEdgeMap,
  buildLifecycle,
  extractMeaningfulActivityTimes,
  findTopMatch,
  hasPostIntakeRefinement,
} from "./portfolio-health-helpers";

export function buildFounderProfileAnalyticsSnapshots(args: {
  portalStates: readonly AnalyticsHealthPortalStateRecord[];
  events: readonly AnalyticsHealthEventRow[];
  matchEdges: readonly TenantFounderMatchEdge[];
  generatedAt: string;
}) : FounderProfileAnalyticsSnapshot[] {
  const generatedAt = args.generatedAt;
  const edgeMap = buildEdgeMap(args.matchEdges);

  return args.portalStates
    .map((portal) => {
      const averageWidgetCompleteness = buildAverageWidgetCompleteness(portal);
      const signalCategoryCount = countTenantPortfolioIndexRecordSignalCategories(portal.record);
      const intakeOnly = !hasPostIntakeRefinement(portal);
      const lowSignal = isLowSignalTenantPortfolioIndexRecord(portal.record);
      const topMatch = findTopMatch(edgeMap, portal.portalId);
      const lastMeaningfulUpdateAt = extractMeaningfulActivityTimes({
        portal,
        events: args.events,
      }).lastMeaningfulUpdateAt
        ?? portal.record.lastActivityAt
        ?? portal.record.updatedAt
        ?? portal.record.publishedAt
        ?? portal.snapshot?.publishedAt
        ?? null;
      const daysSinceMeaningfulProfileUpdate = daysBetween(
        lastMeaningfulUpdateAt,
        generatedAt,
      );
      const stale = daysSinceMeaningfulProfileUpdate !== null
        ? daysSinceMeaningfulProfileUpdate > ANALYTICS_HEALTH_STALE_PROFILE_DAYS
        : true;
      const completionQualified = (
        (portal.record.readinessScore ?? 0) >= PORTAL_COMPLETION_THRESHOLD_V1.minimumReadinessScore
        && (averageWidgetCompleteness ?? 0) >= PORTAL_COMPLETION_THRESHOLD_V1.minimumAverageWidgetCompleteness
        && signalCategoryCount >= PORTAL_COMPLETION_THRESHOLD_V1.minimumSignalCategories
      );
      const strongNetworkingProfile = (
        (portal.record.readinessScore ?? 0) >= STRONG_NETWORKING_PROFILE_THRESHOLD_V1.minimumReadinessScore
        && (averageWidgetCompleteness ?? 0) >= STRONG_NETWORKING_PROFILE_THRESHOLD_V1.minimumAverageWidgetCompleteness
        && signalCategoryCount >= STRONG_NETWORKING_PROFILE_THRESHOLD_V1.minimumSignalCategories
        && !stale
        && !lowSignal
        && (
          STRONG_NETWORKING_PROFILE_THRESHOLD_V1.requiresPostIntakeRefinement
            ? !intakeOnly
            : true
        )
      );

      const lifecycle = buildLifecycle({
        portal,
        events: args.events,
        strongNetworkingProfile,
        lastMeaningfulUpdateAt,
      });

      const baseProfile = {
        portalId: portal.portalId,
        portalSlug: portal.portalSlug,
        founderName: portal.record.founderName,
        startupName: portal.record.startupName,
        readinessScore: portal.record.readinessScore,
        readinessLabel: portal.record.readinessLabel,
        averageWidgetCompleteness,
        signalCategoryCount,
        topMatchScore: topMatch?.score ?? null,
        topMatchConfidence: topMatch?.confidence ?? null,
        daysSinceMeaningfulProfileUpdate: daysSinceMeaningfulProfileUpdate === null ? null : roundTo(daysSinceMeaningfulProfileUpdate, 2),
        intakeOnly,
        lowSignal,
        stale,
        completionQualified,
        strongNetworkingProfile,
        lifecycle,
      };

      return {
        ...baseProfile,
        healthScore: buildFounderProfileHealthScore(baseProfile),
      } satisfies FounderProfileAnalyticsSnapshot;
    })
    .sort((left, right) => left.startupName.localeCompare(right.startupName) || left.portalId.localeCompare(right.portalId));
}

export function buildPortalHealthMetrics(founderProfiles: readonly FounderProfileAnalyticsSnapshot[]) : PortalHealthMetrics {
  const total = founderProfiles.length;
  const averageReadinessScore = average(
    founderProfiles
      .map((profile) => profile.readinessScore)
      .filter((value): value is number => typeof value === "number"),
  );
  const averageWidgetCompleteness = average(
    founderProfiles
      .map((profile) => profile.averageWidgetCompleteness)
      .filter((value): value is number => typeof value === "number"),
  );

  return {
    portalCompletionRate: total > 0
      ? roundPercent(founderProfiles.filter((profile) => profile.completionQualified).length / total)
      : 0,
    networkReadyRate: total > 0
      ? roundPercent(founderProfiles.filter((profile) => profile.strongNetworkingProfile).length / total)
      : 0,
    averageReadinessScore: averageReadinessScore === null ? null : roundTo(averageReadinessScore, 2),
    averageWidgetCompleteness: averageWidgetCompleteness === null ? null : roundTo(averageWidgetCompleteness, 4),
    lowConfidenceProfileRate: total > 0
      ? roundPercent(founderProfiles.filter((profile) => profile.healthScore.confidence < 60).length / total)
      : 0,
    profileFreshnessRate: total > 0
      ? roundPercent(founderProfiles.filter((profile) => !profile.stale).length / total)
      : 0,
  };
}

export function buildProfileFreshnessMetrics(founderProfiles: readonly FounderProfileAnalyticsSnapshot[]) : ProfileFreshnessMetrics {
  const total = founderProfiles.length;
  const medianAge = average([]);
  void medianAge;

  const ageMedian = founderProfiles
    .map((profile) => profile.daysSinceMeaningfulProfileUpdate)
    .filter((value): value is number => typeof value === "number")
    .sort((left, right) => left - right);

  const medianDaysSinceMeaningfulProfileUpdate = ageMedian.length === 0
    ? null
    : ageMedian.length % 2 === 0
      ? roundTo((ageMedian[ageMedian.length / 2 - 1]! + ageMedian[ageMedian.length / 2]!) / 2, 2)
      : roundTo(ageMedian[Math.floor(ageMedian.length / 2)]!, 2);

  return {
    staleProfileRate: total > 0
      ? roundPercent(founderProfiles.filter((profile) => profile.stale).length / total)
      : 0,
    intakeOnlyProfileRate: total > 0
      ? roundPercent(founderProfiles.filter((profile) => profile.intakeOnly).length / total)
      : 0,
    lowSignalProfileRate: total > 0
      ? roundPercent(founderProfiles.filter((profile) => profile.lowSignal).length / total)
      : 0,
    medianDaysSinceMeaningfulProfileUpdate,
  };
}
