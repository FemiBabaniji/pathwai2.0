import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { resolveAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/schema";
import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import { loadPublishedFounderPortalRuntimeByEngagementId } from "@/lib/portal/load-published-founder-runtime";
import type { AdminDb } from "@/lib/supabase/admin";

type JsonRecord = Record<string, unknown>;

export type LoadedAcceleratorDiscordAgentRuntimeConfig = {
  engagementId: string;
  publishedPortalState: JsonRecord;
  discordAgentConfig: AcceleratorDiscordAgentConfig;
  publishedAt: string | null;
  tenantSlug: string | null;
};

export async function loadAcceleratorDiscordAgentRuntimeConfig(args: {
  db: AdminDb;
  engagementId: string;
}): Promise<{
  data: LoadedAcceleratorDiscordAgentRuntimeConfig | null;
  error: { message: string } | null;
}> {
  const publishedRuntime = await loadPublishedFounderPortalRuntimeByEngagementId({
    db: args.db,
    engagementId: args.engagementId,
  });

  if (publishedRuntime.error) {
    return {
      data: null,
      error: { message: publishedRuntime.error.message || "Failed to load published portal runtime" },
    };
  }

  if (!publishedRuntime.data) {
    return { data: null, error: null };
  }

  const acceleratorSnapshot = parseAcceleratorPublishedSnapshot(publishedRuntime.data.publishedSnapshot);
  if (!acceleratorSnapshot) {
    return { data: null, error: null };
  }

  const discordAgentConfig = resolveAcceleratorDiscordAgentConfig(publishedRuntime.data.publishedSnapshot);

  return {
    data: {
      engagementId: args.engagementId,
      publishedPortalState: publishedRuntime.data.publishedSnapshot,
      discordAgentConfig,
      publishedAt: acceleratorSnapshot.publishedAt,
      tenantSlug: discordAgentConfig.tenantSlug,
    },
    error: null,
  };
}
