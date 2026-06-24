import type { AdminDb } from "@/lib/supabase/admin";
import {
  isTenantDiscordConnectionReadyForGuild,
  loadTenantDiscordConnectionsByTenantIds,
} from "@/lib/accelerator/discord-agent/operator-connection";
import {
  loadAcceleratorDiscordAgentRuntimeConfig,
} from "@/lib/accelerator/discord-agent/load-config";
import {
  installationCouldMatchEvent,
  normalizeDiscordIntegrationCandidate,
  readDiscordInstallationScope,
  readDiscordInstallationString,
  validateDiscordAgentRuntimeScope,
  type CandidateTenantRow,
  type DiscordIntegrationCandidate,
} from "./resolve-installation-helpers";
import type {
  DiscordWebhookInstallationResolution,
} from "./resolve-installation-types";
export type {
  DiscordAgentRuntimeScopeValidation,
  DiscordAgentRuntimeScopeValidationReason,
  DiscordInstallationScope,
  DiscordWebhookInstallationResolution,
} from "./resolve-installation-types";
export {
  readDiscordInstallationScope,
  validateDiscordAgentRuntimeScope,
} from "./resolve-installation-helpers";

export async function resolveDiscordWebhookInstallation(args: {
  db: AdminDb;
  guildId: string | null | undefined;
  channelId: string | null | undefined;
}): Promise<DiscordWebhookInstallationResolution> {
  if (!args.guildId) {
    return { status: "ignored", reason: "missing_guild" };
  }

  if (!args.channelId) {
    return { status: "ignored", reason: "missing_channel" };
  }

  const { data, error } = await args.db
    .from("engagement_integrations")
    .select("id, engagement_id, auto_ingest, settings")
    .eq("integration_type", "discord")
    .eq("is_enabled", true);

  if (error) {
    return {
      status: "error",
      error: { message: error.message || "Failed to load Discord integrations" },
    };
  }

  const candidates = (Array.isArray(data) ? data : [])
    .map((entry) => normalizeDiscordIntegrationCandidate(entry))
    .filter((entry): entry is DiscordIntegrationCandidate => Boolean(entry))
    .filter((candidate) => installationCouldMatchEvent({
      guildId: args.guildId as string,
      channelId: args.channelId as string,
      scope: readDiscordInstallationScope(candidate.settings),
    }));

  if (candidates.length === 0) {
    return { status: "ignored", reason: "integration_not_found" };
  }

  const { data: engagementRows, error: engagementError } = await args.db
    .from("engagements")
    .select("id, tenant_id")
    .in("id", candidates.map((candidate) => candidate.engagementId));

  if (engagementError) {
    return {
      status: "error",
      error: { message: engagementError.message || "Failed to load Discord portal tenants" },
    };
  }

  const tenantIdByEngagementId = new Map<string, string>();
  for (const entry of Array.isArray(engagementRows) ? engagementRows : []) {
    const row = entry as CandidateTenantRow;
    const engagementId = readDiscordInstallationString(row.id);
    const tenantId = readDiscordInstallationString(row.tenant_id);
    if (engagementId && tenantId) {
      tenantIdByEngagementId.set(engagementId, tenantId);
    }
  }

  const tenantConnectionsByTenantId = await loadTenantDiscordConnectionsByTenantIds({
    db: args.db,
    tenantIds: [...tenantIdByEngagementId.values()],
  });

  const readyMatches: Array<Extract<DiscordWebhookInstallationResolution, { status: "ready" }>> = [];
  let lastIgnoredReason: Extract<DiscordWebhookInstallationResolution, { status: "ignored" }>["reason"] =
    "published_portal_unavailable";

  for (const candidate of candidates) {
    const tenantId = tenantIdByEngagementId.get(candidate.engagementId);
    if (!tenantId) {
      lastIgnoredReason = "tenant_connection_missing";
      continue;
    }

    const tenantConnection = tenantConnectionsByTenantId.get(tenantId) ?? null;
    if (!tenantConnection) {
      lastIgnoredReason = "tenant_connection_missing";
      continue;
    }

    if (tenantConnection.summary.status !== "connected") {
      lastIgnoredReason = "tenant_connection_revoked";
      continue;
    }

    if (!tenantConnection.summary.installReady) {
      lastIgnoredReason = "tenant_install_missing";
      continue;
    }

    const installationScope = readDiscordInstallationScope(candidate.settings);
    if (
      tenantConnection.summary.selectedGuildId
      && installationScope.guildId
      && tenantConnection.summary.selectedGuildId !== installationScope.guildId
    ) {
      lastIgnoredReason = "tenant_install_guild_mismatch";
      continue;
    }

    const runtimeConfig = await loadAcceleratorDiscordAgentRuntimeConfig({
      db: args.db,
      engagementId: candidate.engagementId,
    });

    if (runtimeConfig.error) {
      return {
        status: "error",
        error: runtimeConfig.error,
      };
    }

    if (!runtimeConfig.data) {
      lastIgnoredReason = "published_portal_unavailable";
      continue;
    }

    const validation = validateDiscordAgentRuntimeScope({
      guildId: args.guildId,
      channelId: args.channelId,
      integrationSettings: candidate.settings,
      config: runtimeConfig.data.discordAgentConfig,
    });

    if (!validation.ok) {
      lastIgnoredReason = validation.reason;
      continue;
    }

    if (!isTenantDiscordConnectionReadyForGuild({
      summary: tenantConnection.summary,
      guildId: validation.integrationScope.guildId ?? validation.configScope.guildId ?? null,
    })) {
      lastIgnoredReason = tenantConnection.summary.installReady
        ? "tenant_install_guild_mismatch"
        : "tenant_install_missing";
      continue;
    }

    readyMatches.push({
      status: "ready",
      integrationId: candidate.id,
      engagementId: candidate.engagementId,
      autoIngest: candidate.autoIngest,
      integrationSettings: candidate.settings,
      runtimeConfig: runtimeConfig.data,
      validation,
    });
  }

  if (readyMatches.length === 1) {
    return readyMatches[0];
  }

  if (readyMatches.length > 1) {
    return { status: "ignored", reason: "ambiguous_match" };
  }

  return { status: "ignored", reason: lastIgnoredReason };
}
