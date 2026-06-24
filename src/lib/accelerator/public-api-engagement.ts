import { NextResponse, type NextRequest } from "next/server";
import { canAccessAcceleratorPortalAssistant } from "@/lib/accelerator/assistant/access";
import type { AcceleratorPortalPageEngagement } from "@/lib/accelerator/public-page-types";
import { loadPublishedAcceleratorPortalRuntimeByEngagementId } from "@/lib/accelerator/published-runtime";
import { resolveAcceleratorPublicAccessFromBoundary } from "@/lib/accelerator/public-access";
import {
  resolvePortalRouteRuntimeBoundary,
  type PortalServiceRoleDb,
} from "@/lib/public-runtime/shared/boundary";
import {
  buildAcceleratorPortalCanvasState,
  generateViewerToken,
  humanizeEventType,
  type Params,
  type ResolvedPublicPortalBoundary,
} from "./public-api-shared";

async function loadAcceleratorPortalPageEngagement(args: {
  db: PortalServiceRoleDb;
  slug: string;
  token?: string | null;
  invite?: string | null;
  pathname: string;
  hostname?: string | null;
  resolvedBoundary?: ResolvedPublicPortalBoundary | null;
  trackView?: boolean;
  viewerFingerprint?: {
    forwardedFor?: string | null;
    realIp?: string | null;
    userAgent?: string | null;
  };
}) {
  const boundaryResult = args.resolvedBoundary
    ? {
        ok: true as const,
        boundary: args.resolvedBoundary,
        response: null,
      }
    : await resolvePortalRouteRuntimeBoundary({
        db: args.db,
        request: {
          headers: new Headers(args.hostname ? { host: args.hostname } : undefined),
          nextUrl: {
            pathname: args.pathname,
          },
        } as NextRequest,
        slug: args.slug,
        token: args.token ?? null,
        invite: args.invite ?? null,
        expectedRuntimeFamily: "accelerator",
        errorMessage: "This endpoint only serves accelerator portals.",
        failClosedOnLookup: true,
      });

  if (!boundaryResult.ok) {
    return {
      error: boundaryResult.response ? "Portal not found" : "Portal not found",
      ok: false as const,
      status: boundaryResult.response?.status ?? 404,
    };
  }

  const access = await resolveAcceleratorPublicAccessFromBoundary({
    boundary: boundaryResult.boundary,
    token: args.token ?? null,
    inviteToken: args.invite ?? null,
    pathname: args.pathname,
    expectedRuntimeFamily: "accelerator",
  });

  if (!access.ok) {
    return {
      error: access.error,
      ok: false as const,
      status: access.status,
    };
  }

  const [publishedRuntimeResult, eventResult, tenantLookup] = await Promise.all([
    loadPublishedAcceleratorPortalRuntimeByEngagementId({
      db: args.db,
      engagementId: access.engagement.id,
    }),
    args.db
      .from("engagement_events")
      .select("event_type, payload, created_at")
      .eq("engagement_id", access.engagement.id)
      .order("sequence", { ascending: false })
      .limit(6),
    access.engagement.tenant_id
      ? args.db
          .from("tenants")
          .select("slug")
          .eq("id", access.engagement.tenant_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  const { data: publishedRuntime, error: publishedRuntimeError } = publishedRuntimeResult;

  if (publishedRuntimeError) {
    return {
      error: publishedRuntimeError.message,
      ok: false as const,
      status: 500,
    };
  }

  if (!publishedRuntime) {
    return {
      error: "Portal not published",
      ok: false as const,
      status: 404,
    };
  }
  const { data: eventData } = eventResult;

  const eventRows = (eventData ?? []) as Array<{
    event_type: string;
    payload: Record<string, unknown> | null;
    created_at: string;
  }>;
  const latestChanges = eventRows.slice(0, 3).map((event) => {
    const payload = (event.payload ?? {}) as Record<string, unknown>;
    if (typeof payload.summary === "string") return payload.summary;
    if (typeof payload.reason === "string") return payload.reason;
    if (typeof payload.message === "string") return payload.message;
    return humanizeEventType(event.event_type);
  });

  if (args.trackView) {
    const viewerToken = generateViewerToken({
      forwardedFor: args.viewerFingerprint?.forwardedFor,
      realIp: args.viewerFingerprint?.realIp,
      userAgent: args.viewerFingerprint?.userAgent,
    });
    const { data: existingView } = await args.db
      .from("portal_views")
      .select("view_count")
      .eq("engagement_id", access.engagement.id)
      .eq("viewer_token", viewerToken)
      .single();

    await args.db
      .from("portal_views")
      .upsert(
        {
          engagement_id: access.engagement.id,
          viewer_token: viewerToken,
          last_viewed_at: new Date().toISOString(),
          view_count: (existingView?.view_count ?? 0) + 1,
        },
        {
          onConflict: "engagement_id,viewer_token",
          ignoreDuplicates: false,
        },
      );
  }

  return {
    engagement: {
      id: access.engagement.id,
      slug: access.engagement.slug,
      name: access.engagement.name,
      tenantSlug: typeof tenantLookup?.data?.slug === "string" ? tenantLookup.data.slug : null,
      latestChanges,
      assistantAllowed: canAccessAcceleratorPortalAssistant({
        accessMode: access.accessMode,
        tenantRole: access.tenantRole,
        participantRole: access.participant?.role ?? null,
      }),
      acceleratorCanvas: buildAcceleratorPortalCanvasState({
        portalName: access.engagement.name,
        slug: access.engagement.slug,
        token: args.token ?? null,
        invite: args.invite ?? null,
        latestChanges,
        snapshot: publishedRuntime.publishedSnapshot,
      }),
    } satisfies AcceleratorPortalPageEngagement,
    ok: true as const,
  };
}

export async function preloadAcceleratorPortalPageEngagement(args: {
  db: PortalServiceRoleDb;
  slug: string;
  token?: string | null;
  invite?: string | null;
  pathname: string;
  hostname?: string | null;
  resolvedBoundary?: ResolvedPublicPortalBoundary | null;
}) {
  const result = await loadAcceleratorPortalPageEngagement({
    db: args.db,
    slug: args.slug,
    token: args.token,
    invite: args.invite,
    pathname: args.pathname,
    hostname: args.hostname,
    resolvedBoundary: args.resolvedBoundary,
    trackView: false,
  });

  return result.ok ? result.engagement : null;
}

export async function getAcceleratorPortalData(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  params: Params;
}) {
  const { slug } = await args.params;
  const result = await loadAcceleratorPortalPageEngagement({
    db: args.db,
    slug,
    token: args.request.nextUrl.searchParams.get("token"),
    invite: args.request.nextUrl.searchParams.get("invite"),
    pathname: args.request.nextUrl.pathname,
    hostname: args.request.headers.get("x-forwarded-host") || args.request.headers.get("host"),
    trackView: true,
    viewerFingerprint: {
      forwardedFor: args.request.headers.get("x-forwarded-for"),
      realIp: args.request.headers.get("x-real-ip"),
      userAgent: args.request.headers.get("user-agent"),
    },
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    engagement: result.engagement,
  });
}
