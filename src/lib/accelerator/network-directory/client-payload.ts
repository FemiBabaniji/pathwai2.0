import type {
  AcceleratorNetworkDirectoryData,
  AcceleratorNetworkDirectoryMatch,
  AcceleratorNetworkDirectoryProfile,
} from "./types";

const CLIENT_MULTI_VALUE_LIMIT = 6;

function normalizeStringList(values: readonly string[], limit = CLIENT_MULTI_VALUE_LIMIT) {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const value of values) {
    const trimmed = value.trim();
    if (!trimmed) {
      continue;
    }

    const key = trimmed.toLowerCase();
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    normalized.push(trimmed);

    if (normalized.length >= limit) {
      break;
    }
  }

  return normalized;
}

export function projectAcceleratorNetworkDirectoryProfileForClient(
  profile: AcceleratorNetworkDirectoryProfile,
): AcceleratorNetworkDirectoryProfile {
  return {
    id: profile.id,
    slug: profile.slug,
    founderName: profile.founderName,
    founderRole: profile.founderRole,
    founderLocation: profile.founderLocation,
    founderBio: profile.founderBio,
    imageUrl: null,
    startupName: profile.startupName,
    headline: profile.headline,
    stage: profile.stage,
    industries: normalizeStringList(profile.industries),
    cohort: profile.cohort,
    openTo: normalizeStringList(profile.openTo),
    supportAreas: normalizeStringList(profile.supportAreas),
    mentorExpertise: normalizeStringList(profile.mentorExpertise),
    expertiseOffered: normalizeStringList(profile.expertiseOffered),
    peerTopics: [],
    strengths: [],
    growthAreas: [],
    goals: [],
    qualitiesSought: [],
    currentTools: [],
    links: profile.links,
    portalHref: profile.portalHref ?? null,
    updatedAt: profile.updatedAt,
    publishedAt: profile.publishedAt,
  };
}

export function projectAcceleratorNetworkDirectoryMatchForClient(
  match: AcceleratorNetworkDirectoryMatch,
): AcceleratorNetworkDirectoryMatch {
  return {
    ...match,
    profile: projectAcceleratorNetworkDirectoryProfileForClient(match.profile),
  };
}

export function projectAcceleratorNetworkDirectoryDataForClient(
  data: AcceleratorNetworkDirectoryData,
  options?: {
    includeProfiles?: boolean;
  },
): AcceleratorNetworkDirectoryData {
  return {
    tenant: data.tenant,
    stats: data.stats,
    profiles: options?.includeProfiles === false
      ? []
      : data.profiles.map((profile) => projectAcceleratorNetworkDirectoryProfileForClient(profile)),
    sourceProfile: data.sourceProfile
      ? projectAcceleratorNetworkDirectoryProfileForClient(data.sourceProfile)
      : null,
  };
}
