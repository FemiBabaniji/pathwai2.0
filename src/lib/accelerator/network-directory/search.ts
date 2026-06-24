import { dedupeAcceleratorDiscoveryIdentityCandidates } from "@/lib/accelerator/discovery-identity";
import type {
  AcceleratorNetworkDirectoryProfile,
} from "./types";
import { buildRelationshipSummary, compareMatches, scoreQueryAgainstProfile } from "./search-scoring";

export function searchAcceleratorNetworkDirectory(args: {
  profiles: AcceleratorNetworkDirectoryProfile[];
  query?: string;
}) {
  const query = args.query?.trim() ?? "";
  const hasQuery = query.length > 0;
  const profiles = dedupeAcceleratorDiscoveryIdentityCandidates(args.profiles, (profile) => ({
    portalId: profile.id,
    founderName: profile.founderName,
    startupName: profile.startupName,
    updatedAt: profile.updatedAt,
    publishedAt: profile.publishedAt,
  }));

  const scoredMatches = profiles.map((profile) => {
    const queryMatch = scoreQueryAgainstProfile(query, profile);
    const score = queryMatch.lexicalScore + queryMatch.semanticScore;
    return {
      profile,
      score,
      reasons: queryMatch.reasons,
      relationshipSummary: buildRelationshipSummary(queryMatch.reasons),
      matchedSignals: queryMatch.matchedSignals,
      inferenceMode: queryMatch.inferenceMode,
      inferenceProvider: null,
      inferenceModel: null,
      confidence: queryMatch.confidence,
      lexicalScore: queryMatch.lexicalScore,
      semanticScore: queryMatch.semanticScore,
    };
  });

  if (!hasQuery) {
    return scoredMatches
      .sort((left, right) => left.profile.founderName.localeCompare(right.profile.founderName))
      .map(({ lexicalScore: _lexicalScore, semanticScore: _semanticScore, ...match }) => match);
  }

  const lexicalCandidates = [...scoredMatches]
    .filter((match) => match.lexicalScore > 0)
    .sort((left, right) => right.lexicalScore - left.lexicalScore || compareMatches(left, right))
    .slice(0, 24);
  const semanticCandidates = [...scoredMatches]
    .filter((match) => match.semanticScore > 0)
    .sort((left, right) => right.semanticScore - left.semanticScore || compareMatches(left, right))
    .slice(0, 24);
  const shortlistedIds = new Set([
    ...lexicalCandidates.map((match) => match.profile.id),
    ...semanticCandidates.map((match) => match.profile.id),
  ]);

  return scoredMatches
    .filter((match) => shortlistedIds.has(match.profile.id) && match.score > 0)
    .sort(compareMatches)
    .map(({ lexicalScore: _lexicalScore, semanticScore: _semanticScore, ...match }) => match);
}
