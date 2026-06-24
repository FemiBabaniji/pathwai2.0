import { type NextRequest, NextResponse } from "next/server";
import {
  allowsUnauthenticatedHostStyleAcceleratorAccess,
} from "@/lib/accelerator/productization";
import { readAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-read";
import { loadPortalRuntimeDescriptorForTenantId } from "@/lib/portal/runtime-family";
import { canUseDevelopmentPlatformAdminBypassForHost } from "@/lib/platform-admin-dev-bypass";
import { isPublicRateLimitedPath, maybeApplyPublicRateLimit } from "@/lib/security/rate-limit";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { updateSession } from "@/lib/supabase/middleware";
import {
  isTenantDashboardPath,
  mapTenantExternalPathToInternal,
  resolveTenantFromRequest,
  TENANT_OVERRIDE_COOKIE,
  TENANT_OVERRIDE_PARAM,
} from "@/lib/tenant/resolve";
import { splitHostAndPort } from "@/lib/tenant/url";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";

const AUTH_PROTECTED_ROUTES = ["/admin", "/dashboard"];
const EDGE_PROTECTED_PAGE_PATHS = ["/auth/login", "/intake/owner", "/portal", "/portal/owner", "/t/portal", "/i/portal"];
const EDGE_PROTECTED_API_PATHS = ["/api/intake/owner", "/api/intake/tally", "/api/portal", "/api/t/portal", "/api/i/portal", "/api/webhooks"];
const DEFAULT_EDGE_TRUST_HEADER_NAME = "x-coarray-edge-auth";

type EdgeAttackPattern = {
  id: string;
  pattern: RegExp;
};

const EDGE_ATTACK_PATTERNS: EdgeAttackPattern[] = [
  { id: "path-traversal", pattern: /\.\.(?:\/|\\|%2f|%5c)/i },
  { id: "xss-script-tag", pattern: /(?:<|%3c)\s*script\b/i },
  { id: "sqli-union-select", pattern: /\bunion(?:\s|%20)+(?:all(?:\s|%20)+)?select\b/i },
  { id: "sqli-tautology", pattern: /\bor(?:\s|%20)+1=1\b/i },
  { id: "sqli-timing", pattern: /\b(?:sleep|benchmark)\s*\(/i },
  { id: "schema-enumeration", pattern: /\binformation_schema\b/i },
];

const PROXY_LOOKUP_TTL_MS = 5 * 60 * 1000;
const NON_PORTAL_INTERNAL_SEGMENTS = new Set([
  "dashboard",
  "fleets",
  "auth",
  "admin",
  "invite",
  "community",
  "directory",
  "pathwai",
  "founder-intake",
  "owner-intake",
  "intake",
  "widget-library-demo",
  "browser-extension-test",
]);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApiRoute = pathname.startsWith("/api");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-coarray-pathname", pathname);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const hasTenantOverrideCookie = Boolean(request.cookies.get(TENANT_OVERRIDE_COOKIE)?.value?.trim());
  const canonicalLocalHost = isApiRoute
    ? null
    : getCanonicalLocalDevHost({
        hasTenantOverrideCookie,
        rawHost: forwardedHost ?? request.headers.get("host"),
        pathname,
        searchParams: request.nextUrl.searchParams,
      });

  if (canonicalLocalHost) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.host = canonicalLocalHost;
    return NextResponse.redirect(redirectUrl);
  }

  const edgeProtectionResponse = enforceEdgeProtection(request);
  if (edgeProtectionResponse) {
    return edgeProtectionResponse;
  }

  // Dev-only: ?tenant=<slug> pins the tenant to a cookie and drops the param
  // from the URL so subsequent requests keep the override. Useful when
  // running through a single-host local preview or tunnel.
  if (!isApiRoute && process.env.NODE_ENV !== "production") {
    const overrideSlug = request.nextUrl.searchParams.get(TENANT_OVERRIDE_PARAM);
    if (overrideSlug && overrideSlug.trim()) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.searchParams.delete(TENANT_OVERRIDE_PARAM);
      const redirect = NextResponse.redirect(redirectUrl);
      redirect.cookies.set({
        name: TENANT_OVERRIDE_COOKIE,
        value: overrideSlug.trim().toLowerCase(),
        path: "/",
        sameSite: "lax",
        httpOnly: false,
        maxAge: 60 * 60 * 24 * 7,
      });
      return redirect;
    }
  }

  if (!isApiRoute) {
    const authCode = request.nextUrl.searchParams.get("code");
    const hasAuthError = Boolean(
      request.nextUrl.searchParams.get("error")
      || request.nextUrl.searchParams.get("error_code")
      || request.nextUrl.searchParams.get("error_description")
      || request.nextUrl.searchParams.get("message"),
    );

    if (authCode && pathname !== "/auth/callback" && pathname !== "/auth/error" && !hasAuthError) {
      const callbackUrl = request.nextUrl.clone();
      callbackUrl.pathname = "/auth/callback";

      if (!callbackUrl.searchParams.get("next")) {
        callbackUrl.searchParams.set("next", pathname === "/" ? "/directory" : pathname);
      }

      return NextResponse.redirect(callbackUrl);
    }
  }

  if (isPublicRateLimitedPath(pathname)) {
    const rateLimitResponse = await maybeApplyPublicRateLimit(request);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }
  }

  if (isApiRoute) {
    return NextResponse.next();
  }

  // Skip middleware if Supabase is not configured
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.next();
  }

  // Update session and get user
  const { supabaseResponse, user } = await updateSession(request, requestHeaders);
  const tenant = await resolveTenantFromRequest(request);

  if (tenant) {
    const search = request.nextUrl.search || "";
    const loginTarget = pathname === "/" ? "/directory" : pathname;
    const hostStyleProductConfig = (!user && isTenantDashboardPath(pathname))
      ? await loadAcceleratorTenantProductConfigForTenant(tenant.id)
      : null;

    if (pathname === "/" && user) {
      return NextResponse.redirect(new URL(`/directory${search}`, request.url));
    }

    if (
      isTenantDashboardPath(pathname)
      && !user
      && !allowsUnauthenticatedHostStyleAcceleratorAccess(hostStyleProductConfig)
    ) {
      const loginUrl = new URL("/auth/login", request.url);
      loginUrl.searchParams.set("next", loginTarget);
      return NextResponse.redirect(loginUrl);
    }

    if (pathname === "/auth/login" && user) {
      return NextResponse.redirect(new URL("/directory", request.url));
    }

    const portalRuntimeDescriptor = shouldSkipTenantRuntimeLookup(pathname, tenant.slug)
      ? null
      : await loadTenantPortalRuntimeDescriptor(tenant.id);
    const internalPath = mapTenantExternalPathToInternal(pathname, {
      tenantSlug: tenant.slug,
      runtimeFamily: portalRuntimeDescriptor?.runtimeFamily ?? null,
    });
    if (internalPath) {
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = internalPath;
      const rewriteResponse = NextResponse.rewrite(rewriteUrl, {
        request: {
          headers: requestHeaders,
        },
      });
      supabaseResponse.cookies.getAll().forEach((cookie) => {
        rewriteResponse.cookies.set(cookie);
      });
      return rewriteResponse;
    }

    return supabaseResponse;
  }

  // Check if route requires auth
  const isProtectedRoute = AUTH_PROTECTED_ROUTES.some((route) =>
    pathname.startsWith(route)
  );

  // Redirect unauthenticated users from protected routes
  if (isProtectedRoute && !user) {
    if (pathname.startsWith("/admin") && canUseDevelopmentPlatformAdminBypassForHost(forwardedHost ?? request.headers.get("host"))) {
      return supabaseResponse;
    }

    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Redirect authenticated users away from login page
  if (pathname === "/auth/login" && user) {
    return NextResponse.redirect(new URL("/directory", request.url));
  }

  return supabaseResponse;
}

