import { NextResponse } from "next/server";
import type { PublicPortalBoundaryResolution } from "@/lib/portal/public-boundary";
import {
  resolveCanonicalApiBase,
  resolveCanonicalPageBase,
  type PortalRuntimeFamily,
} from "@/lib/portal/runtime-family";
import {
  buildPublicPortalApiPath,
  buildPublicPortalPagePath,
} from "./routes";

export type PublicPortalErrorBehavior = "redirect" | "reject" | "not_found" | "gone";
export type PublicPortalErrorSurface = "page" | "api" | "legacy_route";
export type PublicPortalFailureCode = "wrong_runtime_family" | "not_found" | "gone";

export type PublicPortalErrorMatrixEntry = {
  id: string;
  surface: PublicPortalErrorSurface;
  behavior: PublicPortalErrorBehavior;
  statusCode: number;
  rule: string;
};

export const PUBLIC_PORTAL_ERROR_MATRIX = [
  {
    id: "wrong_family_page_request",
    surface: "page",
    behavior: "redirect",
    statusCode: 307,
    rule: "Wrong-family page hits redirect to the canonical page path for the resolved runtime family, preserving slug, subpage suffix, and token/invite params.",
  },
  {
    id: "wrong_family_api_request",
    surface: "api",
    behavior: "reject",
    statusCode: 409,
    rule: "Wrong-family API and mutation hits reject before runtime-specific logic runs, with canonical family metadata for the caller.",
  },
  {
    id: "missing_or_invalid_portal",
    surface: "api",
    behavior: "not_found",
    statusCode: 404,
    rule: "Missing slugs, invalid share tokens, revoked invites, or unresolved portal resources fail closed as not found unless a more specific auth policy applies.",
  },
  {
    id: "retired_legacy_route",
    surface: "legacy_route",
    behavior: "gone",
    statusCode: 410,
    rule: "Intentionally retired public routes fail closed with gone responses when no compatibility redirect remains.",
  },
] as const satisfies readonly PublicPortalErrorMatrixEntry[];

export type PublicPortalRouteFailure = {
  status: number;
  error: string;
  code: PublicPortalFailureCode;
  runtimeFamily?: PortalRuntimeFamily | null;
  canonicalPagePath?: string | null;
  canonicalApiPath?: string | null;
};

type PublicPortalSurfaceKind = "page" | "api";

function trimLeadingSlash(value: string) {
  return value.startsWith("/") ? value.slice(1) : value;
}

function readBoundaryRuntimeFamily(boundary: PublicPortalBoundaryResolution) {
  return boundary.ok ? boundary.descriptor.runtimeFamily : null;
}

export function derivePublicPortalSurfaceSuffix(args: {
  pathname?: string | null;
  expectedRuntimeFamily: PortalRuntimeFamily;
  slug: string;
  surfaceKind: PublicPortalSurfaceKind;
}) {
  const pathname = args.pathname?.split("?")[0] ?? null;
  if (!pathname) return "";

  const base = args.surfaceKind === "api"
    ? resolveCanonicalApiBase(args.expectedRuntimeFamily)
    : resolveCanonicalPageBase(args.expectedRuntimeFamily);
  const encodedSlug = encodeURIComponent(args.slug);
  const prefix = `${base}/${encodedSlug}`;

  if (pathname === prefix || pathname === `${prefix}/`) {
    return "";
  }

  if (!pathname.startsWith(`${prefix}/`)) {
    return "";
  }

  return trimLeadingSlash(pathname.slice(prefix.length));
}

export function resolvePublicPortalPageFamilyRedirectPath(args: {
  boundary: Extract<PublicPortalBoundaryResolution, { ok: true }>;
  expectedRuntimeFamily: PortalRuntimeFamily;
  slug: string;
  pathname?: string | null;
  token?: string | null;
  invite?: string | null;
}) {
  if (args.boundary.descriptor.runtimeFamily === args.expectedRuntimeFamily) {
    return null;
  }

  const suffix = derivePublicPortalSurfaceSuffix({
    pathname: args.pathname,
    expectedRuntimeFamily: args.expectedRuntimeFamily,
    slug: args.slug,
    surfaceKind: "page",
  });

  return buildPublicPortalPagePath({
    runtimeFamily: args.boundary.descriptor.runtimeFamily,
    slug: args.slug,
    token: args.token,
    invite: args.invite,
    suffix: suffix || undefined,
  });
}

export function buildWrongFamilyPublicPortalFailure(args: {
  expectedRuntimeFamily: PortalRuntimeFamily;
  actualRuntimeFamily: PortalRuntimeFamily;
  slug: string;
  pathname?: string | null;
  token?: string | null;
  invite?: string | null;
  errorMessage?: string;
}) {
  const apiSuffix = derivePublicPortalSurfaceSuffix({
    pathname: args.pathname,
    expectedRuntimeFamily: args.expectedRuntimeFamily,
    slug: args.slug,
    surfaceKind: "api",
  });

  return {
    status: 409,
    code: "wrong_runtime_family" as const,
    error: args.errorMessage ?? `This endpoint only serves ${args.expectedRuntimeFamily} portals.`,
    runtimeFamily: args.actualRuntimeFamily,
    canonicalPagePath: buildPublicPortalPagePath({
      runtimeFamily: args.actualRuntimeFamily,
      slug: args.slug,
      token: args.token,
      invite: args.invite,
    }),
    canonicalApiPath: buildPublicPortalApiPath({
      runtimeFamily: args.actualRuntimeFamily,
      slug: args.slug,
      token: args.token,
      invite: args.invite,
      suffix: apiSuffix || undefined,
    }),
  };
}

export function buildPublicPortalNotFoundFailure(error = "Portal not found"): PublicPortalRouteFailure {
  return {
    status: 404,
    error,
    code: "not_found",
    runtimeFamily: null,
    canonicalPagePath: null,
    canonicalApiPath: null,
  };
}

export function buildPublicPortalGoneFailure(error: string): PublicPortalRouteFailure {
  return {
    status: 410,
    error,
    code: "gone",
    runtimeFamily: null,
    canonicalPagePath: null,
    canonicalApiPath: null,
  };
}

export function buildWrongFamilyFailureFromBoundary(args: {
  boundary: PublicPortalBoundaryResolution;
  expectedRuntimeFamily: PortalRuntimeFamily;
  slug: string;
  pathname?: string | null;
  token?: string | null;
  invite?: string | null;
  errorMessage?: string;
}) {
  const runtimeFamily = readBoundaryRuntimeFamily(args.boundary);
  if (!runtimeFamily || runtimeFamily === args.expectedRuntimeFamily) {
    return null;
  }

  return buildWrongFamilyPublicPortalFailure({
    expectedRuntimeFamily: args.expectedRuntimeFamily,
    actualRuntimeFamily: runtimeFamily,
    slug: args.slug,
    pathname: args.pathname,
    token: args.token,
    invite: args.invite,
    errorMessage: args.errorMessage,
  });
}

export function jsonPublicPortalFailure(failure: PublicPortalRouteFailure) {
  const body: Record<string, unknown> = {
    error: failure.error,
  };

  if (failure.runtimeFamily) {
    body.runtimeFamily = failure.runtimeFamily;
  }
  if (failure.canonicalPagePath) {
    body.canonicalPagePath = failure.canonicalPagePath;
  }
  if (failure.canonicalApiPath) {
    body.canonicalApiPath = failure.canonicalApiPath;
  }

  return NextResponse.json(body, { status: failure.status });
}
