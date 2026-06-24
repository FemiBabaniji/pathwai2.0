import { ACCELERATOR_WRITE_ROLES } from "@/lib/accelerator/access";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import {
  isBfnDemoAdminGateEnabled,
  resolveBfnDemoAdminPageContext,
} from "@/lib/accelerator/bfn/demo-admin-access";
import {
  isAcceleratorPortalApprovedForVisibility,
  loadAcceleratorPortalIntakeReviewByPortalId,
} from "@/lib/accelerator/intake-review";
import { optionalAuth } from "@/lib/auth/requireAuth";
import type { PublicPortalBoundaryResolution } from "@/lib/portal/public-boundary";
import { buildPortalPagePath, loadPortalRuntimeDescriptorForTenantId, type PortalRuntimeFamily } from "@/lib/portal/runtime-family";
import {
  buildWrongFamilyPublicPortalFailure,
} from "@/lib/public-runtime/shared/error-matrix";
import { recordPublicPortalObservabilityEvent } from "@/lib/public-runtime/shared/observability";
import { resolveTenantMembership } from "@/lib/tenant/auth";
import {
  isTokenExpired,
  loadPortalAccessEngagementById,
  resolveAuthenticatedPortalParticipantAccess,
  resolvePortalAccessEngagementBySlug,
  secretsMatch,
} from "./access-core";
import { getPortalServiceRoleDb, type PortalServiceRoleDb } from "./service-role-boundary";
import type { PortalAccessEngagementRow, PortalAccessResult } from "./access-types";

type PortalTenantRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  owner_user_id?: string | null;
  status?: string | null;
};

type AcceleratorPortalRuntimeFamily = Extract<PortalRuntimeFamily, "accelerator" | "immigration">;

function isAcceleratorPortalRuntimeFamily(
  value: PortalRuntimeFamily | null | undefined,
): value is AcceleratorPortalRuntimeFamily {
  return value === "accelerator" || value === "immigration";
}

async function resolveFounderRuntimeFamilyForEngagement(args: {
  supabase: PortalServiceRoleDb;
  engagement: PortalAccessEngagementRow;
}) {
  if (!args.engagement.tenant_id) {
    return null;
  }

  const { data: descriptor, error } = await loadPortalRuntimeDescriptorForTenantId({
    db: args.supabase,
    tenantId: args.engagement.tenant_id,
  });

  if (error || !isAcceleratorPortalRuntimeFamily(descriptor?.runtimeFamily)) {
    return null;
  }

  return descriptor.runtimeFamily;
}

async function loadFounderPublishedRuntimeForFamily(args: {
  supabase: PortalServiceRoleDb;
  engagementId: string;
  runtimeFamily: AcceleratorPortalRuntimeFamily;
}) {
  if (args.runtimeFamily === "immigration") {
    const { loadPublishedImmigrationPortalRuntimeByEngagementId } = await import("@/lib/immigration/published-runtime");
    return loadPublishedImmigrationPortalRuntimeByEngagementId({
      db: args.supabase,
      engagementId: args.engagementId,
    });
  }

  const { loadPublishedAcceleratorPortalRuntimeByEngagementId } = await import("@/lib/portal/load-published-founder-runtime");
  return loadPublishedAcceleratorPortalRuntimeByEngagementId({
    db: args.supabase,
    engagementId: args.engagementId,
  });
}

async function resolveAcceleratorTenantMemberAccess(args: {
  engagement: PortalAccessEngagementRow;
  supabase: PortalServiceRoleDb;
  userId: string;
}) {
  if (!args.engagement.tenant_id) {
    return null;
  }

  const { data: tenantRow, error: tenantError } = await args.supabase
    .from("tenants")
    .select("id, slug, name, owner_user_id, status")
    .eq("id", args.engagement.tenant_id)
    .maybeSingle();

  if (tenantError || !tenantRow) {
    if (tenantError) {
      console.error("Portal tenant lookup error:", tenantError);
    }
    return null;
  }

  const tenant = tenantRow as PortalTenantRow;
  if (tenant.status === "suspended" || tenant.status === "archived") {
    return null;
  }

  const membership = await resolveTenantMembership(args.userId, {
    id: tenant.id,
    slug: tenant.slug ?? tenant.id,
    name: tenant.name ?? tenant.slug ?? tenant.id,
    ownerUserId: tenant.owner_user_id ?? null,
    status: tenant.status ?? null,
    hostname: "",
    domainKind: null,
    isPrimary: true,
  });

  if (!membership || !ACCELERATOR_WRITE_ROLES.includes(membership.tenantRole)) {
    return null;
  }

  return membership.tenantRole;
}

