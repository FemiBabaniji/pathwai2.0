import type { NextRequest } from "next/server";
import { handleAcceleratorDiscordCallback } from "@/lib/immigration/discord-callback";

export async function GET(request: NextRequest) {
  return handleAcceleratorDiscordCallback(request, {
    callbackPath: "/api/i/portal/discord/callback",
  });
}
