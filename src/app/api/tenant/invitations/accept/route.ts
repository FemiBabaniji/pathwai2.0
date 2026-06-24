import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/requireAuth";
import {
  finalizeTenantPortalAppInvitationAcceptance,
  loadPublishedTenantOperatorLoginPortalApp,
} from "@/lib/accelerator/app-runtime";
import {
  buildInvitationClaimExperience,
  readTenantInvitationPortalAppRedirectMetadata,
  TENANT_INVITATION_PORTAL_APP_REDIRECT_KIND,
} from "@/lib/tenant/invitation-claim";
import {
  acceptTenantInvitation,
  findInvitationByToken,
  getInvitationsAdminDb,
  type TenantInvitationRow,
} from "@/lib/tenant/invitations";
import { resolveTenantProvisioningTypeFromTenant } from "@/lib/tenant/provisioning-types";

const AcceptInvitationSchema = z.object({
  token: z.string().trim().min(1, "Invitation token is required"),
});

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (!auth.success) return auth.response;

  const db = getInvitationsAdminDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  try {
    const body = await request.json().catch(() => null);
    const parsedBody = AcceptInvitationSchema.safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: parsedBody.error.issues[0]?.message ?? "Invalid invitation payload" },
        { status: 400 },
      );
    }

    const pendingInvitation = await findInvitationByToken(db, { token: parsedBody.data.token });
    if (!pendingInvitation) {
      throw new Error("Invitation not found");
    }
    await assertOperatorAppRedirectStillPublished({ db, invitation: pendingInvitation });

    const result = await acceptTenantInvitation(db, {
      token: parsedBody.data.token,
      userId: auth.context.user.id,
      userEmail: auth.context.user.email ?? null,
    });
    await assertOperatorAppRedirectStillPublished({ db, invitation: result.invitation });

    const portalAppSession = await finalizeTenantPortalAppInvitationAcceptance({
      db,
      invitation: result.invitation,
      userId: auth.context.user.id,
      userEmail: auth.context.user.email ?? null,
    });

    const { data: tenantRow, error: tenantError } = await db
      .from("tenants")
      .select("slug, name, settings, metadata")
      .eq("id", result.invitation.tenantId)
      .maybeSingle();

    if (tenantError || !tenantRow) {
      throw new Error(tenantError?.message || "Failed to load tenant after accepting invitation");
    }

    const tenant = tenantRow as {
      slug?: string | null;
      name?: string | null;
      settings?: Record<string, unknown> | null;
      metadata?: Record<string, unknown> | null;
    };
    const tenantSlug = typeof tenant.slug === "string" && tenant.slug.trim().length > 0
      ? tenant.slug
      : result.invitation.tenantId;
    const tenantName = typeof tenant.name === "string" && tenant.name.trim().length > 0
      ? tenant.name
      : tenantSlug;
    const claimExperience = buildInvitationClaimExperience({
      role: result.invitation.role,
      tenantName,
      provisioningType: resolveTenantProvisioningTypeFromTenant({
        metadata: tenant.metadata ?? {},
        settings: tenant.settings ?? {},
      }),
    });
    const portalAppRedirectMetadata = readTenantInvitationPortalAppRedirectMetadata(result.invitation.metadata);
    const defaultRedirectHref = `/${tenantSlug}${claimExperience.redirectPath}`;

    return NextResponse.json({
      alreadyMember: result.alreadyMember,
      invitation: result.invitation,
      portalAppSession,
      redirectHref: portalAppSession?.entrypointHref ?? portalAppRedirectMetadata?.redirectHref ?? defaultRedirectHref,
      successMessage: portalAppSession
        ? "Your portal app is ready."
        : portalAppRedirectMetadata?.successMessage ?? claimExperience.successMessage,
      tenantName,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to accept invitation";
    const status = /require|invalid/i.test(message)
      ? 400
      : /no longer available/i.test(message)
        ? 409
      : /different email|revoked|expired|accepted/i.test(message)
        ? 403
        : /not found/i.test(message)
          ? 404
          : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

async function assertOperatorAppRedirectStillPublished(args: {
  db: NonNullable<ReturnType<typeof getInvitationsAdminDb>>;
  invitation: TenantInvitationRow;
}) {
  const metadata = readTenantInvitationPortalAppRedirectMetadata(args.invitation.metadata);
  if (!metadata) {
    if (hasOperatorAppRedirectKind(args.invitation.metadata)) {
      throw new Error("Operator app invitation redirect is invalid.");
    }
    return;
  }
  if (args.invitation.role === "viewer") {
    throw new Error("Community app operator logins require admin or editor role.");
  }

  const target = readOperatorAppRedirectTarget(metadata.redirectHref);
  if (!target) throw new Error("Operator app invitation redirect is invalid.");

  const portalApp = await loadPublishedTenantOperatorLoginPortalApp({
    db: args.db,
    portalId: target.portalId,
    releaseId: target.releaseId,
    tenantId: args.invitation.tenantId,
  });
  if (!portalApp) {
    throw new Error("Community app login is no longer available. Ask an admin to send a fresh app login.");
  }
}

function hasOperatorAppRedirectKind(metadata: Record<string, unknown> | null | undefined) {
  return metadata?.invitationKind === TENANT_INVITATION_PORTAL_APP_REDIRECT_KIND;
}

function readOperatorAppRedirectTarget(redirectHref: string) {
  try {
    const url = new URL(redirectHref, "https://coarray.local");
    const segments = url.pathname.split("/").filter(Boolean);
    const releaseId = url.searchParams.get("releaseId")?.trim();
    if (segments.length !== 3 || segments[0] !== "app" || segments[1] !== "portal" || !segments[2] || !releaseId) {
      return null;
    }
    return {
      portalId: decodeURIComponent(segments[2]),
      releaseId,
    };
  } catch {
    return null;
  }
}
