import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorConnectionsRequestRole } from "@/lib/accelerator/access";
import { buildDiscordInstallUrl } from "@/lib/accelerator/discord-agent/operator-connection";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function POST(request: NextRequest) {
  const auth = await requireAcceleratorConnectionsRequestRole(request);
  if (!auth.success) return auth.response;

  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const url = buildDiscordInstallUrl({
    guildId: readString(body.guildId),
    disableGuildSelect: body.disableGuildSelect !== false,
  });

  if (!url) {
    return NextResponse.json({ error: "Discord application id is not configured." }, { status: 500 });
  }

  return NextResponse.json({ url });
}