async function loadAcceleratorTenantProductConfigForTenant(tenantId: string) {
  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["proxy-tenant-product-config", tenantId]),
    PROXY_LOOKUP_TTL_MS,
    async () => {
      const db = getDemoAdminClient();
      if (!db) {
        return null;
      }

      try {
        return await readAcceleratorTenantProductConfig({
          db,
          tenantId,
        });
      } catch (error) {
        console.error("Tenant product config lookup error:", error);
        return null;
      }
    },
  );
}

async function loadTenantPortalRuntimeDescriptor(tenantId: string) {
  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["proxy-portal-runtime-descriptor", tenantId]),
    PROXY_LOOKUP_TTL_MS,
    async () => {
      const db = getDemoAdminClient();
      if (!db) {
        return null;
      }

      try {
        const { data, error } = await loadPortalRuntimeDescriptorForTenantId({
          db,
          tenantId,
        });
        if (error) {
          console.error("Tenant portal runtime descriptor lookup error:", error);
          return null;
        }
        return data;
      } catch (error) {
        console.error("Tenant portal runtime descriptor lookup error:", error);
        return null;
      }
    },
  );
}

function shouldSkipTenantRuntimeLookup(pathname: string, tenantSlug: string) {
  const segments = pathname.split("/").filter(Boolean);
  const topLevelSegment = segments[0]?.trim().toLowerCase() ?? null;
  const secondSegment = segments[1]?.trim().toLowerCase() ?? null;
  const normalizedTenantSlug = tenantSlug.trim().toLowerCase();

  if (!topLevelSegment) {
    return true;
  }

  if (NON_PORTAL_INTERNAL_SEGMENTS.has(topLevelSegment)) {
    return true;
  }

  return topLevelSegment === normalizedTenantSlug
    && secondSegment !== "portal"
    && Boolean(secondSegment && NON_PORTAL_INTERNAL_SEGMENTS.has(secondSegment));
}