function buildTenantHostContextFromPortalTenantRow(tenant: PortalTenantRow) {
  return {
    id: tenant.id,
    slug: tenant.slug ?? tenant.id,
    name: tenant.name ?? tenant.slug ?? tenant.id,
    ownerUserId: tenant.owner_user_id ?? null,
    status: tenant.status ?? null,
    hostname: "",
    domainKind: null,
    isPrimary: true,
  } as const;
}

async function resolveBfnDemoAdminPortalAccess(args: {
  engagement: PortalAccessEngagementRow;
  supabase: PortalServiceRoleDb;
}) {
  if (!isBfnDemoAdminGateEnabled() || !args.engagement.tenant_id) {
    return null;
  }

  const { data: tenantRow, error: tenantError } = await args.supabase
    .from("tenants")
    .select("id, slug, name, owner_user_id, status")
    .eq("id", args.engagement.tenant_id)
    .maybeSingle();

  if (tenantError || !tenantRow) {
    if (tenantError) {
      console.error("BFN demo portal tenant lookup error:", tenantError);
    }
    return null;
  }

  const tenant = tenantRow as PortalTenantRow;
  if (tenant.status === "suspended" || tenant.status === "archived") {
    return null;
  }

  const demoContext = await resolveBfnDemoAdminPageContext({
    allowedRoles: ACCELERATOR_WRITE_ROLES,
    supabase: args.supabase,
    tenant: buildTenantHostContextFromPortalTenantRow(tenant),
  });

  return demoContext?.tenantRole ?? null;
}

async function resolveCrossPortalFounderReadonlyAccess(args: {
  engagement: PortalAccessEngagementRow;
  slug: string;
  supabase: PortalServiceRoleDb;
  userId: string;
}) {
  if (!args.engagement.tenant_id) {
    return false;
  }

  const { data: tenantRow, error: tenantError } = await args.supabase
    .from("tenants")
    .select("id, slug, name, owner_user_id, status")
    .eq("id", args.engagement.tenant_id)
    .maybeSingle();

  if (tenantError || !tenantRow) {
    if (tenantError) {
      console.error("Cross-portal founder tenant lookup error:", tenantError);
    }
    return false;
  }

  const tenant = tenantRow as PortalTenantRow;
  if (tenant.status === "suspended" || tenant.status === "archived") {
    return false;
  }

  const [
    { loadClaimedPortalOwnerships },
    { loadAcceleratorNetworkDirectoryContext },
  ] = await Promise.all([
    import("@/lib/accelerator/bfn/rbac-owned-portals"),
    import("@/lib/accelerator/network-directory/load"),
  ]);

  const claimedPortals = await loadClaimedPortalOwnerships({
    db: args.supabase,
    tenantId: tenant.id,
    userId: args.userId,
    participantRole: "client_contact",
  });

  if (claimedPortals.length === 0 || claimedPortals.some((portal) => portal.portalSlug === args.slug)) {
    return false;
  }

  const directoryContext = await loadAcceleratorNetworkDirectoryContext({
    db: args.supabase,
    tenantSlug: tenant.slug ?? tenant.id,
    tenant: buildTenantHostContextFromPortalTenantRow(tenant),
    profileHydration: "lazy",
  });

  if (!directoryContext) {
    return false;
  }

  return directoryContext.visibleRecords.some((record) => (
    record.portalId === args.engagement.id || record.portalSlug === args.slug
  ));
}

