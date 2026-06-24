import { NextResponse, type NextRequest } from "next/server";
import { resolveImmigrationPublicAccessFromBoundary } from "@/lib/immigration/access";
import { loadPublishedImmigrationPortalRuntimeByEngagementId } from "@/lib/immigration/published-runtime";
import {
  resolvePortalRouteRuntimeBoundary,
  type PortalServiceRoleDb,
} from "@/lib/public-runtime/shared/boundary";
import {
  PortalAssistantRequestSchema,
  readPortalAssistantMessages,
} from "@/lib/portal-ai/core/messages";
import {
  runImmigrationPortalRuntimeAssistant,
} from "@/lib/portal-ai/runtime/immigration/assistant";
import { isPortalRuntimeAssistantError } from "@/lib/portal-ai/runtime/errors";

type Params = Promise<{ slug: string }>;

export async function postImmigrationPortalAssistantRoute(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  params: Params;
}) {
  const { slug } = await args.params;
  const token = args.request.nextUrl.searchParams.get("token");
  const invite = args.request.nextUrl.searchParams.get("invite");
  const body = await args.request.json().catch(() => null);
  const parsed = PortalAssistantRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid assistant payload" },
      { status: 400 },
    );
  }

  const boundaryResult = await resolvePortalRouteRuntimeBoundary({
    db: args.db,
    request: args.request,
    slug,
    token,
    invite,
    expectedRuntimeFamily: "immigration",
    errorMessage: "This assistant endpoint only serves immigration portals.",
    failClosedOnLookup: true,
  });

  if (!boundaryResult.ok) {
    return boundaryResult.response ?? NextResponse.json({ error: "Portal not found" }, { status: 404 });
  }

  const access = await resolveImmigrationPublicAccessFromBoundary({
    boundary: boundaryResult.boundary,
    token,
    inviteToken: invite,
    pathname: args.request.nextUrl.pathname,
    expectedRuntimeFamily: "immigration",
  });

  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const { data: publishedRuntime, error: publishedRuntimeError } = await loadPublishedImmigrationPortalRuntimeByEngagementId({
    db: args.db,
    engagementId: access.engagement.id,
  });

  if (publishedRuntimeError) {
    return NextResponse.json({ error: publishedRuntimeError.message }, { status: 500 });
  }

  if (!publishedRuntime) {
    return NextResponse.json({ error: "Portal not published" }, { status: 404 });
  }

  const messages = readPortalAssistantMessages(parsed.data);
  if (messages.length === 0) {
    return NextResponse.json({ error: "At least one chat message is required." }, { status: 400 });
  }

  let tenantSlug: string | null = null;
  if (access.engagement.tenant_id) {
    const { data: tenantRow } = await args.db
      .from("tenants")
      .select("slug")
      .eq("id", access.engagement.tenant_id)
      .maybeSingle();

    tenantSlug = typeof tenantRow?.slug === "string" && tenantRow.slug.trim().length > 0
      ? tenantRow.slug.trim()
      : null;
  }

  try {
    const completion = await runImmigrationPortalRuntimeAssistant({
      request: args.request,
      db: args.db,
      tenantId: access.engagement.tenant_id ?? null,
      portalId: access.engagement.id,
      tenantSlug,
      portalSlug: slug,
      token,
      invite,
      publishedSnapshot: publishedRuntime.publishedSnapshot,
      messages,
      purpose: "portal_live_assistant",
      modelByProvider: {
        openai: process.env.OPENAI_PORTAL_ASSISTANT_MODEL || "gpt-4o-mini",
      },
      metadata: {
        route: "/api/i/portal/[slug]/assistant",
        vertical: "immigration",
        portalSlug: slug,
        engagementId: access.engagement.id,
        packetId: access.engagement.id,
      },
    });

    return NextResponse.json(completion);
  } catch (error) {
    if (isPortalRuntimeAssistantError(error)) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("immigration portal assistant error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Assistant failed" },
      { status: 500 },
    );
  }
}
