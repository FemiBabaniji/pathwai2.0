import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorConnectionsRequestRole } from "@/lib/accelerator/access";
import {
  buildDiscordInstallUrl,
  buildDefaultTenantDiscordConnectionSettings,
  fetchDiscordGuildChannelsWithBot,
  getValidTenantDiscordCredentials,
  listOperatorDiscordGuilds,
  loadTenantDiscordConnection,
  persistTenantDiscordConnectionSettings,
} from "@/lib/accelerator/discord-agent/operator-connection";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type Params = {
  params: Promise<{ guildId: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function GET(request: NextRequest, { params }: Params) {
  const auth = await requireAcceleratorConnectionsRequestRole(request);
  if (!auth.success) return auth.response;

  const { guildId: rawGuildId } = await params;
  const guildId = readString(rawGuildId);
  if (!guildId) {
    return NextResponse.json({ error: "Guild id is required." }, { status: 400 });
  }

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const connection = await loadTenantDiscordConnection({
    db,
    tenantId: auth.context.tenant.id,
  });
  if (!connection) {
    return NextResponse.json({ error: "Connect Discord for this tenant first." }, { status: 400 });
  }

  const credentials = await getValidTenantDiscordCredentials({
    db,
    connection,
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
  if (!guild) {
    return NextResponse.json({ error: "That Discord server is not available to this operator." }, { status: 404 });
  }

  const installResult = await fetchDiscordGuildChannelsWithBot({ guildId });
  const checkedAt = new Date().toISOString();
  const baseSettings = connection.settings ?? buildDefaultTenantDiscordConnectionSettings();
  const nextConnectionStatus = connection.summary.status === "reconnect_required"
    ? "reconnect_required" as const
    : "connected" as const;
  const nextSettings = {
    ...baseSettings,
    connectionStatus: nextConnectionStatus,
    selectedGuildId: guild.id,
    selectedGuildName: guild.name,
    installStatus: installResult.ok
      ? {
          guildId: guild.id,
          guildName: guild.name,
          ready: true,
          checkedAt,
          error: null,
          channelCount: installResult.channels.length,
        }
      : {
          guildId: guild.id,
          guildName: guild.name,
          ready: false,
          checkedAt,
          error: installResult.error,
          channelCount: 0,
        },
  };

  const persisted = await persistTenantDiscordConnectionSettings({
    db,
    tenantId: auth.context.tenant.id,
    rowId: connection.row.id,
    settings: nextSettings,
    lifecycleState: installResult.ok ? "installed" : "awaiting_install",
    readinessReasons: installResult.ok ? [] : ["bot_install_missing"],
    isEnabled: connection.summary.status === "connected",
  });

  if (!installResult.ok) {
    return NextResponse.json({
      error: installResult.error,
      guild: {
        id: guild.id,
        name: guild.name,
      },
      installReady: false,
      installError: installResult.error,
      installUrl: buildDiscordInstallUrl({ guildId }),
      tenantConnection: persisted.summary,
    }, { status: 409 });
  }

  return NextResponse.json({
    guild: {
      id: guild.id,
      name: guild.name,
    },
    channels: installResult.channels,
    installReady: true,
    installError: null,
    installUrl: buildDiscordInstallUrl({ guildId }),
    tenantConnection: persisted.summary,
  });
}
