import { NextRequest, NextResponse } from "next/server";
import { loadFounderPortalEditingSession } from "@/lib/immigration/founder-portal-session";
import { buildOAuthCallbackUrl, buildAuthUrl } from "@/lib/integrations/providers";
import { createOAuthState, sanitizeOAuthReturnUrl } from "@/lib/integrations/crypto";
import { buildPublicPortalPagePath } from "@/lib/public-runtime/shared/routes";
import { getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildPortalReturnPath(args: {
  slug: string;
  token?: string | null;
  invite?: string | null;
  discordError?: string | null;
}) {
  return buildPublicPortalPagePath({
    runtimeFamily: "immigration",
    slug: args.slug,
    token: args.token ?? null,
    invite: args.invite ?? null,
    searchParams: args.discordError ? { discordError: args.discordError } : undefined,
  });
}

export async function GET(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const supabase = await createClient(request.headers.get("host"));
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const token = readString(request.nextUrl.searchParams.get("token"));
  const invite = readString(request.nextUrl.searchParams.get("invite"));
  const defaultReturnUrl = buildPortalReturnPath({
    slug,
    token,
    invite,
  });

  if (!user) {
    return NextResponse.redirect(new URL(buildPortalReturnPath({
      slug,
      token,
      invite,
      discordError: "auth_required",
    }), request.url));
  }

  const returnUrl = sanitizeOAuthReturnUrl(
    readString(request.nextUrl.searchParams.get("returnUrl")) ?? defaultReturnUrl,
  );

  const sessionResult = await loadFounderPortalEditingSession({
    db,
    slug,
    user,
    token,
    invite,
    host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
  });

  if (!sessionResult.ok || !sessionResult.session.canEdit) {
    return NextResponse.redirect(new URL(
      returnUrl.includes("discordError=")
        ? returnUrl
        : `${returnUrl}${returnUrl.includes("?") ? "&" : "?"}discordError=forbidden`,
      request.url,
    ));
  }

  const state = createOAuthState(
    "discord",
    sessionResult.session.context.portal.id,
    returnUrl,
  );
  const authUrl = buildAuthUrl(
    "discord",
    state,
    undefined,
    {
      redirectUri: buildOAuthCallbackUrl("/api/i/portal/discord/callback"),
      scopes: ["identify"],
    },
  );

  if (!authUrl) {
    return NextResponse.redirect(new URL(
      `${returnUrl}${returnUrl.includes("?") ? "&" : "?"}discordError=oauth_unavailable`,
      request.url,
    ));
  }

  return NextResponse.redirect(authUrl);
}
