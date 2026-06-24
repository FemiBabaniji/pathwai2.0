import { NextResponse, type NextRequest } from "next/server";
import {
  pickPortalBannerName,
  pickStartupDisplayName,
} from "@/lib/accelerator/display";
import { loadPublishedAcceleratorPortalRuntimeByEngagementId } from "@/lib/accelerator/published-runtime";
import { loadPortalAccessEngagementById } from "@/lib/portal/access-core";
import {
  resolvePortalRouteRuntimeBoundary,
  type PortalServiceRoleDb,
} from "@/lib/public-runtime/shared/boundary";
import { resolveTenantByHostname } from "@/lib/tenant/resolve";
import { isExpired, type Params } from "./public-api-shared";

export async function getAcceleratorPortalAccess(args: {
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
    expectedRuntimeFamily: "accelerator",
    errorMessage: "This access bootstrap only serves accelerator portals.",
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

  const { data: publishedRuntime, error: publishedRuntimeError } = await loadPublishedAcceleratorPortalRuntimeByEngagementId({
    db: args.db,
    engagementId: engagement.id,
  });

  if (publishedRuntimeError) {
    return NextResponse.json({ error: publishedRuntimeError.message }, { status: 500 });
  }

  if (!publishedRuntime) {
    return NextResponse.json({ error: "Portal not published" }, { status: 404 });
  }

  const invitationResult = inviteToken
    ? await args.db
        .from("participant_invitations")
        .select("email, name, role, expires_at, accepted_at, revoked_at")
        .eq("engagement_id", engagement.id)
        .eq("token", inviteToken)
        .maybeSingle()
    : { data: null };

  const founderSnapshot = publishedRuntime.publishedSnapshot;
  const startupName = pickStartupDisplayName(founderSnapshot.acceleratorDataPack.startup.name);
  const roomName = pickPortalBannerName({
    portalName: engagement.name,
    startupName: founderSnapshot.acceleratorDataPack.startup.name,
    founderName: founderSnapshot.acceleratorDataPack.founder.name,
  });
  const brandName = founderSnapshot.acceleratorDataPack.branding.tenantName
    ?? tenant?.name
    ?? "Founder Portfolio";

  return NextResponse.json({
    portal: {
      slug: engagement.slug,
      roomName,
      clientName: startupName || roomName,
      brandName,
      templateLabel: startupName ? "Founder portfolio" : "Founder profile access",
      headline: startupName
        ? `Sign in to reopen ${startupName}.`
        : "Sign in to reopen your founder profile.",
      intro: startupName
        ? `Continue to the live founder portfolio for ${startupName}, update your profile, and return to the tenant directory.`
        : "Continue to your live founder profile, update your networking information, and return to the tenant directory.",
      accentColor: founderSnapshot.acceleratorDataPack.branding.accentColor ?? "#173f8a",
      ownerName: brandName,
    },
    invitation: invitationResult?.data
      ? {
          email: invitationResult.data.email,
          name: invitationResult.data.name,
          role: invitationResult.data.role,
          expiresAt: invitationResult.data.expires_at,
          acceptedAt: invitationResult.data.accepted_at,
          revokedAt: invitationResult.data.revoked_at,
          status: invitationResult.data.revoked_at
            ? "revoked"
            : invitationResult.data.accepted_at
            ? "accepted"
            : isExpired(invitationResult.data.expires_at)
              ? "expired"
              : "valid",
        }
      : null,
  });
}
