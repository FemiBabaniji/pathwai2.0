import { NextResponse, type NextRequest } from "next/server";
import { resolveImmigrationPublicAccessFromBoundary } from "@/lib/immigration/access";
import {
  buildImmigrationPortalInvitation,
  loadImmigrationPortalLatestChanges,
  loadImmigrationPublishedWorkspaceContext,
  readImmigrationPortalString,
  recordImmigrationPortalView,
} from "@/lib/immigration/public-api-helpers";
import { loadPortalAccessEngagementById } from "@/lib/portal/access-core";
import {
  resolvePortalRouteRuntimeBoundary,
  type PortalServiceRoleDb,
} from "@/lib/public-runtime/shared/boundary";
import { postImmigrationPortalAssistantRoute } from "@/lib/portal-ai/runtime/immigration/assistant-route";
import { resolveTenantByHostname } from "@/lib/tenant/resolve";

type Params = Promise<{ slug: string }>;

export async function getImmigrationPortalData(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  params: Params;
}) {
  const { slug } = await args.params;
  const token = args.request.nextUrl.searchParams.get("token");
  const invite = args.request.nextUrl.searchParams.get("invite");
  const boundaryResult = await resolvePortalRouteRuntimeBoundary({
    db: args.db,
    request: args.request,
    slug,
    token,
    invite,
    expectedRuntimeFamily: "immigration",
    errorMessage: "This endpoint only serves immigration portals.",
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

  const publishedWorkspace = await loadImmigrationPublishedWorkspaceContext({
    db: args.db,
    engagementId: access.engagement.id,
  });
  if (publishedWorkspace.response) {
    return publishedWorkspace.response;
  }

  const [{ latestChanges }, tenantLookup] = await Promise.all([
    loadImmigrationPortalLatestChanges({
      db: args.db,
      engagementId: access.engagement.id,
    }).then((changes) => ({ latestChanges: changes })),
    access.engagement.tenant_id
      ? args.db
          .from("tenants")
          .select("slug")
          .eq("id", access.engagement.tenant_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  await recordImmigrationPortalView({
    db: args.db,
    engagementId: access.engagement.id,
    request: args.request,
  });

  return NextResponse.json({
    engagement: {
      id: access.engagement.id,
      slug: access.engagement.slug,
      name: access.engagement.name,
      tenantSlug: typeof tenantLookup?.data?.slug === "string" ? tenantLookup.data.slug : null,
      latestChanges,
      portalState: publishedWorkspace.context.workspaceSnapshot,
    },
  });
}

export async function getImmigrationPortalAccess(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  params: Params;
}) {
  const { slug } = await args.params;
  const inviteToken = args.request.nextUrl.searchParams.get("invite");
  const boundaryResult = await resolvePortalRouteRuntimeBoundary({
    db: args.db,
    request: args.request,
    slug,
    invite: inviteToken,
    expectedRuntimeFamily: "immigration",
    errorMessage: "This access bootstrap only serves immigration portals.",
    failClosedOnLookup: true,
  });

  if (!boundaryResult.ok) {
    return boundaryResult.response ?? NextResponse.json({ error: "Portal not found" }, { status: 404 });
  }

  const engagementLookup = await loadPortalAccessEngagementById({
    supabase: args.db,
    engagementId: boundaryResult.boundary.engagementId,
  });

  if (!engagementLookup.ok) {
    return NextResponse.json({ error: "Portal not found" }, { status: 404 });
  }

  const engagement = engagementLookup.engagement;
  const tenant = await resolveTenantByHostname(
    args.request.headers.get("x-forwarded-host") || args.request.headers.get("host"),
  );

  const publishedWorkspace = await loadImmigrationPublishedWorkspaceContext({
    db: args.db,
    engagementId: engagement.id,
  });
  if (publishedWorkspace.response) {
    return publishedWorkspace.response;
  }

  const invitationResult = inviteToken
    ? await args.db
        .from("participant_invitations")
        .select("email, name, role, expires_at, accepted_at, revoked_at")
        .eq("engagement_id", engagement.id)
        .eq("token", inviteToken)
        .maybeSingle()
    : { data: null };

  const clientName = readImmigrationPortalString(publishedWorkspace.context.workspaceSnapshot?.workspace.matter.clientName)
    ?? publishedWorkspace.context.workspaceDescriptor.portalSummary.clientName
    ?? engagement.name;
  const roomName = readImmigrationPortalString(publishedWorkspace.context.workspaceSnapshot?.workspace.matter.displayName)
    ?? publishedWorkspace.context.workspaceDescriptor.portalSummary.portalName
    ?? engagement.name;
  const brandName = tenant?.name ?? "Immigration Workspace";

  return NextResponse.json({
    experience: "customer",
    portal: {
      slug: engagement.slug,
      roomName,
      clientName: clientName || roomName,
      brandName,
      templateLabel: "Immigration workspace",
      headline: clientName
        ? `Sign in to reopen ${clientName}.`
        : "Sign in to reopen your immigration workspace.",
      intro: "Continue to your live immigration workspace, respond to requests, and keep your matter progress moving.",
      accentColor: "#111318",
      ownerName: publishedWorkspace.context.workspaceDescriptor.portalSummary.ownerName ?? brandName,
    },
    invitation: buildImmigrationPortalInvitation(invitationResult?.data ?? null),
  });
}

export async function postImmigrationPortalAssistant(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  params: Params;
}) {
  return postImmigrationPortalAssistantRoute(args);
}
