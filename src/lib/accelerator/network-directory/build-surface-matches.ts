import { buildTenantFounderMatchEdgesForSourcePortal } from "@/lib/accelerator/tenant-controller/build-founder-match-edges";
import type { TenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/schema";
import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { filterFounderMatchEdgesByAcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { searchAcceleratorNetworkDirectory } from "./search";
import type {
  AcceleratorNetworkDirectoryMatch,
  AcceleratorNetworkDirectoryProfile,
} from "./types";
import {
  buildRuleMatch,
  compareScoredDirectoryMatches,
  dedupeProfiles,
} from "./surface-match-helpers";

export function buildDefaultAcceleratorNetworkDirectoryMatches(
  profiles: ReadonlyArray<AcceleratorNetworkDirectoryProfile>,
) {
  return dedupeProfiles(profiles)
    .sort((left, right) => left.founderName.localeCompare(right.founderName)
      || left.startupName.localeCompare(right.startupName)
      || left.id.localeCompare(right.id))
    .map((profile) => buildRuleMatch({ profile }));
}

export function buildAcceleratorNetworkDirectoryControllerMatches(args: {
  index: TenantPortfolioIndex;
  profiles: ReadonlyArray<AcceleratorNetworkDirectoryProfile>;
  sourcePortalId: string;
  limit?: number | null;
  settings?: AcceleratorAdminSettings | null;
}) {
  if (args.settings && !args.settings.automation.matchingSuggestions) return [];

  const dedupedProfiles = dedupeProfiles(args.profiles);
  const profileById = new Map(dedupedProfiles.map((profile) => [profile.id, profile] as const));
  const rawControllerEdges = buildTenantFounderMatchEdgesForSourcePortal({
    sourcePortalId: args.sourcePortalId,
    index: args.index,
    limit: dedupedProfiles.length,
  });
  const controllerEdges = args.settings
    ? filterFounderMatchEdgesByAcceleratorAdminSettings(rawControllerEdges, args.settings)
    : rawControllerEdges;

  const positiveMatches = controllerEdges.reduce<AcceleratorNetworkDirectoryMatch[]>((matches, edge) => {
    const profile = profileById.get(edge.targetPortalId);
    if (!profile) return matches;
    matches.push(buildRuleMatch({
      profile,
      score: edge.score,
      reasons: edge.reasons,
      matchedSignals: edge.matchedSignals,
      confidence: edge.confidence ?? null,
    }));
    return matches;
  }, []);

  const usedIds = new Set<string>([args.sourcePortalId, ...positiveMatches.map((match) => match.profile.id)]);
  const zeroScoreMatches = args.settings
    ? []
    : dedupedProfiles
        .filter((profile) => !usedIds.has(profile.id))
        .map((profile) => buildRuleMatch({ profile }))
        .sort(compareScoredDirectoryMatches);
  const matches = [...positiveMatches, ...zeroScoreMatches];
  const limit = args.limit && args.limit > 0 ? args.limit : null;

  return limit !== null ? matches.slice(0, limit) : matches;
}

function mergeDirectoryRuleMatches(args: {
  profile: AcceleratorNetworkDirectoryProfile;
  contextMatch?: AcceleratorNetworkDirectoryMatch | null;
  queryMatch?: AcceleratorNetworkDirectoryMatch | null;
}) {
  const inferenceMode = args.queryMatch?.inferenceMode === "hybrid"
    ? "hybrid"
    : args.queryMatch?.inferenceMode === "ai"
      ? "ai"
      : "rules";
  return buildRuleMatch({
    profile: args.profile,
    score: (args.contextMatch?.score ?? 0) + (args.queryMatch?.score ?? 0),
    reasons: [...(args.contextMatch?.reasons ?? []), ...(args.queryMatch?.reasons ?? [])],
    matchedSignals: [
      ...(args.contextMatch?.matchedSignals ?? []),
      ...(args.queryMatch?.matchedSignals ?? []),
    ],
    inferenceMode,
    confidence: args.contextMatch && args.queryMatch
      ? Math.round((((args.contextMatch.confidence ?? 0) + (args.queryMatch.confidence ?? 0)) / 2) * 100) / 100
      : args.contextMatch?.confidence ?? args.queryMatch?.confidence ?? null,
  });
}

export function buildAcceleratorNetworkDirectoryRuleMatches(args: {
  profiles: ReadonlyArray<AcceleratorNetworkDirectoryProfile>;
  query?: string | null;
  sourceProfile?: AcceleratorNetworkDirectoryProfile | null;
  index?: TenantPortfolioIndex | null;
  limit?: number | null;
  settings?: AcceleratorAdminSettings | null;
}) {
  const query = args.query?.trim() ?? "";
  const hasQuery = query.length > 0;
  const limit = args.limit && args.limit > 0 ? args.limit : null;
  const dedupedProfiles = dedupeProfiles(args.profiles);

  if (!hasQuery && !args.sourceProfile) {
    const matches = buildDefaultAcceleratorNetworkDirectoryMatches(dedupedProfiles);
    return limit !== null ? matches.slice(0, limit) : matches;
  }

  const queryMatches = hasQuery
    ? searchAcceleratorNetworkDirectory({ profiles: [...dedupedProfiles], query })
    : [];
  if (!args.sourceProfile || !args.index || (args.settings && !args.settings.automation.matchingSuggestions)) {
    return limit !== null ? queryMatches.slice(0, limit) : queryMatches;
  }

  const contextMatches = buildAcceleratorNetworkDirectoryControllerMatches({
    index: args.index,
    profiles: dedupedProfiles,
    sourcePortalId: args.sourceProfile.id,
    settings: args.settings,
  });
  if (!hasQuery) {
    return limit !== null ? contextMatches.slice(0, limit) : contextMatches;
  }

  const queryMatchesById = new Map(queryMatches.map((match) => [match.profile.id, match] as const));
  const mergedMatches = contextMatches
    .map((contextMatch) => mergeDirectoryRuleMatches({
      profile: contextMatch.profile,
      contextMatch,
      queryMatch: queryMatchesById.get(contextMatch.profile.id) ?? null,
    }))
    .filter((match) => match.score > 0)
    .sort(compareScoredDirectoryMatches);

  return limit !== null ? mergedMatches.slice(0, limit) : mergedMatches;
}
