import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorConnectionsRequestRole } from "@/lib/accelerator/access";
import {
  getValidTenantDiscordCredentials,
  listOperatorDiscordGuilds,
  loadTenantDiscordConnection,
} from "@/lib/accelerator/discord-agent/operator-connection";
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

  const guilds = guildsResult.guilds.filter((guild) => guild.canManage);

  return NextResponse.json({
    guilds: guilds.map((guild) => ({
      id: guild.id,
      name: guild.name,
      iconUrl: guild.iconUrl,
    })),
    selectedGuildId: connection.summary.selectedGuildId,
  });
}
