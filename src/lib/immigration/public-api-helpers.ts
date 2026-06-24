import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { loadPublishedImmigrationPortalRuntimeByEngagementId } from "@/lib/immigration/published-runtime";
import { parseImmigrationWorkspacePublishedDescriptor } from "@/lib/immigration/workspace/published-snapshot";
import { loadImmigrationWorkspacePublicSnapshot } from "@/lib/immigration/workspace/service";
import type { PortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";

type ImmigrationWorkspaceDescriptor = NonNullable<ReturnType<typeof parseImmigrationWorkspacePublishedDescriptor>>;

type ImmigrationPublishedWorkspaceContext = {
  workspaceDescriptor: ImmigrationWorkspaceDescriptor;
  workspaceSnapshot: Awaited<ReturnType<typeof loadImmigrationWorkspacePublicSnapshot>>;
};

type ImmigrationInvitationRecord = {
  email: string | null;
  name: string | null;
  role: string | null;
  expires_at: string | null;
  accepted_at: string | null;
  revoked_at: string | null;
};

function humanizeEventType(eventType: string) {
  return eventType.replace(/_/g, " ");
}

function isExpired(value?: string | null) {
  if (!value) return false;
  const expiresAt = new Date(value).getTime();
  if (Number.isNaN(expiresAt)) return false;
  return expiresAt < Date.now();
}

export function readImmigrationPortalString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function loadImmigrationPublishedWorkspaceContext(args: {
  db: PortalServiceRoleDb;
  engagementId: string;
}): Promise<{ context: ImmigrationPublishedWorkspaceContext; response: null } | { context: null; response: NextResponse }> {
  const { data: publishedRuntime, error: publishedRuntimeError } = await loadPublishedImmigrationPortalRuntimeByEngagementId({
    db: args.db,
    engagementId: args.engagementId,
  });

  if (publishedRuntimeError) {
    return { context: null, response: NextResponse.json({ error: publishedRuntimeError.message }, { status: 500 }) };
  }

  if (!publishedRuntime) {
    return { context: null, response: NextResponse.json({ error: "Portal not published" }, { status: 404 }) };
  }

  const workspaceDescriptor = parseImmigrationWorkspacePublishedDescriptor(publishedRuntime.publishedSnapshot);
  if (!workspaceDescriptor) {
    return {
      context: null,
      response: NextResponse.json(
        { error: "This immigration portal still uses a legacy published snapshot. Republish the workspace to restore access." },
        { status: 409 },
      ),
    };
  }

  const workspaceSnapshot = await loadImmigrationWorkspacePublicSnapshot({
    db: args.db,
    portalId: args.engagementId,
  });
  if (!workspaceSnapshot) {
    return {
      context: null,
      response: NextResponse.json(
        { error: "This immigration workspace could not be instantiated from its published contract." },
        { status: 409 },
      ),
    };
  }

  return {
    context: {
      workspaceDescriptor,
      workspaceSnapshot,
    },
    response: null,
  };
}

export async function loadImmigrationPortalLatestChanges(args: {
  db: PortalServiceRoleDb;
  engagementId: string;
}) {
  const { data: eventData } = await args.db
    .from("engagement_events")
    .select("event_type, payload, created_at")
    .eq("engagement_id", args.engagementId)
    .order("sequence", { ascending: false })
    .limit(6);

  const eventRows = (eventData ?? []) as Array<{
    event_type: string;
    payload: Record<string, unknown> | null;
    created_at: string;
  }>;

  return eventRows.slice(0, 3).map((event) => {
    const payload = (event.payload ?? {}) as Record<string, unknown>;
    if (typeof payload.summary === "string") return payload.summary;
    if (typeof payload.reason === "string") return payload.reason;
    if (typeof payload.message === "string") return payload.message;
    return humanizeEventType(event.event_type);
  });
}

export async function recordImmigrationPortalView(args: {
  db: PortalServiceRoleDb;
  engagementId: string;
  request: NextRequest;
}) {
  const ip = args.request.headers.get("x-forwarded-for")?.split(",")[0].trim()
    || args.request.headers.get("x-real-ip")
    || "unknown";
  const ua = args.request.headers.get("user-agent") || "unknown";
  const viewerToken = crypto.createHash("sha256").update(`${ip}:${ua}`).digest("hex").slice(0, 32);

  const { data: existingView } = await args.db
    .from("portal_views")
    .select("view_count")
    .eq("engagement_id", args.engagementId)
    .eq("viewer_token", viewerToken)
    .single();

  await args.db
    .from("portal_views")
    .upsert(
      {
        engagement_id: args.engagementId,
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

export function buildImmigrationPortalInvitation(invitation: ImmigrationInvitationRecord | null) {
  if (!invitation) {
    return null;
  }

  return {
    email: invitation.email,
    name: invitation.name,
    role: invitation.role,
    expiresAt: invitation.expires_at,
    acceptedAt: invitation.accepted_at,
    revokedAt: invitation.revoked_at,
    status: invitation.revoked_at
      ? "revoked"
      : invitation.accepted_at
      ? "accepted"
      : isExpired(invitation.expires_at)
        ? "expired"
        : "valid",
  };
}
