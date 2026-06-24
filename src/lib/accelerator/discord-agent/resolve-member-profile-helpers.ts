import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type {
  DiscordIdentityReferenceCandidate,
  DiscordMemberIdentitySignal,
} from "@/lib/accelerator/discord-agent/resolve-member-profile";

type ResolveScope = "self_profile_summary" | "general_directory_question" | "startup_advice";

const SELF_QUERY_PRONOUN_PATTERN = /\b(my|our)\b/i;
const SELF_QUERY_FIRST_PERSON_PATTERN = /\b(i|we)\b/i;
const SELF_QUERY_CONTEXT_PATTERN = /\b(profile|startup|company|venture|traction|focus|improve|help|need|summary|summarize|doing|building|goals?)\b/i;

function normalizeText(value: string | null | undefined) {
  return value?.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() ?? "";
}

export function uniqueStrings<T extends string>(values: readonly T[]): T[] {
  return values.filter((value, index, items) => items.indexOf(value) === index);
}

function includesWholePhrase(haystack: string, needle: string | null | undefined) {
  const normalizedNeedle = normalizeText(needle);
  if (!normalizedNeedle) return false;
  return haystack.includes(normalizedNeedle);
}

export function buildCurrentProfileCandidate(args: {
  currentPortalId: string;
  dataPack: AcceleratorDataPack;
  matchedPortalSlug?: string | null;
}) : DiscordIdentityReferenceCandidate {
  return {
    portalId: args.currentPortalId,
    portalSlug: args.matchedPortalSlug ?? null,
    founderName: args.dataPack.founder.name,
    startupName: args.dataPack.startup.name,
  };
}

export function isSelfSpecificQuery(args: {
  prompt: string;
  scope: ResolveScope;
}) {
  if (args.scope === "general_directory_question") {
    return false;
  }

  if (SELF_QUERY_PRONOUN_PATTERN.test(args.prompt)) {
    return true;
  }

  return SELF_QUERY_FIRST_PERSON_PATTERN.test(args.prompt)
    && SELF_QUERY_CONTEXT_PATTERN.test(args.prompt);
}

export function resolveExplicitProfileSignals(args: {
  prompt: string;
  currentProfile: DiscordIdentityReferenceCandidate;
  config: AcceleratorDiscordAgentConfig;
}) {
  const normalizedPrompt = normalizeText(args.prompt);
  const signals: DiscordMemberIdentitySignal[] = [];

  if (
    args.config.identityResolution.allowPortalSlugLookup
    && includesWholePhrase(normalizedPrompt, args.currentProfile.portalSlug)
  ) {
    signals.push("portal_slug_reference");
  }

  if (
    args.config.identityResolution.allowFounderNameMatch
    && includesWholePhrase(normalizedPrompt, args.currentProfile.founderName)
  ) {
    signals.push("founder_name_reference");
  }

  if (
    args.config.identityResolution.allowStartupNameMatch
    && includesWholePhrase(normalizedPrompt, args.currentProfile.startupName)
  ) {
    signals.push("startup_name_reference");
  }

  return uniqueStrings(signals);
}

export function matchOtherProfilePortalSlugs(args: {
  prompt: string;
  currentPortalId: string;
  currentPortalSlug: string | null;
  candidates: readonly DiscordIdentityReferenceCandidate[];
  config: AcceleratorDiscordAgentConfig;
}) {
  const normalizedPrompt = normalizeText(args.prompt);

  return uniqueStrings(
    args.candidates
      .filter((candidate) => candidate.portalId !== args.currentPortalId)
      .filter((candidate) => {
        if (
          args.config.identityResolution.allowPortalSlugLookup
          && candidate.portalSlug
          && includesWholePhrase(normalizedPrompt, candidate.portalSlug)
        ) {
          return true;
        }

        if (
          args.config.identityResolution.allowFounderNameMatch
          && includesWholePhrase(normalizedPrompt, candidate.founderName)
        ) {
          return true;
        }

        if (
          args.config.identityResolution.allowStartupNameMatch
          && includesWholePhrase(normalizedPrompt, candidate.startupName)
        ) {
          return true;
        }

        return false;
      })
      .map((candidate) => candidate.portalSlug ?? candidate.portalId)
      .filter((value): value is string => value !== args.currentPortalSlug),
  );
}