async function resolveFounderPortalAccessForEngagement(args: {
  supabase: PortalServiceRoleDb;
  engagement: PortalAccessEngagementRow;
  slug: string;
  token?: string | null;
  inviteToken?: string | null;
  pathname?: string | null;
  runtimeFamily: AcceleratorPortalRuntimeFamily;
  expectedRuntimeFamily?: AcceleratorPortalRuntimeFamily | null;
  canonicalPath: string;
}): Promise<PortalAccessResult> {
  const runtimeFamily = args.runtimeFamily;
  const requestedRuntimeFamily = args.expectedRuntimeFamily ?? runtimeFamily;
  const engagement = args.engagement;
  if (args.expectedRuntimeFamily && runtimeFamily !== args.expectedRuntimeFamily) {
    const failure: Extract<PortalAccessResult, { ok: false }> = {
      ok: false,
      ...buildWrongFamilyPublicPortalFailure({
        expectedRuntimeFamily: args.expectedRuntimeFamily,
        actualRuntimeFamily: runtimeFamily,
        slug: args.slug,
        token: args.token ?? null,
        invite: args.inviteToken ?? null,
        errorMessage: `This endpoint only serves ${args.expectedRuntimeFamily} portals.`,
      }),
    };
    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_denied",
      message: "Founder-family portal access rejected because the request hit the wrong family namespace",
      pathname: args.pathname,
      routeFamily: args.expectedRuntimeFamily,
      runtimeFamily,
      tenantId: engagement.tenant_id ?? null,
      portalId: engagement.id,
      portalSlug: args.slug,
      canonicalPath: failure.canonicalApiPath ?? failure.canonicalPagePath ?? null,
      canonicalApiPath: failure.canonicalApiPath ?? null,
      statusCode: failure.status,
      reason: failure.error,
    });
    return failure;
  }

  const { data: publishedRuntime, error: publishedRuntimeError } = await loadFounderPublishedRuntimeForFamily({
    supabase: args.supabase,
    engagementId: engagement.id,
    runtimeFamily,
  });

  if (publishedRuntimeError) {
    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_denied",
      message: "Founder-family portal access failed while loading published runtime",
      pathname: args.pathname,
      routeFamily: requestedRuntimeFamily,
      runtimeFamily,
      tenantId: engagement.tenant_id ?? null,
      portalId: engagement.id,
      portalSlug: args.slug,
      canonicalPath: args.canonicalPath,
      statusCode: 500,
      reason: publishedRuntimeError.message || "Failed to resolve portal runtime",
    });
    return { ok: false, status: 500, error: publishedRuntimeError.message || "Failed to resolve portal runtime" };
  }

  if (!publishedRuntime) {
    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_denied",
      message: "Founder-family portal access denied because the portal is not published",
      pathname: args.pathname,
      routeFamily: requestedRuntimeFamily,
      runtimeFamily,
      tenantId: engagement.tenant_id ?? null,
      portalId: engagement.id,
      portalSlug: args.slug,
      canonicalPath: args.canonicalPath,
      statusCode: 404,
      reason: "Portal not published",
    });
    return { ok: false, status: 404, error: "Portal not published" };
  }

  const demoTenantRole = await resolveBfnDemoAdminPortalAccess({
    engagement,
    supabase: args.supabase,
  });

  if (demoTenantRole) {
    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_resolved",
      message: "Founder-family portal access resolved for the BFN demo admin",
      pathname: args.pathname,
      routeFamily: runtimeFamily,
      runtimeFamily,
      tenantId: engagement.tenant_id ?? null,
      portalId: engagement.id,
      portalSlug: args.slug,
      canonicalPath: args.canonicalPath,
      statusCode: 200,
      accessMode: "tenant_member",
    });

    return {
      ok: true,
      engagement,
      accessMode: "tenant_member",
      participant: null,
      tenantRole: demoTenantRole,
    };
  }

  if (args.token) {
    if (!secretsMatch(engagement.share_token ?? null, args.token)) {
      recordPublicPortalObservabilityEvent({
        event: "public_portal_access_denied",
        message: "Founder-family token access failed",
        pathname: args.pathname,
        routeFamily: runtimeFamily,
        runtimeFamily,
        tenantId: engagement.tenant_id ?? null,
        portalId: engagement.id,
        portalSlug: args.slug,
        canonicalPath: args.canonicalPath,
        statusCode: 404,
        reason: "Engagement not found or invalid token",
      });
      return { ok: false, status: 404, error: "Engagement not found or invalid token" };
    }

    if (engagement.share_token_revoked_at) {
      recordPublicPortalObservabilityEvent({
        event: "public_portal_access_denied",
        message: "Founder-family token access was rejected because the link was revoked",
        pathname: args.pathname,
        routeFamily: runtimeFamily,
        runtimeFamily,
        tenantId: engagement.tenant_id ?? null,
        portalId: engagement.id,
        portalSlug: args.slug,
        canonicalPath: args.canonicalPath,
        statusCode: 403,
        reason: "Access has been revoked. Please request a new link.",
      });
      return { ok: false, status: 403, error: "Access has been revoked. Please request a new link." };
    }

    if (isTokenExpired(engagement.share_token_expires_at)) {
      recordPublicPortalObservabilityEvent({
        event: "public_portal_access_denied",
        message: "Founder-family token access was rejected because the link expired",
        pathname: args.pathname,
        routeFamily: runtimeFamily,
        runtimeFamily,
        tenantId: engagement.tenant_id ?? null,
        portalId: engagement.id,
        portalSlug: args.slug,
        canonicalPath: args.canonicalPath,
        statusCode: 403,
        reason: "Access token has expired. Please request a new link.",
      });
      return { ok: false, status: 403, error: "Access token has expired. Please request a new link." };
    }

    if (engagement.tenant_id) {
      const settings = await loadAcceleratorAdminSettingsForTenant({
        db: args.supabase,
        tenantId: engagement.tenant_id,
        tenantName: engagement.name ?? engagement.slug,
      });
      const intakeReview = await loadAcceleratorPortalIntakeReviewByPortalId({
        db: args.supabase,
        tenantId: engagement.tenant_id,
        portalId: engagement.id,
      });

      if (
        !settings.allowPublicProfiles
        || !isAcceleratorPortalApprovedForVisibility({
          settings,
          intakeReviewStatus: intakeReview?.status ?? null,
        })
      ) {
        const errorMessage = !settings.allowPublicProfiles
          ? "Public accelerator profiles are disabled for this program."
          : "This accelerator profile is still waiting for operator approval.";
        recordPublicPortalObservabilityEvent({
          event: "public_portal_access_denied",
          message: "Founder-family token access was rejected by public visibility policy",
          pathname: args.pathname,
          routeFamily: runtimeFamily,
          runtimeFamily,
          tenantId: engagement.tenant_id ?? null,
          portalId: engagement.id,
          portalSlug: args.slug,
          canonicalPath: args.canonicalPath,
          statusCode: 403,
          reason: errorMessage,
        });
        return {
          ok: false,
          status: 403,
          error: errorMessage,
        };
      }
    }

    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_resolved",
      message: "Founder-family portal access resolved through share token",
      pathname: args.pathname,
      routeFamily: runtimeFamily,
      runtimeFamily,
      tenantId: engagement.tenant_id ?? null,
      portalId: engagement.id,
      portalSlug: args.slug,
      canonicalPath: args.canonicalPath,
      statusCode: 200,
      accessMode: "token",
    });
    return {
      ok: true,
      engagement,
      accessMode: "token",
      participant: null,
      tenantRole: null,
    };
  }

  const auth = await optionalAuth();
  if (!auth?.user) {
    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_denied",
      message: "Founder-family portal access requires authentication",
      pathname: args.pathname,
      routeFamily: runtimeFamily,
      runtimeFamily,
      tenantId: engagement.tenant_id ?? null,
      portalId: engagement.id,
      portalSlug: args.slug,
      canonicalPath: args.canonicalPath,
      statusCode: 401,
      reason: "Authentication required",
    });
    return { ok: false, status: 401, error: "Authentication required" };
  }

  const tenantRole = await resolveAcceleratorTenantMemberAccess({
    engagement,
    supabase: args.supabase,
    userId: auth.user.id,
  });

  if (tenantRole) {
    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_resolved",
      message: "Founder-family portal access resolved for a tenant member",
      pathname: args.pathname,
      routeFamily: runtimeFamily,
      runtimeFamily,
      tenantId: engagement.tenant_id ?? null,
      portalId: engagement.id,
      portalSlug: args.slug,
      canonicalPath: args.canonicalPath,
      statusCode: 200,
      accessMode: "tenant_member",
    });
    return {
      ok: true,
      engagement,
      accessMode: "tenant_member",
      participant: null,
      tenantRole,
    };
  }

  const participantAccess = await resolveAuthenticatedPortalParticipantAccess({
    supabase: args.supabase,
    engagement,
    inviteToken: args.inviteToken,
    user: auth.user,
  });

  if (!participantAccess.ok) {
    if (!args.token && !args.inviteToken) {
      const crossPortalReadonlyAccess = await resolveCrossPortalFounderReadonlyAccess({
        engagement,
        slug: args.slug,
        supabase: args.supabase,
        userId: auth.user.id,
      });

      if (crossPortalReadonlyAccess) {
        recordPublicPortalObservabilityEvent({
          event: "public_portal_access_resolved",
          message: "Founder-family portal access resolved for a claimed founder browsing another visible portal",
          pathname: args.pathname,
          routeFamily: runtimeFamily,
          runtimeFamily,
          tenantId: engagement.tenant_id ?? null,
          portalId: engagement.id,
          portalSlug: args.slug,
          canonicalPath: args.canonicalPath,
          statusCode: 200,
          accessMode: "cross_portal_founder_readonly",
        });

        return {
          ok: true,
          engagement,
          accessMode: "cross_portal_founder_readonly",
          participant: null,
          tenantRole: null,
        };
      }
    }

    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_denied",
      message: "Founder-family participant access was rejected",
      pathname: args.pathname,
      routeFamily: runtimeFamily,
      runtimeFamily,
      tenantId: engagement.tenant_id ?? null,
      portalId: engagement.id,
      portalSlug: args.slug,
      canonicalPath: args.canonicalPath,
      statusCode: participantAccess.status,
      reason: participantAccess.error,
    });
    return participantAccess;
  }

  recordPublicPortalObservabilityEvent({
    event: "public_portal_access_resolved",
    message: "Founder-family participant access resolved",
    pathname: args.pathname,
    routeFamily: runtimeFamily,
    runtimeFamily,
    tenantId: engagement.tenant_id ?? null,
    portalId: engagement.id,
    portalSlug: args.slug,
    canonicalPath: args.canonicalPath,
    statusCode: 200,
    accessMode: participantAccess.accessMode,
  });

  return participantAccess;
}

