import type { FounderNetworkMatch } from "@/lib/accelerator/founder-network";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";

export const FOUNDER_MATCH_PATTERNS = [
  /\bwho should (?:i|we) meet\b/i,
  /\bwho should (?:i|we) connect with\b/i,
  /\bwho can help (?:me|us)\b/i,
  /\bconnect (?:me|us) with\b/i,
  /\bintroduce (?:me|us) to\b/i,
  /\bbest intros?\b/i,
  /\bbest matches?\b/i,
  /\bstrongest matches?\b/i,
];

function readReasonText(reasons: readonly string[], fallback: string) {
  return reasons.length > 0 ? reasons.join("; ") : fallback;
}

export function buildDirectoryUnavailableAnswer(dataPack: AcceleratorDataPack) {
  const startupName = dataPack.startup.name || "this startup";
  return `I can't reach the BFN directory context for ${startupName} yet. I can still answer questions about the current founder profile from the portal.`;
}

export function buildFounderMatchEmptyAnswer(dataPack: AcceleratorDataPack) {
  const startupName = dataPack.startup.name || "this startup";
  return `I couldn't find strong founder matches for ${startupName} yet. Adding clearer open-to, support-area, and strengths signals in the portal will improve recommendations.`;
}

export function buildDirectorySearchEmptyAnswer(args: {
  dataPack: AcceleratorDataPack;
  query: string;
}) {
  const startupName = args.dataPack.startup.name || "this startup";
  return `I couldn't find strong directory matches for "${args.query}" from ${startupName}'s current network context. Try an industry, support area, founder name, or stage.`;
}

export function formatFounderMatchAnswer(args: {
  dataPack: AcceleratorDataPack;
  query: string;
  matches: readonly FounderNetworkMatch[];
}) {
  const startupName = args.dataPack.startup.name || "this startup";
  const lead = args.query.length > 0
    ? `Best founder matches for ${startupName} based on "${args.query}":`
    : `Best founder matches for ${startupName} right now:`;

  return [
    lead,
    ...args.matches.slice(0, 3).map((match, index) => [
      `${index + 1}. ${match.founderName} — ${match.startupName}`,
      `Why: ${readReasonText(match.reasons, "General portfolio fit")}`,
    ].join("\n")),
  ].join("\n");
}

export function formatDirectorySearchAnswer(args: {
  query: string;
  matches: readonly AcceleratorNetworkDirectoryMatch[];
}) {
  const lead = args.query.length > 0
    ? `I found ${args.matches.length} relevant founder ${args.matches.length === 1 ? "match" : "matches"} for "${args.query}":`
    : "Here are the most relevant founders I found in the BFN directory:";

  return [
    lead,
    ...args.matches.slice(0, 3).map((match, index) => [
      `${index + 1}. ${match.profile.founderName} — ${match.profile.startupName}`,
      match.profile.headline ? `What they do: ${match.profile.headline}` : null,
      `Why: ${readReasonText(match.reasons, match.relationshipSummary ?? "Relevant directory match")}`,
    ].filter(Boolean).join("\n")),
  ].join("\n");
}

export function isDiscordFounderMatchQuestion(query: string) {
  return FOUNDER_MATCH_PATTERNS.some((pattern) => pattern.test(query));
}
