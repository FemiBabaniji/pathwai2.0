import { NextResponse, type NextRequest } from "next/server";
import type { PublicPortalBoundaryResolution } from "./public-boundary";
import type { PortalRuntimeFamily } from "./runtime-family";
import {
  buildWrongFamilyFailureFromBoundary,
  jsonPublicPortalFailure,
} from "@/lib/public-runtime/shared/error-matrix";
import { recordPublicPortalObservabilityEvent } from "@/lib/public-runtime/shared/observability";

type ResolvedBoundary = Extract<PublicPortalBoundaryResolution, { ok: true }>;

export type GuardedPortalRouteBoundaryResult =
  | {
      ok: true;
      boundary: ResolvedBoundary;
      response: null;
    }
  | {
      ok: false;
      boundary: null;
      response: NextResponse | null;
    };

type BoundaryGuardContext = {
  errorMessage?: string;
  expectedRuntimeFamily: PortalRuntimeFamily;
  failClosedOnLookup: boolean;
  invite?: string | null;
  request: NextRequest;
  slug: string;
  token?: string | null;
};

function buildBoundaryLookupFailureResponse(args: { error: string; failClosedOnLookup: boolean; status: number }) {
  if (!args.failClosedOnLookup) {
    return null;
  }

  return NextResponse.json({ error: args.error }, { status: args.status });
}

function recordBoundaryLookupFailure(args: { error: string; message: string; request: NextRequest; slug: string; status: number; expectedRuntimeFamily: PortalRuntimeFamily }) {
  recordPublicPortalObservabilityEvent({
    event: "public_portal_boundary_lookup_failed",
    message: args.message,
    pathname: args.request.nextUrl.pathname,
    routeFamily: args.expectedRuntimeFamily,
    runtimeFamily: null,
    tenantId: null,
    portalId: null,
    portalSlug: args.slug,
    canonicalPath: null,
    statusCode: args.status,
    reason: args.error,
  });
}

function recordBoundaryResolved(args: { boundary: ResolvedBoundary; request: NextRequest; slug: string; expectedRuntimeFamily: PortalRuntimeFamily }) {
  recordPublicPortalObservabilityEvent({
    event: "public_portal_boundary_resolved",
    message: "Public portal API boundary resolved",
    pathname: args.request.nextUrl.pathname,
    routeFamily: args.expectedRuntimeFamily,
    runtimeFamily: args.boundary.descriptor.runtimeFamily,
    tenantId: args.boundary.tenantId,
    portalId: args.boundary.engagementId,
    portalSlug: args.slug,
    canonicalPath: args.boundary.canonicalApiPath,
    canonicalApiPath: args.boundary.canonicalApiPath,
    statusCode: 200,
    boundaryResolutionMs: args.boundary.metrics?.totalMs ?? null,
    descriptorResolutionMs: args.boundary.metrics?.descriptorResolutionMs ?? null,
    descriptorResolutionCount: args.boundary.metrics?.descriptorResolutionCount ?? null,
  });
}

function recordWrongFamilyFailure(args: { boundary: ResolvedBoundary; canonicalApiPath?: string | null; canonicalPagePath?: string | null; error: string; request: NextRequest; slug: string; status: number; expectedRuntimeFamily: PortalRuntimeFamily }) {
  recordPublicPortalObservabilityEvent({
    event: "public_portal_family_rejected",
    message: "Public portal API rejected wrong-family traffic",
    pathname: args.request.nextUrl.pathname,
    routeFamily: args.expectedRuntimeFamily,
    runtimeFamily: args.boundary.descriptor.runtimeFamily,
    tenantId: args.boundary.tenantId,
    portalId: args.boundary.engagementId,
    portalSlug: args.slug,
    canonicalPath: args.canonicalApiPath ?? args.canonicalPagePath ?? null,
    canonicalApiPath: args.canonicalApiPath ?? null,
    statusCode: args.status,
    reason: args.error,
    boundaryResolutionMs: args.boundary.metrics?.totalMs ?? null,
    descriptorResolutionMs: args.boundary.metrics?.descriptorResolutionMs ?? null,
    descriptorResolutionCount: args.boundary.metrics?.descriptorResolutionCount ?? null,
  });
}

export function buildThrownBoundaryLookupResult(context: BoundaryGuardContext, error: unknown): GuardedPortalRouteBoundaryResult {
  const reason = error instanceof Error ? error.message : "Boundary lookup failed";
  recordBoundaryLookupFailure({
    error: reason,
    message: "Public portal API boundary lookup threw before runtime resolution",
    request: context.request,
    slug: context.slug,
    status: 500,
    expectedRuntimeFamily: context.expectedRuntimeFamily,
  });

  return {
    ok: false,
    boundary: null,
    response: buildBoundaryLookupFailureResponse({
      failClosedOnLookup: context.failClosedOnLookup,
      status: 500,
      error: reason,
    }),
  };
}

export function buildResolvedPortalRouteBoundaryResult(context: BoundaryGuardContext, boundary: PublicPortalBoundaryResolution): GuardedPortalRouteBoundaryResult {
  if (!boundary.ok) {
    recordBoundaryLookupFailure({
      error: boundary.error,
      message: "Public portal API boundary lookup failed",
      request: context.request,
      slug: context.slug,
      status: boundary.status,
      expectedRuntimeFamily: context.expectedRuntimeFamily,
    });
    return {
      ok: false,
      boundary: null,
      response: buildBoundaryLookupFailureResponse({
        failClosedOnLookup: context.failClosedOnLookup,
        status: boundary.status,
        error: boundary.error,
      }),
    };
  }

  if (boundary.descriptor.runtimeFamily === context.expectedRuntimeFamily) {
    recordBoundaryResolved({
      boundary,
      request: context.request,
      slug: context.slug,
      expectedRuntimeFamily: context.expectedRuntimeFamily,
    });
    return { ok: true, boundary, response: null };
  }

  const failure = buildWrongFamilyFailureFromBoundary({
    boundary,
    expectedRuntimeFamily: context.expectedRuntimeFamily,
    slug: context.slug,
    pathname: context.request.nextUrl.pathname,
    token: context.token,
    invite: context.invite,
    errorMessage: context.errorMessage,
  });

  if (!failure) {
    return { ok: false, boundary: null, response: null };
  }

  recordWrongFamilyFailure({
    boundary,
    canonicalApiPath: failure.canonicalApiPath,
    canonicalPagePath: failure.canonicalPagePath,
    error: failure.error,
    request: context.request,
    slug: context.slug,
    status: failure.status,
    expectedRuntimeFamily: context.expectedRuntimeFamily,
  });

  return {
    ok: false,
    boundary: null,
    response: jsonPublicPortalFailure(failure),
  };
}