export async function resolveAcceleratorPortalAccessFromBoundary(args: {
  boundary: Extract<PublicPortalBoundaryResolution, { ok: true }>;
  token?: string | null;
  inviteToken?: string | null;
  pathname?: string | null;
  expectedRuntimeFamily?: AcceleratorPortalRuntimeFamily | null;
}): Promise<PortalAccessResult> {
  const supabase = getPortalServiceRoleDb();
  const runtimeFamily = args.boundary.descriptor.runtimeFamily;

  if (!supabase) {
    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_denied",
      message: "Founder-family portal access failed before lookup because the database bridge was unavailable",
      pathname: args.pathname,
      routeFamily: args.expectedRuntimeFamily ?? "accelerator",
      runtimeFamily: isAcceleratorPortalRuntimeFamily(runtimeFamily) ? runtimeFamily : null,
      tenantId: args.boundary.tenantId,
      portalId: args.boundary.engagementId,
      portalSlug: null,
      canonicalPath: args.boundary.canonicalPagePath,
      statusCode: 500,
      reason: "Database not configured",
    });
    return { ok: false, status: 500, error: "Database not configured" };
  }

  if (!isAcceleratorPortalRuntimeFamily(runtimeFamily)) {
    return { ok: false, status: 404, error: "Accelerator portal not found" };
  }

  const engagementLookup = await loadPortalAccessEngagementById({
    supabase,
    engagementId: args.boundary.engagementId,
  });
  if (!engagementLookup.ok) {
    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_denied",
      message: "Founder-family portal access lookup failed after boundary resolution",
      pathname: args.pathname,
      routeFamily: args.expectedRuntimeFamily ?? runtimeFamily,
      runtimeFamily,
      tenantId: args.boundary.tenantId,
      portalId: args.boundary.engagementId,
      portalSlug: null,
      canonicalPath: args.boundary.canonicalPagePath,
      statusCode: engagementLookup.status,
      reason: engagementLookup.error,
    });
    return engagementLookup;
  }

  return resolveFounderPortalAccessForEngagement({
    supabase,
    engagement: engagementLookup.engagement,
    slug: engagementLookup.engagement.slug,
    token: args.token,
    inviteToken: args.inviteToken,
    pathname: args.pathname,
    runtimeFamily,
    expectedRuntimeFamily: args.expectedRuntimeFamily,
    canonicalPath: args.boundary.canonicalPagePath,
  });
}

