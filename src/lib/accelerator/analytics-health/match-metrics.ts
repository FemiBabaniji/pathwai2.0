import type {
  TenantControllerRecommendation,
  TenantFounderMatchEdge,
  TenantPortfolioIndex,
} from "@/lib/accelerator/tenant-controller/schema";
import {
  ANALYTICS_HEALTH_LOW_CONFIDENCE_MATCH_THRESHOLD,
  ANALYTICS_HEALTH_STRONG_MATCH_SCORE_THRESHOLD,
} from "./metric-definitions";
import type {
  AnalyticsHealthEventRow,
  MatchAndSearchMetrics,
} from "./schema";
import {
  asRecord,
  isMatchViewedEventType,
  isSearchExecutedEventType,
  nullableRate,
  readStringArray,
  roundPercent,
} from "./utils";

function buildEdgeMap(matchEdges: readonly TenantFounderMatchEdge[]) {
  const map = new Map<string, TenantFounderMatchEdge[]>();

  for (const edge of matchEdges) {
    const bucket = map.get(edge.sourcePortalId) ?? [];
    bucket.push(edge);
    map.set(edge.sourcePortalId, bucket);
  }

  for (const [portalId, edges] of map.entries()) {
    map.set(portalId, [...edges].sort((left, right) => (
      right.score - left.score
      || ((right.confidence ?? 0) - (left.confidence ?? 0))
      || left.targetPortalId.localeCompare(right.targetPortalId)
    )));
  }

  return map;
}

function buildViewedRecommendationKeys(args: {
  events: readonly AnalyticsHealthEventRow[];
  recommendations: readonly TenantControllerRecommendation[];
}) {
  const viewedPairs = new Set<string>();
  const recommendationPairKeys = new Set(
    args.recommendations
      .filter((recommendation) => recommendation.capability === "founder_matching" && recommendation.relatedPortalIds.length >= 2)
      .map((recommendation) => [...recommendation.relatedPortalIds].sort((left, right) => left.localeCompare(right)).slice(0, 2).join(":")),
  );

  for (const event of args.events) {
    if (!isMatchViewedEventType(event.eventType)) continue;
    const payload = asRecord(event.payload);
    const sourcePortalId = typeof payload.sourcePortalId === "string"
      ? payload.sourcePortalId
      : event.portalId;
    const matchedPortalIds = readStringArray(payload.matchedPortalIds);

    for (const matchedPortalId of matchedPortalIds) {
      const key = [sourcePortalId, matchedPortalId]
        .sort((left, right) => left.localeCompare(right))
        .join(":");
      if (recommendationPairKeys.has(key)) {
        viewedPairs.add(key);
      }
    }
  }

  return viewedPairs;
}

export function buildMatchAndSearchMetrics(args: {
  index: TenantPortfolioIndex;
  events: readonly AnalyticsHealthEventRow[];
  matchEdges: readonly TenantFounderMatchEdge[];
  recommendations: readonly TenantControllerRecommendation[];
}) : MatchAndSearchMetrics {
  const totalProfiles = args.index.records.length;
  const searchEvents = args.events.filter((event) => isSearchExecutedEventType(event.eventType));
  const matchViewEvents = args.events.filter((event) => isMatchViewedEventType(event.eventType));
  const searchSourcePortals = new Set(searchEvents.map((event) => event.portalId));
  const matchViewSourcePortals = new Set(matchViewEvents.map((event) => event.portalId));
  const founderMatchingRecommendations = args.recommendations.filter((recommendation) => recommendation.capability === "founder_matching");
  const viewedRecommendationKeys = buildViewedRecommendationKeys({
    events: args.events,
    recommendations: founderMatchingRecommendations,
  });
  const edgeMap = buildEdgeMap(args.matchEdges);
  const sourcePortalsWithMatches = [...edgeMap.keys()];
  const lowConfidenceSourceCount = sourcePortalsWithMatches.filter((portalId) => {
    const topMatch = edgeMap.get(portalId)?.[0] ?? null;
    if (!topMatch) return false;
    if (typeof topMatch.confidence === "number") {
      return topMatch.confidence < ANALYTICS_HEALTH_LOW_CONFIDENCE_MATCH_THRESHOLD;
    }
    return topMatch.score < ANALYTICS_HEALTH_STRONG_MATCH_SCORE_THRESHOLD;
  }).length;

  return {
    searchQueryCount: searchEvents.length,
    searchUsageRate: totalProfiles > 0 ? roundPercent(searchSourcePortals.size / totalProfiles) : 0,
    matchViewRate: totalProfiles > 0 ? roundPercent(matchViewSourcePortals.size / totalProfiles) : 0,
    introRecommendationCount: founderMatchingRecommendations.length,
    introActionRate: nullableRate(
      viewedRecommendationKeys.size,
      founderMatchingRecommendations.length,
    ),
    lowConfidenceMatchRate: sourcePortalsWithMatches.length > 0
      ? roundPercent(lowConfidenceSourceCount / sourcePortalsWithMatches.length)
      : 0,
    zeroMatchProfileRate: totalProfiles > 0
      ? roundPercent((totalProfiles - sourcePortalsWithMatches.length) / totalProfiles)
      : 0,
  };
}

