import { dedupeAcceleratorDiscoveryIdentityCandidates } from "@/lib/accelerator/discovery-identity";
import type {
  AcceleratorNetworkDirectoryMatch,
  AcceleratorNetworkDirectoryProfile,
} from "./types";

function readDateValue(value: string | null) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function dedupeStrings(values: ReadonlyArray<string>) {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function buildAcceleratorNetworkDirectoryRelationshipSummary(
  reasons: ReadonlyArray<string>,
) {
  if (reasons.length === 0) return null;
  if (reasons.length === 1) return reasons[0];
  return `${reasons[0]} ${reasons[1]}`;
}

export function buildRuleMatch(args: {
  profile: AcceleratorNetworkDirectoryProfile;
  score?: number;
  reasons?: ReadonlyArray<string>;
  matchedSignals?: ReadonlyArray<string>;
  inferenceMode?: AcceleratorNetworkDirectoryMatch["inferenceMode"];
  confidence?: number | null;
}): AcceleratorNetworkDirectoryMatch {
  const reasons = dedupeStrings([...(args.reasons ?? [])]).slice(0, 4);
  const matchedSignals = dedupeStrings([...(args.matchedSignals ?? [])]).slice(0, 8);
  return {
    profile: args.profile,
    score: args.score ?? 0,
    reasons,
    relationshipSummary: buildAcceleratorNetworkDirectoryRelationshipSummary(reasons),
    matchedSignals,
    inferenceMode: args.inferenceMode ?? "rules",
    inferenceProvider: null,
    inferenceModel: null,
    confidence: args.confidence ?? null,
  };
}

function compareDefaultDirectoryMatches(
  left: AcceleratorNetworkDirectoryProfile,
  right: AcceleratorNetworkDirectoryProfile,
) {
  return left.founderName.localeCompare(right.founderName)
    || left.startupName.localeCompare(right.startupName)
    || left.id.localeCompare(right.id);
}

export function compareScoredDirectoryMatches(
  left: AcceleratorNetworkDirectoryMatch,
  right: AcceleratorNetworkDirectoryMatch,
) {
  if (right.score !== left.score) return right.score - left.score;

  const updatedDelta =
    readDateValue(right.profile.updatedAt) - readDateValue(left.profile.updatedAt);
  if (updatedDelta !== 0) return updatedDelta;

  return compareDefaultDirectoryMatches(left.profile, right.profile);
}

export function dedupeProfiles(
  profiles: ReadonlyArray<AcceleratorNetworkDirectoryProfile>,
) {
  return dedupeAcceleratorDiscoveryIdentityCandidates(profiles, (profile) => ({
    portalId: profile.id,
    founderName: profile.founderName,
    startupName: profile.startupName,
    updatedAt: profile.updatedAt,
    publishedAt: profile.publishedAt,
  }));
}
