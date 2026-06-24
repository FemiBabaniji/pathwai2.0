"use client";

import type {
  AcceleratorNetworkDirectoryData,
  AcceleratorNetworkDirectoryInferenceMode,
  AcceleratorNetworkDirectoryMatch,
  AcceleratorNetworkDirectoryProfile,
} from "@/lib/accelerator/network-directory/types";
import type { PathwaiTagTone } from "@/lib/design-system/pathwai/style";

export const SEARCH_EXAMPLES = [
  "founders open to investor intros",
  "operators strong in brand storytelling",
  "seed mentors for healthtech teams",
  "people open to pilot partners",
] as const;

export function buildDirectoryStats(data: AcceleratorNetworkDirectoryData) {
  const totalProfiles = data.stats?.totalProfiles ?? data.profiles.length;
  const openToIntroProfiles = data.stats?.openToIntroProfiles
    ?? data.profiles.filter((profile) => profile.openTo.length > 0).length;
  const expertiseProfiles = data.stats?.expertiseProfiles
    ?? data.profiles.filter((profile) => profile.expertiseOffered.length > 0).length;
  const supportProfiles = data.stats?.supportProfiles
    ?? data.profiles.filter((profile) => profile.supportAreas.length > 0).length;

  return [
    { label: "Founder portals", value: String(totalProfiles) },
    {
      label: "Open to intros",
      value: String(openToIntroProfiles),
    },
    {
      label: "Offers expertise",
      value: String(expertiseProfiles),
    },
    {
      label: "Seeking support",
      value: String(supportProfiles),
    },
  ];
}

export function buildFounderInitials(value: string) {
  const initials = value
    .split(/\s+/g)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return initials || "BF";
}

export function buildMatchScoreLabel(match: AcceleratorNetworkDirectoryMatch) {
  return `${match.inferenceMode === "ai" ? "AI score" : "Connection score"} ${match.score}`;
}

export function buildMatchAngleLabel(mode: AcceleratorNetworkDirectoryInferenceMode) {
  return mode === "ai" ? "AI connection angle" : "Smart connection angle";
}

export function buildSearchResultsLabel(query: string, count: number) {
  if (query.trim().length > 0) {
    return `${count} smart match${count === 1 ? "" : "es"}`;
  }

  return `${count} founder profile${count === 1 ? "" : "s"} in view`;
}

export function buildStateTagTone(state: "idle" | "loading" | "ai" | "rules"): PathwaiTagTone {
  if (state === "ai") return "success";
  if (state === "loading") return "accent";
  if (state === "rules") return "neutral";
  return "neutral";
}

export function buildMatchTone(mode: AcceleratorNetworkDirectoryInferenceMode): PathwaiTagTone {
  return mode === "ai" ? "success" : "accent";
}

export function buildProfileLocationTone(): PathwaiTagTone {
  return "neutral";
}

export function buildHeadline(
  profile: AcceleratorNetworkDirectoryProfile,
  fallback: string,
) {
  return profile.headline ?? fallback;
}

export function buildFocusTags(profile: AcceleratorNetworkDirectoryProfile) {
  return [
    ...profile.openTo.slice(0, 2),
    ...profile.expertiseOffered.slice(0, 2),
    ...profile.supportAreas.slice(0, 2),
  ].slice(0, 6);
}

export function formatDirectoryTimestamp(value: string | null) {
  if (!value) return "Pending";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
