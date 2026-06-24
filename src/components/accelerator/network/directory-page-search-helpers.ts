"use client";

import type { AcceleratorNetworkDirectoryMatch, AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";
import { SEARCH_EXAMPLES } from "./format";
import type { DirectoryInferenceState } from "./directory-page-helper-types";

function isRecent(value: string | null, days: number) {
  if (!value) return false;
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return false;
  return Date.now() - timestamp <= days * 24 * 60 * 60 * 1000;
}

export function buildSuggestionDeck(isBfnUoft: boolean) {
  return isBfnUoft
    ? ["active members", "fundraising support", "uoft founders", "pilot partners", "mentor-ready teams", "brand storytelling"]
    : SEARCH_EXAMPLES;
}

export function buildSearchTips(isBfnUoft: boolean) {
  return isBfnUoft
    ? [
        "Try “seed founders open to pilot partners”.",
        "Ask for support angles like “branding” or “fundraising”.",
        "Search “U of T” or a cohort if you want tighter context.",
        "Start broad, then tighten to the strongest warm-intro surface.",
      ]
    : [
        "Start with a support need or intro type.",
        "Search for stage, expertise, or operator fit.",
        "Use broad phrasing first, then narrow down.",
        "Let the member rows tell you who is ready now.",
      ];
}

export function buildSearchResultsLabel(query: string, count: number) {
  return query.trim().length > 0
    ? `${count} smart match${count === 1 ? "" : "es"}`
    : `${count} member profile${count === 1 ? "" : "s"} in view`;
}

export function readInferenceStatusLabel(state: DirectoryInferenceState) {
  if (state === "ai") return "AI ranking live";
  if (state === "loading") return "Refreshing matches";
  if (state === "rules") return "Rules-backed search";
  return "Browse all members";
}

export function readHeadline(profile: AcceleratorNetworkDirectoryProfile, fallback: string) {
  return profile.headline?.trim() || profile.founderBio?.trim() || fallback;
}

export function readConnectionSummary(match: AcceleratorNetworkDirectoryMatch, fallback: string) {
  return match.relationshipSummary?.trim() || match.reasons[0]?.trim() || fallback;
}

export function buildMemberSignals(match: AcceleratorNetworkDirectoryMatch) {
  return [
    ...match.matchedSignals,
    ...match.profile.openTo,
    ...match.profile.supportAreas,
    ...match.profile.expertiseOffered,
  ]
    .filter((value, index, values) => value.trim().length > 0 && values.indexOf(value) === index)
    .slice(0, 4);
}

export function buildStatusLabel(
  profile: AcceleratorNetworkDirectoryProfile,
  match: AcceleratorNetworkDirectoryMatch,
) {
  if (isRecent(profile.publishedAt, 21)) return "New";
  if (isRecent(profile.updatedAt, 14)) return "Recently updated";
  if (match.inferenceMode === "ai") return "AI match";
  if (profile.openTo[0]) return `Open to ${profile.openTo[0]}`;
  return "Member profile";
}

export function buildContextChips(profile: AcceleratorNetworkDirectoryProfile) {
  const chips: string[] = [];
  if (isRecent(profile.updatedAt, 14)) chips.push("Active this month");
  if (profile.links.length > 0) chips.push("Has profile");
  if (profile.stage) chips.push(profile.stage);
  if (profile.cohort) chips.push(profile.cohort);
  return chips.slice(0, 3);
}
