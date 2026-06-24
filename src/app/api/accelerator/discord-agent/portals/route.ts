import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorConnectionsRequestRole } from "@/lib/accelerator/access";
import {
  buildDiscordInstallUrl,
  isTenantDiscordConnectionReadyForGuild,
  loadTenantDiscordConnection,
} from "@/lib/accelerator/discord-agent/operator-connection";
import { loadOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace/load";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { resolveAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/schema";
import {
  buildDiscordLiveReadiness,
  readDiscordBotCredentialStatus,
} from "@/lib/accelerator/discord-agent/published-config";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type PortalRow = {
  id: string;
  slug: string | null;
  name: string | null;
  portal_state: unknown;
  portal_state_gated?: unknown;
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

function readStringList(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((entry) => readString(entry))
        .filter((entry): entry is string => Boolean(entry))
    : [];
}

export async function GET(request: NextRequest) {
  const auth = await requireAcceleratorConnectionsRequestRole(request);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const snapshot = await loadOperatorWorkspaceSnapshot({
    db,
    tenantId: auth.context.tenant.id,
    tenantRole: auth.context.tenantRole,
    includeAllScopes: auth.context.isPlatformAdmin,
  });
  const tenantConnection = await loadTenantDiscordConnection({
    db,
    tenantId: auth.context.tenant.id,
  });

  const [{ data: portals, error: portalError }, { data: integrations, error: integrationError }] = await Promise.all([
    db
      .from("engagements")
      .select("id, slug, name, portal_state, portal_state_gated")
      .eq("tenant_id", auth.context.tenant.id)
      .neq("phase", "archived")
      .order("updated_at", { ascending: false }),
    db
      .from("engagement_integrations")
      .select("id, engagement_id, is_enabled, lifecycle_state, readiness_reasons, settings")
      .eq("integration_type", "discord")
      .in("engagement_id", snapshot.records.map((record) => record.portalId)),
  ]);

  if (portalError) {
    return NextResponse.json({ error: portalError.message || "Failed to load Discord portals." }, { status: 500 });
  }

  if (integrationError) {
    return NextResponse.json({ error: integrationError.message || "Failed to load Discord integrations." }, { status: 500 });
  }

  const botStatus = readDiscordBotCredentialStatus();
  const founderByPortalId = new Map(snapshot.founderDetails.map((detail) => [detail.portalId, detail] as const));
  const integrationByPortalId = new Map(
    ((integrations ?? []) as IntegrationRow[]).map((row) => [row.engagement_id, row] as const),
  );

  const entries = ((portals ?? []) as PortalRow[]).map((portal) => {
    const founder = founderByPortalId.get(portal.id);
    const config = resolveAcceleratorDiscordAgentConfig(loadPortalStateForViewer({
      portalState: portal.portal_state,
      portalStateGated: portal.portal_state_gated,
      viewer: {
        actorClass: "operator_owner",
      },
    }));
    const integration = integrationByPortalId.get(portal.id) ?? null;
    const integrationSettings = asRecord(integration?.settings);
    const boundGuildId = readString(integrationSettings.discordGuildId) ?? config.guildId;
    const operatorConnectionReady = isTenantDiscordConnectionReadyForGuild({
      summary: tenantConnection?.summary ?? null,
      guildId: boundGuildId ?? tenantConnection?.summary.selectedGuildId ?? null,
    });

    return {
      portalId: portal.id,
      portalSlug: founder?.portalSlug ?? readString(portal.slug) ?? portal.id,
      startupName: founder?.startupName ?? readString(portal.name) ?? portal.id,
      founderName: founder?.founderName ?? null,
      config: {
        ...config,
        liveReadiness: buildDiscordLiveReadiness({
          operatorConnectionReady,
          founderLinkReady: Boolean(config.linkedDiscordUserId),
          botCredentialsReady: Boolean(
            botStatus.applicationId
            && botStatus.botTokenReady
            && botStatus.publicKeyReady
          ),
          commandRegistrationReady: config.commandRegistration.status === "registered",
        }),
      },
      integration: integration ? {
        id: integration.id,
        isEnabled: integration.is_enabled,
        lifecycleState: integration.lifecycle_state,
        readinessReasons: integration.readiness_reasons ?? [],
        connectionStatus: readString(integrationSettings.connectionStatus),
        tenantConnectionId: readString(integrationSettings.tenantConnectionId),
        discordGuildId: readString(integrationSettings.discordGuildId),
        discordGuildName: readString(integrationSettings.discordGuildName),
        discordChannelIds: readStringList(integrationSettings.discordChannelIds),
        discordChannelNames: asRecord(integrationSettings.discordChannelNames),
      } : null,
    };
  });

  return NextResponse.json({
    botStatus,
    installUrl: buildDiscordInstallUrl({
      guildId: tenantConnection?.summary.selectedGuildId ?? null,
    }),
    tenantConnection: tenantConnection?.summary ?? null,
    portals: entries,
  });
}
