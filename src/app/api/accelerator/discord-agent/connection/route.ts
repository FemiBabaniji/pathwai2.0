import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorConnectionsRequestRole } from "@/lib/accelerator/access";
import {
  buildDiscordInstallUrl,
  disconnectTenantDiscordConnection,
  loadTenantDiscordConnection,
} from "@/lib/accelerator/discord-agent/operator-connection";
import { readDiscordBotCredentialStatus } from "@/lib/accelerator/discord-agent/published-config";
import { getDemoAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const auth = await requireAcceleratorConnectionsRequestRole(request);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const connection = await loadTenantDiscordConnection({
    db,
    tenantId: auth.context.tenant.id,
  });

  return NextResponse.json({
    botStatus: readDiscordBotCredentialStatus(),
    tenantConnection: connection?.summary ?? null,
    installUrl: buildDiscordInstallUrl({
      guildId: connection?.summary.selectedGuildId ?? null,
    }),
  });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAcceleratorConnectionsRequestRole(request);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const connection = await loadTenantDiscordConnection({
    db,
    tenantId: auth.context.tenant.id,
  });

  if (!connection) {
    return NextResponse.json({
      tenantConnection: null,
      botStatus: readDiscordBotCredentialStatus(),
      installUrl: buildDiscordInstallUrl(),
    });
  }

  const disconnected = await disconnectTenantDiscordConnection({
    db,
    connection,
  });

  return NextResponse.json({
    tenantConnection: disconnected.summary,
    botStatus: readDiscordBotCredentialStatus(),
    installUrl: buildDiscordInstallUrl(),
  });
}
