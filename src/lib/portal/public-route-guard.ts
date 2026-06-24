import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolvePublicPortalBoundaryBySlug } from "./public-boundary";
import { resolvePublicPortalBoundaryBySlugWithServiceRole } from "./service-role-boundary";
import type { PortalRuntimeFamily } from "./runtime-family";
import {
  buildResolvedPortalRouteBoundaryResult,
  buildThrownBoundaryLookupResult,
  type GuardedPortalRouteBoundaryResult,
} from "./public-route-guard-helpers";

type GuardResult = Promise<NextResponse | null>;

export async function resolvePortalRouteRuntimeBoundary(args: {
  db?: SupabaseClient | null;
  request: NextRequest;
  slug: string;
  token?: string | null;
  invite?: string | null;
  expectedRuntimeFamily: PortalRuntimeFamily;
  errorMessage?: string;
  failClosedOnLookup?: boolean;
}): Promise<GuardedPortalRouteBoundaryResult> {
  const db = args.db;
  const failClosedOnLookup = args.failClosedOnLookup ?? false;
  const hostname = args.request.headers.get("x-forwarded-host") || args.request.headers.get("host");
  const sharedContext = {
    errorMessage: args.errorMessage,
    expectedRuntimeFamily: args.expectedRuntimeFamily,
    failClosedOnLookup,
    invite: args.invite,
    request: args.request,
    slug: args.slug,
    token: args.token,
  };

  if (!db || typeof (db as { from?: unknown }).from !== "function") {
    try {
      const boundary = await resolvePublicPortalBoundaryBySlugWithServiceRole({
        slug: args.slug,
        token: args.token,
        inviteToken: args.invite,
        hostname,
      });
      return buildResolvedPortalRouteBoundaryResult(sharedContext, boundary);
    } catch (error) {
      return buildThrownBoundaryLookupResult(sharedContext, error);
    }
  }

  try {
    const boundary = await resolvePublicPortalBoundaryBySlug({
      db,
      slug: args.slug,
      token: args.token,
      inviteToken: args.invite,
      hostname,
    });
    return buildResolvedPortalRouteBoundaryResult(sharedContext, boundary);
  } catch (error) {
    return buildThrownBoundaryLookupResult(sharedContext, error);
  };
}

export async function guardPortalRouteRuntimeFamily(args: {
  db?: SupabaseClient | null;
  request: NextRequest;
  slug: string;
  token?: string | null;
  invite?: string | null;
  expectedRuntimeFamily: PortalRuntimeFamily;
  errorMessage?: string;
}): GuardResult {
  const result = await resolvePortalRouteRuntimeBoundary({
    ...args,
    failClosedOnLookup: false,
  });

  return result.response;
}
