import type { SupabaseClient } from "@supabase/supabase-js";
import {
  inferFounderNetworkMatches,
} from "@/lib/accelerator/founder-network";
import { buildAcceleratorNetworkDirectoryRuleMatches } from "@/lib/accelerator/network-directory/build-surface-matches";
import { inferAcceleratorNetworkDirectoryMatches } from "@/lib/accelerator/network-directory/inference";
import { loadAcceleratorNetworkDirectoryContext } from "@/lib/accelerator/network-directory/load";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import {
  buildDirectorySearchEmptyAnswer,
  buildDirectoryUnavailableAnswer,
  buildFounderMatchEmptyAnswer,
  formatDirectorySearchAnswer,
  formatFounderMatchAnswer,
  isDiscordFounderMatchQuestion,
} from "@/lib/accelerator/discord-agent/search-format";

export type DiscordNetworkingAnswerKind = "directory_search" | "founder_match";

export type DiscordNetworkingAnswer = {
  kind: DiscordNetworkingAnswerKind;
  answer: string;
  resultCount: number;
  matchedPortalIds: string[];
  mode: "rules" | "ai" | "hybrid";
  provider: string | null;
  model: string | null;
  auditId: string | null;
};

export async function recommendDiscordFounderMatches(args: {
  db: SupabaseClient;
  tenantSlug: string | null;
  currentPortalId: string;
  dataPack: AcceleratorDataPack;
  query: string;
  limit?: number;
}) : Promise<DiscordNetworkingAnswer> {
  if (!args.tenantSlug) {
    return {
      kind: "founder_match",
      answer: buildDirectoryUnavailableAnswer(args.dataPack),
      resultCount: 0,
      matchedPortalIds: [],
      mode: "rules",
      provider: null,
      model: null,
      auditId: null,
    };
  }

  const context = await loadAcceleratorNetworkDirectoryContext({
    db: args.db,
    tenantSlug: args.tenantSlug,
  });

  if (!context) {
    return {
      kind: "founder_match",
      answer: buildDirectoryUnavailableAnswer(args.dataPack),
      resultCount: 0,
      matchedPortalIds: [],
      mode: "rules",
      provider: null,
      model: null,
      auditId: null,
    };
  }

  const result = await inferFounderNetworkMatches({
    tenantId: context.index.tenant.id,
    tenantName: context.index.tenant.name,
    sourcePortalId: args.currentPortalId,
    query: args.query,
    index: context.index,
    settings: context.settings,
    limit: args.limit ?? 3,
  });

  return {
    kind: "founder_match",
    answer: result.matches.length > 0
      ? formatFounderMatchAnswer({
          dataPack: args.dataPack,
          query: args.query,
          matches: result.matches,
        })
      : buildFounderMatchEmptyAnswer(args.dataPack),
    resultCount: result.matches.length,
    matchedPortalIds: result.matches.map((match) => match.id),
    mode: result.mode,
    provider: result.provider,
    model: result.model,
    auditId: result.auditId,
  };
}

export async function searchDiscordNetworkDirectory(args: {
  db: SupabaseClient;
  tenantSlug: string | null;
  currentPortalId: string;
  dataPack: AcceleratorDataPack;
  query: string;
  limit?: number;
}) : Promise<DiscordNetworkingAnswer> {
  if (!args.tenantSlug) {
    return {
      kind: "directory_search",
      answer: buildDirectoryUnavailableAnswer(args.dataPack),
      resultCount: 0,
      matchedPortalIds: [],
      mode: "rules",
      provider: null,
      model: null,
      auditId: null,
    };
  }

  const context = await loadAcceleratorNetworkDirectoryContext({
    db: args.db,
    tenantSlug: args.tenantSlug,
  });

  if (!context) {
    return {
      kind: "directory_search",
      answer: buildDirectoryUnavailableAnswer(args.dataPack),
      resultCount: 0,
      matchedPortalIds: [],
      mode: "rules",
      provider: null,
      model: null,
      auditId: null,
    };
  }

  const sourceProfile = context.data.profiles.find((profile) => profile.id === args.currentPortalId) ?? null;
  const fallbackMatches = buildAcceleratorNetworkDirectoryRuleMatches({
    index: context.index,
    profiles: context.data.profiles,
    query: args.query,
    sourceProfile,
    settings: context.settings,
    limit: args.limit ?? 3,
  });
  const result = await inferAcceleratorNetworkDirectoryMatches({
    tenantId: context.index.tenant.id,
    tenantName: context.index.tenant.name,
    profiles: context.data.profiles,
    query: args.query,
    sourceProfile,
    limit: args.limit ?? 3,
    fallbackMatches,
  });

  return {
    kind: "directory_search",
    answer: result.matches.length > 0
      ? formatDirectorySearchAnswer({
          query: args.query,
          matches: result.matches,
        })
      : buildDirectorySearchEmptyAnswer({
          dataPack: args.dataPack,
          query: args.query,
        }),
    resultCount: result.matches.length,
    matchedPortalIds: result.matches.map((match) => match.profile.id),
    mode: result.mode,
    provider: result.provider,
    model: result.model,
    auditId: result.auditId,
  };
}

export async function answerDiscordNetworkingQuestion(args: {
  db: SupabaseClient;
  tenantSlug: string | null;
  currentPortalId: string;
  dataPack: AcceleratorDataPack;
  query: string;
  limit?: number;
}) : Promise<DiscordNetworkingAnswer> {
  if (isDiscordFounderMatchQuestion(args.query)) {
    return recommendDiscordFounderMatches(args);
  }

  return searchDiscordNetworkDirectory(args);
}
