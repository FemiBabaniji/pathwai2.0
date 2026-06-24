import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAcceleratorNetworkDirectoryContext } from "@/lib/accelerator/network-directory/load";
import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import {
  buildCurrentProfileCandidate,
  isSelfSpecificQuery,
  matchOtherProfilePortalSlugs,
  resolveExplicitProfileSignals,
  uniqueStrings,
} from "@/lib/accelerator/discord-agent/resolve-member-profile-helpers";

export type DiscordMemberIdentityConfidence = "none" | "low" | "medium" | "high";
export type DiscordMemberQueryMode = "self_specific" | "general";
export type DiscordMemberIdentitySignal =
  | "channel_context"
  | "linked_discord_user"
  | "discord_user_map"
  | "portal_slug_reference"
  | "founder_name_reference"
  | "startup_name_reference";

export type DiscordIdentityReferenceCandidate = {
  portalId: string;
  portalSlug: string | null;
  founderName: string | null;
  startupName: string | null;
};

export type DiscordMemberProfileResolution = {
  queryMode: DiscordMemberQueryMode;
  confidence: DiscordMemberIdentityConfidence;
  signals: DiscordMemberIdentitySignal[];
  explicitCurrentProfileReference: boolean;
  currentProfile: DiscordIdentityReferenceCandidate;
  referencesOtherProfile: boolean;
  otherProfilePortalSlugs: string[];
  ambiguous: boolean;
};

type ResolveDiscordMemberProfileArgs = {
  db: SupabaseClient;
  tenantSlug: string | null;
  currentPortalId: string;
  dataPack: AcceleratorDataPack;
  config: AcceleratorDiscordAgentConfig;
  authorId: string;
  prompt: string;
  scope: "self_profile_summary" | "general_directory_question" | "startup_advice";
};

export function resolveDiscordMemberProfileIdentity(args: {
  currentProfile: DiscordIdentityReferenceCandidate;
  knownProfiles?: readonly DiscordIdentityReferenceCandidate[];
  config: AcceleratorDiscordAgentConfig;
  authorId: string;
  prompt: string;
  scope: ResolveDiscordMemberProfileArgs["scope"];
}) : DiscordMemberProfileResolution {
  const signals: DiscordMemberIdentitySignal[] = ["channel_context"];
  const directLinkedUserMatches = args.config.linkedDiscordUserId === args.authorId;
  const mappedPortal = args.config.identityResolution.discordUserPortalMap[args.authorId];
  const currentPortalSlug = args.currentProfile.portalSlug;
  const directMapMatches = Boolean(
    mappedPortal
      && (
        mappedPortal === args.currentProfile.portalId
        || (currentPortalSlug && mappedPortal === currentPortalSlug)
      ),
  );

  if (directLinkedUserMatches) {
    signals.push("linked_discord_user");
  }

  if (directMapMatches) {
    signals.push("discord_user_map");
  }

  const explicitCurrentProfileSignals = resolveExplicitProfileSignals({
    prompt: args.prompt,
    currentProfile: args.currentProfile,
    config: args.config,
  });
  signals.push(...explicitCurrentProfileSignals);

  const queryMode: DiscordMemberQueryMode = isSelfSpecificQuery({
    prompt: args.prompt,
    scope: args.scope,
  })
    ? "self_specific"
    : "general";

  const otherProfilePortalSlugs = matchOtherProfilePortalSlugs({
    prompt: args.prompt,
    currentPortalId: args.currentProfile.portalId,
    currentPortalSlug,
    candidates: args.knownProfiles ?? [],
    config: args.config,
  });

  const explicitCurrentProfileReference = directLinkedUserMatches
    || directMapMatches
    || explicitCurrentProfileSignals.length > 0;
  const confidence: DiscordMemberIdentityConfidence = directLinkedUserMatches || directMapMatches
    ? "high"
    : explicitCurrentProfileSignals.length > 0
      ? "medium"
      : queryMode === "general"
        ? "low"
        : "none";

  return {
    queryMode,
    confidence,
    signals: uniqueStrings(signals),
    explicitCurrentProfileReference,
    currentProfile: args.currentProfile,
    referencesOtherProfile: otherProfilePortalSlugs.length > 0,
    otherProfilePortalSlugs,
    ambiguous: !explicitCurrentProfileReference && queryMode === "self_specific",
  };
}

export async function resolveDiscordMemberProfile(args: ResolveDiscordMemberProfileArgs): Promise<DiscordMemberProfileResolution> {
  let knownProfiles: DiscordIdentityReferenceCandidate[] = [];
  let matchedPortalSlug: string | null = null;

  if (args.tenantSlug) {
    try {
      const context = await loadAcceleratorNetworkDirectoryContext({
        db: args.db,
        tenantSlug: args.tenantSlug,
      });

      if (context) {
        knownProfiles = context.index.records.map((record) => ({
          portalId: record.portalId,
          portalSlug: record.portalSlug,
          founderName: record.founderName,
          startupName: record.startupName,
        }));

        matchedPortalSlug = knownProfiles.find((profile) => profile.portalId === args.currentPortalId)?.portalSlug ?? null;
      }
    } catch (error) {
      console.error("Discord agent: failed to load network directory context:", error);
    }
  }

  return resolveDiscordMemberProfileIdentity({
    currentProfile: buildCurrentProfileCandidate({
      currentPortalId: args.currentPortalId,
      dataPack: args.dataPack,
      matchedPortalSlug,
    }),
    knownProfiles,
    config: args.config,
    authorId: args.authorId,
    prompt: args.prompt,
    scope: args.scope,
  });
}