export async function resolveAcceleratorPortalAccessBySlug(args: {
  slug: string;
  token?: string | null;
  inviteToken?: string | null;
  hostname?: string | null;
  pathname?: string | null;
  expectedRuntimeFamily?: AcceleratorPortalRuntimeFamily | null;
}): Promise<PortalAccessResult> {
  const requestedRuntimeFamily = args.expectedRuntimeFamily ?? "accelerator";
  const supabase = getPortalServiceRoleDb();
  if (!supabase) {
    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_denied",
      message: "Founder-family portal access failed before lookup because the database bridge was unavailable",
      pathname: args.pathname,
      routeFamily: requestedRuntimeFamily,
      runtimeFamily: requestedRuntimeFamily,
      tenantId: null,
      portalId: null,
      portalSlug: args.slug,
      canonicalPath: buildPortalPagePath({
        runtimeFamily: requestedRuntimeFamily,
        slug: args.slug,
        token: args.token ?? null,
        invite: args.inviteToken ?? null,
      }),
      statusCode: 500,
      reason: "Database not configured",
    });
    return { ok: false, status: 500, error: "Database not configured" };
  }

  const engagementLookup = await resolvePortalAccessEngagementBySlug({
    supabase,
    slug: args.slug,
    token: args.token,
    inviteToken: args.inviteToken,
    hostname: args.hostname,
  });
  if (!engagementLookup.ok) {
    recordPublicPortalObservabilityEvent({
      event: "public_portal_access_denied",
      message: "Founder-family portal access lookup failed",
      pathname: args.pathname,
      routeFamily: requestedRuntimeFamily,
      runtimeFamily: requestedRuntimeFamily,
      tenantId: null,
      portalId: null,
      portalSlug: args.slug,
      canonicalPath: buildPortalPagePath({
        runtimeFamily: requestedRuntimeFamily,
        slug: args.slug,
        token: args.token ?? null,
        invite: args.inviteToken ?? null,
      }),
      statusCode: engagementLookup.status,
      reason: engagementLookup.error,
    });
    return engagementLookup;
  }

  const runtimeFamily = await resolveFounderRuntimeFamilyForEngagement({
    supabase,
    engagement: engagementLookup.engagement,
  });

  if (!runtimeFamily) {
    return { ok: false, status: 404, error: "Accelerator portal not found" };
  }

  return resolveFounderPortalAccessForEngagement({
    supabase,
    engagement: engagementLookup.engagement,
    slug: args.slug,
    token: args.token,
    inviteToken: args.inviteToken,
    pathname: args.pathname,
    runtimeFamily,
    expectedRuntimeFamily: args.expectedRuntimeFamily,
    canonicalPath: buildPortalPagePath({
      runtimeFamily,
      slug: args.slug,
      token: args.token ?? null,
      invite: args.inviteToken ?? null,
    }),
  });
}
