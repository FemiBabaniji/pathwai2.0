import type { NextRequest } from "next/server";
import { handleAcceleratorDiscordCallback } from "@/lib/portal/accelerator-discord-callback";

export async function GET(request: NextRequest) {
  return handleAcceleratorDiscordCallback(request, {
    callbackPath: "/api/t/portal/discord/callback",
  });
}
