import { buildDefaultAcceleratorNetworkDirectoryMatches } from "./build-surface-matches";
import { searchAcceleratorNetworkDirectory } from "./search";
import type {
  AcceleratorNetworkDirectoryMatch,
  AcceleratorNetworkDirectoryProfile,
} from "./types";
import type {
  AcceleratorNetworkDirectoryInferenceResult,
  AiCandidateSummary,
  AiInferenceMatch,
  AiInferencePayload,
} from "./inference-types";

const MAX_CANDIDATES = 12;

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringList(value: unknown, limit = 6) {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const values: string[] = [];

  for (const entry of value) {
    const next = readString(entry);
    if (!next) continue;
    const key = next.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    values.push(next);
    if (values.length >= limit) break;
  }

  return values;
}

function readScore(value: unknown, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function readDateValue(value: string | null) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function buildRelationshipSummary(reasons: string[]) {
  if (reasons.length === 0) return null;
  if (reasons.length === 1) return reasons[0];
  return `${reasons[0]} ${reasons[1]}`;
}

export function summarizeProfile(
  profile: AcceleratorNetworkDirectoryProfile,
): AiCandidateSummary {
  return {
    id: profile.id,
    founderName: profile.founderName,
    startupName: profile.startupName,
    headline: profile.headline,
    stage: profile.stage,
    cohort: profile.cohort,
    founderLocation: profile.founderLocation,
    industries: profile.industries.slice(0, 6),
    openTo: profile.openTo.slice(0, 6),
    supportAreas: profile.supportAreas.slice(0, 6),
    mentorExpertise: profile.mentorExpertise.slice(0, 6),
    expertiseOffered: profile.expertiseOffered.slice(0, 6),
    peerTopics: profile.peerTopics.slice(0, 6),
    strengths: profile.strengths.slice(0, 6),
    growthAreas: profile.growthAreas.slice(0, 6),
    goals: profile.goals.slice(0, 4),
    qualitiesSought: profile.qualitiesSought.slice(0, 4),
    currentTools: profile.currentTools.slice(0, 4),
  };
}

export function buildCandidateProfiles(args: {
  profiles: AcceleratorNetworkDirectoryProfile[];
  fallbackMatches: AcceleratorNetworkDirectoryMatch[];
  sourceProfile: AcceleratorNetworkDirectoryProfile | null;
}) {
  const usedIds = new Set<string>();
  const candidates: AcceleratorNetworkDirectoryProfile[] = [];

  for (const match of args.fallbackMatches) {
    if (usedIds.has(match.profile.id)) continue;
    usedIds.add(match.profile.id);
    candidates.push(match.profile);
    if (candidates.length >= MAX_CANDIDATES) return candidates;
  }

  const extras = args.profiles
    .filter((profile) => profile.id !== args.sourceProfile?.id && !usedIds.has(profile.id))
    .sort((left, right) => readDateValue(right.updatedAt) - readDateValue(left.updatedAt));

  for (const profile of extras) {
    candidates.push(profile);
    if (candidates.length >= MAX_CANDIDATES) break;
  }

  return candidates;
}

export function buildFallbackResult(
  matches: AcceleratorNetworkDirectoryMatch[],
): AcceleratorNetworkDirectoryInferenceResult {
  return {
    matches,
    mode: "rules",
    provider: null,
    model: null,
    auditId: null,
    summary: null,
  };
}

export function buildInferenceFallbackMatches(args: {
  profiles: AcceleratorNetworkDirectoryProfile[];
  query: string;
  sourceProfile: AcceleratorNetworkDirectoryProfile | null;
  fallbackMatches?: AcceleratorNetworkDirectoryMatch[];
}) {
  if (args.fallbackMatches) return args.fallbackMatches;

  const profiles = args.profiles.filter((profile) => profile.id !== args.sourceProfile?.id);
  if (args.query.length > 0) {
    return searchAcceleratorNetworkDirectory({ profiles, query: args.query });
  }
  return buildDefaultAcceleratorNetworkDirectoryMatches(profiles);
}

export function normalizeAiMatches(args: {
  raw: unknown;
  candidates: AcceleratorNetworkDirectoryProfile[];
  fallbackMatches: AcceleratorNetworkDirectoryMatch[];
  limit: number | null;
  provider: string;
  model: string;
}) {
  const fallbackById = new Map(args.fallbackMatches.map((match) => [match.profile.id, match]));
  const candidateById = new Map(args.candidates.map((profile) => [profile.id, profile]));
  const normalized: AcceleratorNetworkDirectoryMatch[] = [];
  const usedIds = new Set<string>();
  const rawMatches = Array.isArray((args.raw as AiInferencePayload | null)?.matches)
    ? ((args.raw as AiInferencePayload).matches as unknown[])
    : [];

  for (const entry of rawMatches) {
    const row = entry && typeof entry === "object" && !Array.isArray(entry)
      ? entry as AiInferenceMatch
      : null;
    const profileId = readString(row?.profileId);
    if (!profileId || usedIds.has(profileId)) continue;

    const profile = candidateById.get(profileId);
    const fallback = fallbackById.get(profileId);
    if (!profile && !fallback) continue;

    const reasons = readStringList(row?.reasons, 3);
    const matchedSignals = readStringList(row?.matchedSignals, 8);
    normalized.push({
      profile: fallback?.profile ?? profile!,
      score: readScore(row?.score, fallback?.score ?? 0),
      reasons: reasons.length > 0 ? reasons : (fallback?.reasons ?? []),
      relationshipSummary:
        readString(row?.relationshipSummary)
        ?? buildRelationshipSummary(reasons)
        ?? fallback?.relationshipSummary
        ?? null,
      matchedSignals:
        matchedSignals.length > 0 ? matchedSignals : (fallback?.matchedSignals ?? []),
      inferenceMode: "ai",
      inferenceProvider: args.provider,
      inferenceModel: args.model,
      confidence: fallback?.confidence ?? null,
    });
    usedIds.add(profileId);

    if (args.limit !== null && normalized.length >= args.limit) return normalized;
  }

  return normalized;
}
