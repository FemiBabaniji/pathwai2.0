import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorConnectionsRequestRole } from "@/lib/accelerator/access";
import { registerDiscordGuildCommands } from "@/lib/accelerator/discord-agent/commands";
import {
  fetchDiscordGuildChannelsWithBot,
  getValidTenantDiscordCredentials,
  isTenantDiscordConnectionReadyForGuild,
  listOperatorDiscordGuilds,
  loadTenantDiscordConnection,
  persistTenantDiscordConnectionSettings,
} from "@/lib/accelerator/discord-agent/operator-connection";
import {
  applyDiscordRuntimeState,
  mergeDiscordAgentConfigIntoPortalState,
  readDiscordBotCredentialStatus,
} from "@/lib/accelerator/discord-agent/published-config";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { normalizeAcceleratorDiscordAgentConfig, resolveAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/schema";
import { buildFounderPortalStateUpdateColumns } from "@/lib/founder/published-runtime-repository";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type Params = {
  params: Promise<{ portalId: string }>;
};

type IntegrationRow = {
  id: string;
  engagement_id: string;
  is_enabled: boolean;
  lifecycle_state: string | null;
  readiness_reasons: string[] | null;
  settings: unknown;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const auth = await requireAcceleratorConnectionsRequestRole(request);
  if (!auth.success) return auth.response;

  const { portalId } = await params;
  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  let body: {
    guildId?: string | null;
    guildName?: string | null;
    channelId?: string | null;
    channelIds?: string[] | null;
    channelName?: string | null;
    channelNames?: Record<string, string> | null;
    enabled?: boolean;
    updateRequestsEnabled?: boolean;
    replyMode?: "mention" | "slash_command" | "mention_and_slash";
    commandNames?: string[] | null;
    mentionTriggers?: string[] | null;
    capabilities?: Record<string, boolean> | null;
    updateRequests?: {
      enabled?: boolean;
      allowedPurposes?: string[] | null;
    } | null;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const [
    { data: portal, error: portalError },
    { data: integration, error: integrationError },
    tenantConnection,
  ] = await Promise.all([
    db
      .from("engagements")
      .select("id, slug, portal_state, portal_state_gated")
      .eq("tenant_id", auth.context.tenant.id)
      .eq("id", portalId)
      .maybeSingle(),
    db
      .from("engagement_integrations")
      .select("id, engagement_id, is_enabled, lifecycle_state, readiness_reasons, settings")
      .eq("engagement_id", portalId)
      .eq("integration_type", "discord")
      .maybeSingle(),
    loadTenantDiscordConnection({
      db,
      tenantId: auth.context.tenant.id,
    }),
  ]);

  if (portalError || !portal) {
    return NextResponse.json({ error: portalError?.message || "Founder portal not found." }, { status: 404 });
  }

  if (integrationError) {
    return NextResponse.json({ error: integrationError.message || "Failed to load the current Discord binding." }, { status: 500 });
  }

  if (!tenantConnection) {
    return NextResponse.json({ error: "Connect Discord for this tenant first." }, { status: 400 });
  }

  if (tenantConnection.summary.status !== "connected") {
    return NextResponse.json({ error: "Reconnect Discord for this tenant before publishing founder channels." }, { status: 400 });
  }

  const botStatus = readDiscordBotCredentialStatus();
  if (!botStatus.applicationId || !botStatus.botTokenReady || !botStatus.publicKeyReady) {
    return NextResponse.json({ error: "Discord bot credentials are not fully configured." }, { status: 400 });
  }

  const integrationSettings = asRecord((integration as IntegrationRow | null)?.settings);
  const mergedPortalState = loadPortalStateForViewer({
    portalState: portal.portal_state,
    portalStateGated: (portal as Record<string, unknown>).portal_state_gated,
    viewer: {
      actorClass: "operator_owner",
    },
  });
  const currentConfig = resolveAcceleratorDiscordAgentConfig(mergedPortalState);
  const requestedEnabled = body.enabled !== false;
  const guildId = readString(body.guildId)
    ?? readString(integrationSettings.discordGuildId)
    ?? currentConfig.guildId
    ?? tenantConnection.summary.selectedGuildId;
  const requestedChannelIds = readStringArray(body.channelIds);
  const channelIds = requestedChannelIds.length > 0
    ? requestedChannelIds
    : [
        readString(body.channelId),
        ...(Array.isArray(integrationSettings.discordChannelIds)
          ? integrationSettings.discordChannelIds.map((entry) => readString(entry))
          : []),
        readString(currentConfig.channelIds[0]),
      ].filter((entry): entry is string => Boolean(entry));

  if (requestedEnabled && (!guildId || channelIds.length === 0)) {
    return NextResponse.json({ error: "Select one Discord guild and at least one dedicated text channel first." }, { status: 400 });
  }

  const credentials = await getValidTenantDiscordCredentials({
    db,
    connection: tenantConnection,
  });
  if (!credentials.success) {
    return NextResponse.json({ error: credentials.error }, { status: 400 });
  }

  const guildsResult = await listOperatorDiscordGuilds({
    accessToken: credentials.credentials.accessToken,
  });
  if (!guildsResult.success) {
    return NextResponse.json({ error: guildsResult.error }, { status: 502 });
  }

  const guild = guildsResult.guilds.find((entry) => entry.id === guildId && entry.canManage);
  if (requestedEnabled && !guild) {
    return NextResponse.json({ error: "That Discord server is not available to the current operator." }, { status: 404 });
  }

  const channelFetch = guildId
    ? await fetchDiscordGuildChannelsWithBot({ guildId })
    : null;
  if (requestedEnabled && channelFetch && !channelFetch.ok) {
    return NextResponse.json({ error: channelFetch.error }, { status: 409 });
  }

  const availableChannels = channelFetch?.ok ? channelFetch.channels : [];
  const resolvedChannels = requestedEnabled
    ? channelIds
        .map((channelId) => availableChannels.find((entry) => entry.id === channelId) ?? null)
        .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
    : [];
  if (requestedEnabled && resolvedChannels.length !== channelIds.length) {
    return NextResponse.json({ error: "One or more selected channels are not visible to the Discord bot in that server." }, { status: 400 });
  }

  const tenantConnectionUpdate = await persistTenantDiscordConnectionSettings({
    db,
    tenantId: auth.context.tenant.id,
    rowId: tenantConnection.row.id,
    settings: {
      ...tenantConnection.settings,
      connectionStatus: "connected",
      selectedGuildId: guild?.id ?? tenantConnection.summary.selectedGuildId,
      selectedGuildName: guild?.name ?? tenantConnection.summary.selectedGuildName,
      installStatus: {
        guildId: guild?.id ?? tenantConnection.settings.installStatus.guildId,
        guildName: guild?.name ?? tenantConnection.settings.installStatus.guildName,
        ready: requestedEnabled,
        checkedAt: new Date().toISOString(),
        error: null,
        channelCount: availableChannels.length,
      },
    },
    lifecycleState: requestedEnabled ? "installed" : "configured",
    readinessReasons: [],
    isEnabled: true,
  });

  const draftConfig = normalizeAcceleratorDiscordAgentConfig({
    ...currentConfig,
    enabled: requestedEnabled,
    tenantSlug: auth.context.tenant.slug,
    guildId: guildId ?? null,
    channelIds,
    replyMode: body.replyMode ?? currentConfig.replyMode,
    commandNames: body.commandNames ?? currentConfig.commandNames,
    mentionTriggers: body.mentionTriggers ?? currentConfig.mentionTriggers,
    capabilities: {
      ...currentConfig.capabilities,
      ...asRecord(body.capabilities),
      updateRequestHandling: typeof body.capabilities?.updateRequestHandling === "boolean"
        ? body.capabilities.updateRequestHandling
        : currentConfig.capabilities.updateRequestHandling,
    },
    updateRequests: {
      ...currentConfig.updateRequests,
      enabled: body.updateRequests?.enabled
        ?? body.updateRequestsEnabled
        ?? currentConfig.updateRequests.enabled,
      allowedPurposes: body.updateRequests?.allowedPurposes ?? currentConfig.updateRequests.allowedPurposes,
    },
  });
  const commandRegistrationResult = requestedEnabled && guildId
    ? await registerDiscordGuildCommands({
        guildId,
        commandNames: draftConfig.commandNames,
      })
    : {
        ok: true as const,
        registeredAt: currentConfig.commandRegistration.registeredAt,
      };
  const nextConfig = applyDiscordRuntimeState({
    config: draftConfig,
    operatorConnectionReady: isTenantDiscordConnectionReadyForGuild({
      summary: tenantConnectionUpdate.summary,
      guildId: guildId ?? null,
    }),
    commandRegistration: commandRegistrationResult.ok
      ? {
          status: requestedEnabled ? "registered" : currentConfig.commandRegistration.status,
          guildId: guildId ?? null,
          registeredAt: commandRegistrationResult.registeredAt ?? currentConfig.commandRegistration.registeredAt,
          lastError: null,
          commandNames: draftConfig.commandNames,
        }
      : {
          status: "failed",
          guildId: guildId ?? null,
          registeredAt: null,
          lastError: commandRegistrationResult.error,
          commandNames: draftConfig.commandNames,
        },
  });

  const nextPortalState = mergeDiscordAgentConfigIntoPortalState({
    portalState: mergedPortalState,
    config: nextConfig,
  });

  const nextIntegrationSettings = {
    ...integrationSettings,
    connectionStatus: "connected",
    tenantConnectionId: tenantConnectionUpdate.row.id,
    discordGuildId: guildId,
    discordGuildName: readString(body.guildName) ?? guild?.name ?? readString(integrationSettings.discordGuildName),
    discordChannelIds: channelIds,
    discordChannelNames: {
      ...asRecord(integrationSettings.discordChannelNames),
      ...Object.fromEntries(
        resolvedChannels.map((channel) => [channel.id, channel.name] as const),
      ),
      ...asRecord(body.channelNames),
      ...(body.channelId && body.channelName
        ? { [body.channelId]: body.channelName }
        : {}),
    },
  };
  const nextIntegrationLifecycleState = !requestedEnabled
    ? "configured"
    : commandRegistrationResult.ok
      ? "ready_to_sync"
      : "degraded";
  const nextIntegrationReadinessReasons = !requestedEnabled
    ? []
    : commandRegistrationResult.ok
      ? []
      : ["command_registration_failed"];

  const integrationWrite = integration
    ? await db
        .from("engagement_integrations")
        .update({
          is_enabled: requestedEnabled,
          lifecycle_state: nextIntegrationLifecycleState,
          readiness_reasons: nextIntegrationReadinessReasons,
          updated_at: new Date().toISOString(),
          settings: nextIntegrationSettings,
        })
        .eq("id", integration.id)
        .eq("engagement_id", portalId)
    : await db
        .from("engagement_integrations")
        .insert({
          engagement_id: portalId,
          integration_type: "discord",
          is_enabled: requestedEnabled,
          auto_ingest: false,
          lifecycle_state: nextIntegrationLifecycleState,
          readiness_reasons: nextIntegrationReadinessReasons,
          settings: nextIntegrationSettings,
          updated_at: new Date().toISOString(),
        });

  if (integrationWrite.error) {
    return NextResponse.json({ error: integrationWrite.error.message || "Failed to save the Discord founder binding." }, { status: 500 });
  }

  const { error: portalUpdateError } = await db
    .from("engagements")
    .update(buildFounderPortalStateUpdateColumns({
      portalState: nextPortalState,
      updatedAt: new Date().toISOString(),
    }))
    .eq("id", portalId)
    .eq("tenant_id", auth.context.tenant.id);

  if (portalUpdateError) {
    return NextResponse.json({ error: portalUpdateError.message || "Failed to publish Discord runtime config." }, { status: 500 });
  }

  return NextResponse.json({
    config: nextConfig,
    commandRegistration: nextConfig.commandRegistration,
    tenantConnection: tenantConnectionUpdate.summary,
    warning: commandRegistrationResult.ok ? null : commandRegistrationResult.error,
  });
}
