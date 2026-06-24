import { NextRequest, NextResponse } from "next/server";
import { ACCELERATOR_WRITE_ROLES } from "@/lib/accelerator/access";
import { saveTenantDiscordConnection } from "@/lib/accelerator/discord-agent/operator-connection";
import { verifyOAuthState } from "@/lib/integrations/crypto";
import {
  exchangeCodeForTokens,
  fetchUserInfo,
} from "@/lib/integrations/providers";
import type { AdminDb } from "@/lib/supabase/admin";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeTenantRole(value: unknown) {
  switch (value) {
    case "owner":
    case "admin":
    case "editor":
    case "viewer":
      return value;
    default:
      return "owner";
  }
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

async function canManageTenantDiscord(args: {
  db: AdminDb;
  tenantId: string;
  userId: string;
}) {
  const { data: tenantRow, error: tenantError } = await args.db
    .from("tenants")
    .select("id, slug, owner_user_id, status")
    .eq("id", args.tenantId)
    .maybeSingle();

  if (tenantError || !tenantRow) {
    return null;
  }

  if (tenantRow.status === "suspended" || tenantRow.status === "archived") {
    return null;
  }

  if (tenantRow.owner_user_id === args.userId) {
    return {
      id: tenantRow.id,
      slug: readString(tenantRow.slug) ?? "dashboard",
    };
  }

  const { data: memberRow, error: memberError } = await args.db
    .from("tenant_members")
    .select("role")
    .eq("tenant_id", args.tenantId)
    .eq("user_id", args.userId)
    .maybeSingle();

  if (memberError || !memberRow) {
    return null;
  }

  const role = normalizeTenantRole(memberRow.role);
  if (!ACCELERATOR_WRITE_ROLES.includes(role)) {
    return null;
  }

  return {
    id: tenantRow.id,
    slug: readString(tenantRow.slug) ?? "dashboard",
  };
}

export async function GET(request: NextRequest) {
  const signedState = readString(request.nextUrl.searchParams.get("state"));
  const code = readString(request.nextUrl.searchParams.get("code"));
  const fallbackReturnUrl = "/dashboard";

  if (!signedState || !code) {
    return NextResponse.redirect(new URL(appendStatusParam(fallbackReturnUrl, "discordError", "invalid_callback"), request.url));
  }

  const state = verifyOAuthState(signedState);
  if (!state) {
    return NextResponse.redirect(new URL(appendStatusParam(fallbackReturnUrl, "discordError", "expired_state"), request.url));
  }

  const returnUrl = state.returnUrl || fallbackReturnUrl;
  const tenantId = readString(state.engagementId);
  if (!tenantId) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "tenant_missing"), request.url));
  }

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "db_unavailable"), request.url));
  }

  const supabase = await createClient(request.headers.get("host"));
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "auth_required"), request.url));
  }

  const tenant = await canManageTenantDiscord({
    db,
    tenantId,
    userId: user.id,
  });
  if (!tenant) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "forbidden"), request.url));
  }

  const tokenResponse = await exchangeCodeForTokens("discord", code, {
    redirectUri: buildRequestCallbackUrl(request, "/api/accelerator/discord-agent/connection/callback"),
  });
  if (!tokenResponse?.accessToken) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "token_exchange_failed"), request.url));
  }

  const userInfo = await fetchUserInfo("discord", tokenResponse.accessToken);
  if (!readString(userInfo?.id)) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "identity_unavailable"), request.url));
  }

  try {
    await saveTenantDiscordConnection({
      db,
      tenantId: tenant.id,
      userId: user.id,
      credentials: {
        accessToken: tokenResponse.accessToken,
        refreshToken: tokenResponse.refreshToken,
        expiresAt: Math.floor(Date.now() / 1000) + (tokenResponse.expiresIn ?? 3600),
        scopes: (tokenResponse.scope ?? "identify guilds")
          .split(/\s+/)
          .map((scope) => scope.trim())
          .filter(Boolean),
        tokenType: tokenResponse.tokenType,
        userInfo: userInfo ?? undefined,
      },
      userInfo: userInfo ?? {},
    });
  } catch {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "save_failed"), request.url));
  }

  return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordConnected", "1"), request.url));
}
