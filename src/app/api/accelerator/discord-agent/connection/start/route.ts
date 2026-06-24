import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorConnectionsRequestRole } from "@/lib/accelerator/access";
import { createOAuthState, sanitizeOAuthReturnUrl } from "@/lib/integrations/crypto";
import { buildAuthUrl } from "@/lib/integrations/providers";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function appendStatusParam(url: string, key: string, value: string) {
  try {
    const nextUrl = new URL(url, "http://localhost:3000");
    nextUrl.searchParams.set(key, value);
    return nextUrl.pathname + nextUrl.search;
  } catch {
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
  }
}

function buildRequestCallbackUrl(request: NextRequest, pathname: string) {
  const forwardedProto = readString(request.headers.get("x-forwarded-proto"));
  const host = readString(request.headers.get("x-forwarded-host"))
    ?? readString(request.headers.get("host"))
    ?? "localhost:3000";
  const protocol = forwardedProto
    ?? (host.includes("localhost") || host.includes("lvh.me") ? "http" : "https");
  return new URL(pathname, `${protocol}://${host}`).toString();
}

export async function GET(request: NextRequest) {
  const auth = await requireAcceleratorConnectionsRequestRole(request);
  if (!auth.success) return auth.response;

  const returnUrl = sanitizeOAuthReturnUrl(
    request.nextUrl.searchParams.get("returnUrl")
      ?? `/${auth.context.tenant.slug}/dashboard/settings`,
  );
  const state = createOAuthState(
    "discord",
    auth.context.tenant.id,
    returnUrl,
  );
  const authUrl = buildAuthUrl(
    "discord",
    state,
    undefined,
    {
      redirectUri: buildRequestCallbackUrl(request, "/api/accelerator/discord-agent/connection/callback"),
      scopes: ["identify", "guilds"],
    },
  );

  if (!authUrl) {
    return NextResponse.redirect(new URL(
      appendStatusParam(returnUrl, "discordError", "oauth_unavailable"),
      request.url,
    ));
  }

  return NextResponse.redirect(authUrl);
}
