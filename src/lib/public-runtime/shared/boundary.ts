import {
  type PortalRuntimeFamily,
} from "@/lib/portal/runtime-family";
import {
  getPortalServiceRoleDb,
  resolvePublicPortalBoundaryBySlugWithServiceRole,
} from "@/lib/portal/service-role-boundary";
import type { PortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import {
  guardPortalRouteRuntimeFamily,
  resolvePortalRouteRuntimeBoundary,
  type GuardedPortalRouteBoundaryResult,
} from "@/lib/portal/public-route-guard";
import {
  buildPublicPortalApiPath,
  buildPublicPortalPagePath,
  buildPublicPortalPageUrl,
  resolvePortalRuntimeFamilyFromPathname,
} from "@/lib/public-runtime/shared/routes";
import {
  resolvePublicPortalPageFamilyRedirectPath,
} from "@/lib/public-runtime/shared/error-matrix";
import { recordPublicPortalObservabilityEvent } from "@/lib/public-runtime/shared/observability";
import type { PublicPortalBoundaryResolution } from "@/lib/portal/public-boundary";

export {
  buildPublicPortalApiPath,
  buildPublicPortalPagePath,
  buildPublicPortalPageUrl,
  getPortalServiceRoleDb,
  guardPortalRouteRuntimeFamily,
  resolvePortalRouteRuntimeBoundary,
  resolvePortalRuntimeFamilyFromPathname,
  resolvePublicPortalBoundaryBySlugWithServiceRole,
};

export type { PortalRuntimeFamily };
export type { GuardedPortalRouteBoundaryResult };
export type { PortalServiceRoleDb };

type ResolvedPublicPortalBoundary = Extract<PublicPortalBoundaryResolution, { ok: true }>;

export function readPublicPortalSearchParam(value: string | string[] | undefined) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function resolvePublicPortalPageBoundaryWithServiceRole(args: {
  expectedRuntimeFamily: PortalRuntimeFamily;
  pathname: string;
  slug: string;
  token?: string | null;
  invite?: string | null;
  hostname?: string | null;
}) {
  const boundary = await resolvePublicPortalBoundaryBySlugWithServiceRole({
    slug: args.slug,
    token: args.token,
    inviteToken: args.invite,
    hostname: args.hostname,
  });

  if (!boundary.ok) {
    recordPublicPortalObservabilityEvent({
      event: "public_portal_boundary_lookup_failed",
      message: "Public portal page boundary lookup failed",
      pathname: args.pathname,
      routeFamily: args.expectedRuntimeFamily,
      runtimeFamily: null,
      tenantId: null,
      portalId: null,
      portalSlug: args.slug,
      canonicalPath: null,
      statusCode: boundary.status,
      reason: boundary.error,
    });
    return {
      boundary: null,
      redirectPath: null,
    } satisfies {
      boundary: ResolvedPublicPortalBoundary | null;
      redirectPath: string | null;
    };
  }

  const redirectPath = resolvePublicPortalPageFamilyRedirectPath({
    boundary,
    expectedRuntimeFamily: args.expectedRuntimeFamily,
    pathname: args.pathname,
    slug: args.slug,
    token: args.token,
    invite: args.invite,
  });

  if (!redirectPath) {
    recordPublicPortalObservabilityEvent({
      event: "public_portal_boundary_resolved",
      message: "Public portal page boundary resolved",
      pathname: args.pathname,
      routeFamily: args.expectedRuntimeFamily,
      runtimeFamily: boundary.descriptor.runtimeFamily,
      tenantId: boundary.tenantId,
      portalId: boundary.engagementId,
      portalSlug: args.slug,
      canonicalPath: boundary.canonicalPagePath,
      canonicalApiPath: boundary.canonicalApiPath,
      statusCode: 200,
      boundaryResolutionMs: boundary.metrics?.totalMs ?? null,
      descriptorResolutionMs: boundary.metrics?.descriptorResolutionMs ?? null,
      descriptorResolutionCount: boundary.metrics?.descriptorResolutionCount ?? null,
    });
    return {
      boundary,
      redirectPath: null,
    } satisfies {
      boundary: ResolvedPublicPortalBoundary | null;
      redirectPath: string | null;
    };
  }

  recordPublicPortalObservabilityEvent({
    event: "public_portal_family_redirect",
    message: "Public portal page redirected to the canonical family surface",
    pathname: args.pathname,
    routeFamily: args.expectedRuntimeFamily,
    runtimeFamily: boundary.descriptor.runtimeFamily,
    tenantId: boundary.tenantId,
    portalId: boundary.engagementId,
    portalSlug: args.slug,
    canonicalPath: redirectPath,
    canonicalApiPath: boundary.canonicalApiPath,
    statusCode: 307,
    boundaryResolutionMs: boundary.metrics?.totalMs ?? null,
    descriptorResolutionMs: boundary.metrics?.descriptorResolutionMs ?? null,
    descriptorResolutionCount: boundary.metrics?.descriptorResolutionCount ?? null,
  });

  return {
    boundary: null,
    redirectPath,
  } satisfies {
    boundary: ResolvedPublicPortalBoundary | null;
    redirectPath: string | null;
  };
}

export async function resolvePublicPortalPageRedirectPathWithServiceRole(args: {
  expectedRuntimeFamily: PortalRuntimeFamily;
  pathname: string;
  slug: string;
  token?: string | null;
  invite?: string | null;
  hostname?: string | null;
}) {
  const result = await resolvePublicPortalPageBoundaryWithServiceRole(args);
  return result.redirectPath;
}