function getCanonicalLocalDevHost(args: {
  hasTenantOverrideCookie: boolean;
  pathname: string;
  rawHost?: string | null;
  searchParams: URLSearchParams;
}) {
  if (process.env.NODE_ENV === "production") {
    return null;
  }

  const { hostname, port } = splitHostAndPort(args.rawHost);
  if (hostname !== "localhost" && hostname !== "127.0.0.1" && hostname !== "[::1]") {
    return null;
  }

  if (shouldKeepTenantScopedLocalhost(args)) {
    return null;
  }

  return `lvh.me${port ? `:${port}` : ""}`;
}

function shouldKeepTenantScopedLocalhost(args: {
  hasTenantOverrideCookie: boolean;
  pathname: string;
  searchParams: URLSearchParams;
}) {
  if (args.pathname === "/auth/login" || args.pathname === "/auth/callback") {
    const nextPath = args.searchParams.get("next");
    if (!nextPath) {
      return false;
    }

    const nextUrl = new URL(nextPath, "http://localhost");
    return shouldKeepTenantScopedLocalhost({
      hasTenantOverrideCookie: args.hasTenantOverrideCookie,
      pathname: nextUrl.pathname,
      searchParams: nextUrl.searchParams,
    });
  }

  if (
    args.pathname === "/directory"
    && (
      Boolean(args.searchParams.get(TENANT_OVERRIDE_PARAM))
      || args.hasTenantOverrideCookie
    )
  ) {
    return true;
  }

  const segments = args.pathname.split("/").filter(Boolean);
  const topLevelSegment = segments[0]?.trim().toLowerCase() ?? null;
  const secondSegment = segments[1]?.trim().toLowerCase() ?? null;

  if (!topLevelSegment || !secondSegment) {
    return false;
  }

  return !NON_PORTAL_INTERNAL_SEGMENTS.has(topLevelSegment)
    && NON_PORTAL_INTERNAL_SEGMENTS.has(secondSegment);
}

function enforceEdgeProtection(request: NextRequest) {
  if (!isEdgeProtectedPath(request.nextUrl.pathname)) {
    return null;
  }

  const matchedAttack = findBlockedEdgeAttack(request);
  if (matchedAttack) {
    return buildEdgeBlockResponse(403, "waf", matchedAttack);
  }

  if (!shouldEnforceEdgeTrust()) {
    return null;
  }

  const headerName = resolveEdgeTrustHeaderName();
  const headerValue = process.env.CF_EDGE_TRUST_HEADER_VALUE?.trim();
  if (!headerValue) {
    return buildEdgeBlockResponse(503, "misconfigured");
  }

  if (!isTrustedEdgeRequest(request, headerName, headerValue)) {
    return buildEdgeBlockResponse(403, "edge-trust");
  }

  return null;
}

export function isEdgeProtectedPath(pathname: string) {
  return EDGE_PROTECTED_PAGE_PATHS.some((prefix) => matchesPathPrefix(pathname, prefix))
    || EDGE_PROTECTED_API_PATHS.some((prefix) => matchesPathPrefix(pathname, prefix));
}

function matchesPathPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function shouldEnforceEdgeTrust() {
  if (process.env.CF_EDGE_TRUST_ENFORCED === "true") {
    return true;
  }

  return false;
}

function resolveEdgeTrustHeaderName() {
  return process.env.CF_EDGE_TRUST_HEADER_NAME?.trim().toLowerCase() || DEFAULT_EDGE_TRUST_HEADER_NAME;
}

function isTrustedEdgeRequest(request: NextRequest, headerName: string, headerValue: string) {
  const providedValue = request.headers.get(headerName);
  if (!providedValue || providedValue !== headerValue) {
    return false;
  }

  const cdnLoop = request.headers.get("cdn-loop")?.toLowerCase() ?? "";
  return Boolean(
    request.headers.get("cf-ray")
    || request.headers.get("cf-connecting-ip")
    || cdnLoop.includes("cloudflare"),
  );
}

function findBlockedEdgeAttack(request: NextRequest) {
  const rawTarget = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  const decodedTarget = safeDecode(rawTarget);
  for (const candidate of [rawTarget, decodedTarget]) {
    for (const attack of EDGE_ATTACK_PATTERNS) {
      if (attack.pattern.test(candidate)) {
        return attack.id;
      }
    }
  }
  return null;
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function buildEdgeBlockResponse(
  status: 403 | 503,
  block: "edge-trust" | "misconfigured" | "waf",
  rule?: string,
) {
  return NextResponse.json(
    {
      error: status === 503 ? "Edge trust is not configured for protected routes" : "Forbidden",
    },
    {
      status,
      headers: {
        "cache-control": "no-store",
        "x-coarray-edge-block": block,
        ...(rule ? { "x-coarray-edge-rule": rule } : {}),
      },
    },
  );
}

export const config = {
  matcher: [
    // Match application routes except static assets and Next.js internals.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
