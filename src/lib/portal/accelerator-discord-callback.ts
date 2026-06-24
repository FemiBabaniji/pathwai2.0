import { NextRequest, NextResponse } from "next/server";
import {
  isTenantDiscordConnectionReadyForGuild,
  loadTenantDiscordConnection,
} from "@/lib/accelerator/discord-agent/operator-connection";
import {
  applyDiscordRuntimeState,
  mergeDiscordAgentConfigIntoPortalState,
} from "@/lib/accelerator/discord-agent/published-config";
import { resolveAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/schema";
import { loadAcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";
import { buildFounderPortalStateUpdateColumns } from "@/lib/founder/published-runtime-repository";
import { verifyOAuthState } from "@/lib/integrations/crypto";
import {
  buildOAuthCallbackUrl,
  exchangeCodeForTokens,
  fetchUserInfo,
} from "@/lib/integrations/providers";
import { asAdminDb, getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeEmail(value: unknown) {
  const email = readString(value);
  return email ? email.toLowerCase() : null;
}

function appendStatusParam(url: string, key: string, value: string) {
  try {
    const nextUrl = new URL(url, process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000");
    nextUrl.searchParams.set(key, value);
    return `${nextUrl.pathname}${nextUrl.search}`;
  } catch {
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
  }
}

export async function handleAcceleratorDiscordCallback(request: NextRequest, args: {
  callbackPath: "/api/t/portal/discord/callback" | "/api/i/portal/discord/callback";
}) {
  const signedState = readString(request.nextUrl.searchParams.get("state"));
  const code = readString(request.nextUrl.searchParams.get("code"));
  const fallbackReturnUrl = "/";

  if (!signedState || !code) {
    return NextResponse.redirect(new URL(appendStatusParam(fallbackReturnUrl, "discordError", "invalid_callback"), request.url));
  }

  const state = verifyOAuthState(signedState);
  if (!state) {
    return NextResponse.redirect(new URL(appendStatusParam(fallbackReturnUrl, "discordError", "expired_state"), request.url));
  }

  const returnUrl = state.returnUrl || fallbackReturnUrl;
  const db = getPortalServiceRoleDb();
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

  const tokenResponse = await exchangeCodeForTokens(
    "discord",
    code,
    {
      redirectUri: buildOAuthCallbackUrl(args.callbackPath),
    },
  );
  if (!tokenResponse?.accessToken) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "token_exchange_failed"), request.url));
  }

  const userInfo = await fetchUserInfo("discord", tokenResponse.accessToken);
  const discordUserId = readString(userInfo?.id);
  if (!discordUserId) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "identity_unavailable"), request.url));
  }

  const { data: engagementRow, error: engagementError } = await db
    .from("engagements")
    .select("id, slug, tenant_id")
    .eq("id", state.engagementId)
    .maybeSingle();
  if (engagementError || !engagementRow?.tenant_id) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "portal_missing"), request.url));
  }

  const context = await loadAcceleratorPortalContext({
    db,
    tenantId: engagementRow.tenant_id,
    portalId: state.engagementId,
  });
  if (!context) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "portal_missing"), request.url));
  }

  const { data: participant } = await db
    .from("engagement_participants")
    .select("id, user_id, email")
    .eq("engagement_id", state.engagementId)
    .eq("role", "client_contact")
    .eq("user_id", user.id)
    .maybeSingle();

  const founderEmail = normalizeEmail(context.snapshot.acceleratorDataPack.founder.email);
  const currentUserEmail = normalizeEmail(user.email);
  const savedToAccount = Boolean(participant?.user_id === user.id);
  const claimedByCurrentUser = context.claimState.claimantUserId === user.id;
  const canEdit = Boolean(savedToAccount && claimedByCurrentUser && founderEmail && founderEmail === currentUserEmail);

  if (!canEdit) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "forbidden"), request.url));
  }

  const currentConfig = resolveAcceleratorDiscordAgentConfig(
    context.portal.portal_state ?? context.snapshot,
  );
  const tenantId = readString(context.portal.tenant_id);
  if (!tenantId) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "portal_missing"), request.url));
  }
  const tenantDiscordConnection = await loadTenantDiscordConnection({
    db: asAdminDb(db),
    tenantId,
  });
  const nextMap = Object.fromEntries(
    Object.entries(currentConfig.identityResolution.discordUserPortalMap)
      .filter(([mappedUserId, mappedPortal]) => (
        mappedPortal !== context.portal.id
        && mappedPortal !== engagementRow.slug
        && mappedUserId !== discordUserId
      )),
  );
  nextMap[discordUserId] = context.portal.id;

  const nextConfig = applyDiscordRuntimeState({
    config: {
      ...currentConfig,
      linkedDiscordUserId: discordUserId,
      linkedDiscordUsername: readString(userInfo?.name),
      linkedDiscordDisplayName: readString(userInfo?.name),
      linkedDiscordAvatarUrl: readString(userInfo?.picture),
      linkedDiscordAt: new Date().toISOString(),
      identityResolution: {
        ...currentConfig.identityResolution,
        discordUserPortalMap: nextMap,
      },
    },
    operatorConnectionReady: isTenantDiscordConnectionReadyForGuild({
      summary: tenantDiscordConnection?.summary ?? null,
      guildId: currentConfig.guildId ?? tenantDiscordConnection?.summary.selectedGuildId ?? null,
    }),
  });

  const nextPortalState = mergeDiscordAgentConfigIntoPortalState({
    portalState: context.portal.portal_state,
    config: nextConfig,
  });

  const { error } = await db
    .from("engagements")
    .update(buildFounderPortalStateUpdateColumns({
      portalState: nextPortalState,
      updatedAt: new Date().toISOString(),
    }))
    .eq("id", context.portal.id)
    .eq("tenant_id", context.portal.tenant_id);

  if (error) {
    return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordError", "save_failed"), request.url));
  }

  return NextResponse.redirect(new URL(appendStatusParam(returnUrl, "discordLinked", "1"), request.url));
}
