import { NextRequest, NextResponse } from "next/server";
import { loadFounderPortalEditingSession } from "@/lib/immigration/founder-portal-session";
import {
  isTenantDiscordConnectionReadyForGuild,
  loadTenantDiscordConnection,
} from "@/lib/immigration/discord-agent/operator-connection";
import {
  applyDiscordRuntimeState,
  mergeDiscordAgentConfigIntoPortalState,
} from "@/lib/immigration/discord-agent/published-config";
import { resolveAcceleratorDiscordAgentConfig } from "@/lib/immigration/discord-agent/schema";
import { asAdminDb, getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function buildImmigrationPortalStateUpdateColumns(args: {
  portalState: unknown;
  updatedAt?: string | null;
}) {
  const portalStateRecord = asObject(args.portalState);
  if (!portalStateRecord) {
    return {};
  }

  const runtimeFamily = portalStateRecord.runtimeFamily === "accelerator"
    ? "accelerator"
    : portalStateRecord.runtimeFamily === "immigration"
      ? "immigration"
      : null;

  const update = {
    portal_state: portalStateRecord,
  } as Record<string, unknown>;

  if (runtimeFamily) {
    update.published_runtime_family = runtimeFamily;
    update.published_runtime_json = portalStateRecord;
    update.published_runtime_updated_at = typeof portalStateRecord.publishedAt === "string"
      ? portalStateRecord.publishedAt
      : args.updatedAt ?? new Date().toISOString();
  }

  if (args.updatedAt) {
    update.updated_at = args.updatedAt;
  }

  return update;
}

export async function POST(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const supabase = await createClient(request.headers.get("host"));
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const sessionResult = await loadFounderPortalEditingSession({
    db,
    slug,
    user,
    token: readString(body.token) ?? readString(request.nextUrl.searchParams.get("token")),
    invite: readString(body.invite) ?? readString(request.nextUrl.searchParams.get("invite")),
    host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
  });

  if (!sessionResult.ok) {
    return NextResponse.json({ error: sessionResult.error }, { status: sessionResult.status });
  }

  if (!sessionResult.session.canEdit) {
    return NextResponse.json({ error: sessionResult.session.reason ?? "Only the portal owner can unlink Discord." }, { status: 403 });
  }

  const currentConfig = resolveAcceleratorDiscordAgentConfig(
    sessionResult.session.context.portal.portal_state ?? sessionResult.session.context.snapshot,
  );
  const tenantId = readString(sessionResult.session.context.portal.tenant_id);
  if (!tenantId) {
    return NextResponse.json({ error: "Portal tenant could not be resolved." }, { status: 500 });
  }
  const tenantDiscordConnection = await loadTenantDiscordConnection({
    db: asAdminDb(db),
    tenantId,
  });
  const nextMap = Object.fromEntries(
    Object.entries(currentConfig.identityResolution.discordUserPortalMap)
      .filter(([mappedUserId, mappedPortal]) => (
        mappedUserId !== currentConfig.linkedDiscordUserId
        && mappedPortal !== sessionResult.session.context.portal.id
        && mappedPortal !== slug
      )),
  );

  const nextConfig = applyDiscordRuntimeState({
    config: {
      ...currentConfig,
      linkedDiscordUserId: null,
      linkedDiscordUsername: null,
      linkedDiscordDisplayName: null,
      linkedDiscordAvatarUrl: null,
      linkedDiscordAt: null,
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
    portalState: sessionResult.session.context.portal.portal_state,
    config: nextConfig,
  });

  const { error } = await db
    .from("engagements")
    .update(buildImmigrationPortalStateUpdateColumns({
      portalState: nextPortalState,
      updatedAt: new Date().toISOString(),
    }))
    .eq("id", sessionResult.session.context.portal.id)
    .eq("tenant_id", sessionResult.session.context.portal.tenant_id);

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to unlink Discord." }, { status: 500 });
  }

  return NextResponse.json({
    config: nextConfig,
  });
}
