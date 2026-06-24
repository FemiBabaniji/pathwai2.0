import type { AdminDb } from "@/lib/supabase/admin";
import { loadAcceleratorDiscordAgentRuntimeConfig } from "@/lib/accelerator/discord-agent/load-config";
import {
  resolveDiscordFounderCampaignRecipient,
} from "@/lib/accelerator/discord-agent/campaigns";
import {
  isTenantDiscordConnectionReadyForGuild,
  loadTenantDiscordConnection,
} from "@/lib/accelerator/discord-agent/operator-connection";
import type {
  FounderNotificationCampaign,
  FounderNotificationCampaignTarget,
} from "./founder-campaigns";
import type { FounderCampaignDiscordResolvedTarget } from "./founder-campaign-discord-deliveries-shared";

export async function resolveFounderNotificationCampaignDiscordTargets(args: {
  db: AdminDb;
  campaign: FounderNotificationCampaign;
  targets: readonly FounderNotificationCampaignTarget[];
}): Promise<FounderCampaignDiscordResolvedTarget[]> {
  const tenantConnection = await loadTenantDiscordConnection({
    db: args.db,
    tenantId: args.campaign.tenantId,
  });

  if (!tenantConnection || tenantConnection.summary.status !== "connected" || !tenantConnection.summary.installReady) {
    const reason = !tenantConnection
      ? "Tenant Discord connection is missing."
      : tenantConnection.summary.status !== "connected"
        ? "Tenant Discord connection needs to be reconnected."
        : "Discord bot install is missing for the tenant's selected server.";

    return args.targets.map((target) => ({
      ...target,
      deliverable: false,
      discordUserId: null,
      discordChannelId: null,
      discordGuildId: null,
      reason,
      discordDeliverable: false,
      discordValidationReason: reason,
    }));
  }

  return Promise.all(args.targets.map(async (target) => {
    const runtime = await loadAcceleratorDiscordAgentRuntimeConfig({
      db: args.db,
      engagementId: target.portalId,
    });

    if (runtime.error) {
      return {
        ...target,
        deliverable: false,
        discordUserId: null,
        discordChannelId: null,
        discordGuildId: null,
        reason: runtime.error.message,
      } satisfies FounderCampaignDiscordResolvedTarget;
    }

    const config = runtime.data?.discordAgentConfig;
    if (!config) {
      return {
        ...target,
        deliverable: false,
        discordUserId: null,
        discordChannelId: null,
        discordGuildId: null,
        reason: "Published Discord agent config is missing for this founder portal.",
      } satisfies FounderCampaignDiscordResolvedTarget;
    }

    if (!isTenantDiscordConnectionReadyForGuild({
      summary: tenantConnection.summary,
      guildId: config.guildId ?? tenantConnection.summary.selectedGuildId ?? null,
    })) {
      return {
        ...target,
        deliverable: false,
        discordUserId: null,
        discordChannelId: null,
        discordGuildId: null,
        reason: "Tenant Discord install does not match the published founder channel binding.",
        discordDeliverable: false,
        discordValidationReason: "Tenant Discord install does not match the published founder channel binding.",
      } satisfies FounderCampaignDiscordResolvedTarget;
    }

    const recipient = resolveDiscordFounderCampaignRecipient({
      purpose: args.campaign.purpose,
      portalId: target.portalId,
      portalSlug: target.portalSlug,
      config,
    });

    return {
      ...target,
      deliverable: recipient.deliverable,
      reason: recipient.reason,
      discordUserId: recipient.discordUserId,
      discordChannelId: recipient.discordChannelId,
      discordGuildId: recipient.discordGuildId,
      discordDeliverable: recipient.deliverable,
      discordValidationReason: recipient.reason,
    } satisfies FounderCampaignDiscordResolvedTarget;
  }));
}
