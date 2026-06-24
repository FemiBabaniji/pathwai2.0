import "client-only";
import type {
  AcceleratorNetworkDirectoryMatch,
  AcceleratorNetworkDirectoryProfile,
} from "@/lib/accelerator/network-directory/types";
import type { DirectorySearchMode } from "@/lib/accelerator/network-directory/search-state";
import type { NetworkDirectoryBranding } from "./directory-branding";
import type { DirectoryInferenceState } from "./directory-page-helpers";
import { formatDirectoryTimestamp } from "./format";

export function formatRelativeTime(value: string | null) {
  if (!value) return "Pending";
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return "Pending";
  const diff = Date.now() - timestamp;
  const minutes = Math.max(1, Math.round(diff / (1000 * 60)));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDirectoryTimestamp(value);
}

function readStageKey(profile: AcceleratorNetworkDirectoryProfile) {
  const value = profile.stage?.toLowerCase() ?? "";
  if (value.includes("pilot")) return "pilot";
  if (value.includes("revenue")) return "revenue";
  if (value.includes("seed")) return "seed";
  return "prototype";
}

export function readMemberNeeds(profile: AcceleratorNetworkDirectoryProfile) {
  return [...profile.openTo, ...profile.supportAreas]
    .filter((value, index, values) => value.trim().length > 0 && values.indexOf(value) === index)
    .slice(0, 4);
}

export function readMemberOffers(profile: AcceleratorNetworkDirectoryProfile) {
  return [...profile.expertiseOffered, ...profile.mentorExpertise]
    .filter((value, index, values) => value.trim().length > 0 && values.indexOf(value) === index)
    .slice(0, 4);
}

export function readDrawerSummary(match: AcceleratorNetworkDirectoryMatch) {
  return match.relationshipSummary?.trim()
    || match.reasons[0]?.trim()
    || match.profile.headline?.trim()
    || match.profile.founderBio?.trim()
    || "Member profile is live in the accelerator network.";
}

export function readQuerySummary(args: {
  inferenceState: DirectoryInferenceState;
  query: string;
  searchMode: DirectorySearchMode;
  sourceProfile: AcceleratorNetworkDirectoryProfile | null;
}) {
  if (args.inferenceState === "loading") {
    return args.searchMode === "keyword" ? "updating filter" : "loading matches";
  }

  if (args.sourceProfile && !args.query.trim()) {
    return `relative to ${args.sourceProfile.startupName}`;
  }

  if (args.searchMode === "keyword") {
    return "keyword filter";
  }

  if (args.inferenceState === "ai") {
    return "ranked by relevance";
  }

  return "rules-backed ranking";
}

export function readTopPartnerLabel(branding: NetworkDirectoryBranding) {
  return branding.isBfnUoft ? "U of T" : "Accelerator";
}

export function readMobileEyebrowLabel(tenantName: string, branding: NetworkDirectoryBranding) {
  if (!branding.isBfnUoft) return tenantName;
  const trimmed = tenantName
    .replace(/\bU\s*of\s*T\b/gi, "")
    .replace(/\bUofT\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return trimmed || tenantName;
}

export function readMobileSearchPlaceholder() {
  return "Ask anything…";
}

export function readVisibleWebsite(profile: AcceleratorNetworkDirectoryProfile) {
  return profile.links.find((link) => link.kind === "website" || link.kind === "demo") ?? null;
}

const AVATAR_TONES = [
  { background: "#EFE6D9", color: "#6B4F20" },
  { background: "#DEE6F0", color: "#294166" },
  { background: "#E5E1EE", color: "#443873" },
  { background: "#DEEAE2", color: "#1F4F38" },
  { background: "#F0DFE5", color: "#6B2E45" },
  { background: "#F0E5D9", color: "#6E4F1A" },
  { background: "#DDE9DC", color: "#2C5727" },
] as const;

export function readAvatarTone(profileId: string) {
  let hash = 0;
  for (let index = 0; index < profileId.length; index += 1) {
    hash = (hash * 31 + profileId.charCodeAt(index)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export function readMatchReasonSnippet(match: AcceleratorNetworkDirectoryMatch) {
  const raw = match.relationshipSummary?.trim()
    || match.reasons[0]?.trim()
    || match.profile.headline?.trim()
    || "";

  return raw
    .replace(/^profile context:\s*/i, "")
    .replace(/\.$/, "");
}

const STAGE_TONES = {
  pilot: {
    background: "#F4EBDD",
    border: "rgba(107,79,32,0.16)",
    color: "#6B4F20",
    dot: "#6B4F20",
  },
  prototype: {
    background: "#F0EFEB",
    border: "rgba(135,133,124,0.16)",
    color: "#68655D",
    dot: "#87857C",
  },
  revenue: {
    background: "#E8F4EC",
    border: "rgba(31,122,77,0.16)",
    color: "#1F7A4D",
    dot: "#1F7A4D",
  },
  seed: {
    background: "#EAF0FE",
    border: "rgba(47,93,215,0.16)",
    color: "#2F5DD7",
    dot: "#2F5DD7",
  },
} as const;

export function readStageTone(profile: AcceleratorNetworkDirectoryProfile) {
  return STAGE_TONES[readStageKey(profile)];
}

export function readMobileSupportLine(profile: AcceleratorNetworkDirectoryProfile) {
  return [
    profile.cohort,
    profile.founderLocation,
  ].filter((value) => typeof value === "string" && value.trim().length > 0).join(" · ")
    || "Accelerator member";
}

export function readMobileHeadline(profile: AcceleratorNetworkDirectoryProfile) {
  return profile.headline?.trim()
    || profile.founderLocation?.trim()
    || profile.cohort?.trim()
    || "Accelerator member";
}
