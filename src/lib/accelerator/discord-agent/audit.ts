import type { DiscordMemberProfileResolution } from "@/lib/accelerator/discord-agent/resolve-member-profile";

export type DiscordAgentAuditOutcome = "allowed" | "blocked" | "sanitized";

export type DiscordAgentAuditEntry = {
  outcome: DiscordAgentAuditOutcome;
  queryMode: DiscordMemberProfileResolution["queryMode"];
  identityConfidence: DiscordMemberProfileResolution["confidence"];
  currentPortalId: string;
  currentPortalSlug: string | null;
  reasons: string[];
  blockedFields: string[];
  redactions: string[];
  signals: DiscordMemberProfileResolution["signals"];
  referencesOtherProfile: boolean;
  otherProfilePortalSlugs: string[];
};

export function buildDiscordAgentAuditEntry(args: {
  resolution: DiscordMemberProfileResolution;
  reasons?: readonly string[];
  blockedFields?: readonly string[];
  redactions?: readonly string[];
}) : DiscordAgentAuditEntry {
  const reasons = [...(args.reasons ?? [])];
  const blockedFields = [...(args.blockedFields ?? [])];
  const redactions = [...(args.redactions ?? [])];

  return {
    outcome: blockedFields.length > 0 || reasons.length > 0
      ? "blocked"
      : redactions.length > 0
        ? "sanitized"
        : "allowed",
    queryMode: args.resolution.queryMode,
    identityConfidence: args.resolution.confidence,
    currentPortalId: args.resolution.currentProfile.portalId,
    currentPortalSlug: args.resolution.currentProfile.portalSlug,
    reasons,
    blockedFields,
    redactions,
    signals: [...args.resolution.signals],
    referencesOtherProfile: args.resolution.referencesOtherProfile,
    otherProfilePortalSlugs: [...args.resolution.otherProfilePortalSlugs],
  };
}
