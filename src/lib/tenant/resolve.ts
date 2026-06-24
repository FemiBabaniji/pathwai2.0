import type { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveCanonicalPageBase } from "@/lib/portal/runtime-family";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import { getDemoAdminClient } from "@/lib/supabase/admin";

export const TENANT_OVERRIDE_COOKIE = "coarray-tenant-slug";
export const TENANT_OVERRIDE_PARAM = "tenant";

export type TenantHostContext = {
  id: string;
  slug: string;
  name: string;
  ownerUserId: string | null;
  status: string | null;
  hostname: string;
  domainKind: string | null;
  isPrimary: boolean;
  metadata?: Record<string, unknown> | null;
};

type HeaderReader = {
  get(name: string): string | null;
};

type TenantDomainRow = {
  tenant_id?: string | null;
  hostname?: string | null;
  kind?: string | null;
  is_primary?: boolean | null;
  ssl_status?: string | null;
  verified_at?: string | null;
};

type TenantRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  owner_user_id?: string | null;
  created_by?: string | null;
  metadata?: Record<string, unknown> | null;
  status?: string | null;
};

type TenantMemberRow = {
  user_id?: string | null;
  role?: string | null;
  joined_at?: string | null;
  created_at?: string | null;
};

type PlatformAdminRow = {
  user_id?: string | null;
  created_at?: string | null;
};

const TENANT_RESOLUTION_TTL_MS = 5 * 60 * 1000;

export function normalizeHostname(value?: string | null) {
  if (!value) return null;

  const normalized = value.trim().toLowerCase().replace(/^https?:\/\//, "");
  const withoutPath = normalized.split("/")[0] ?? normalized;
  const host = withoutPath.split(":")[0]?.trim();

  return host && host.length > 0 ? host : null;
}

export function getHostnameFromHeaders(headers: HeaderReader) {
  return normalizeHostname(
    headers.get("x-forwarded-host") || headers.get("host"),
  );
}

export function getHostnameFromRequest(request: NextRequest) {
  return getHostnameFromHeaders(request.headers);
}

function getTenantLookupHostnames(hostname: string) {
  const candidates = [hostname];

  if (hostname.endsWith(".localhost")) {
    candidates.push(`${hostname.slice(0, -".localhost".length)}.coarray.com`);
  }

  if (hostname.endsWith(".lvh.me")) {
    candidates.push(`${hostname.slice(0, -".lvh.me".length)}.coarray.com`);
  }

  return Array.from(new Set(candidates));
}

export async function resolveTenantByHostname(
  rawHostname?: string | null,
): Promise<TenantHostContext | null> {
  const hostname = normalizeHostname(rawHostname);
  if (!hostname) return null;

  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["tenant-by-hostname", hostname]),
    TENANT_RESOLUTION_TTL_MS,
    async () => {
      const db = getDemoAdminClient();
      if (!db) return null;

      const lookupHostnames = getTenantLookupHostnames(hostname);
      const { data: domainData, error: domainError } = await db
        .from("tenant_domains")
        .select("tenant_id, hostname, kind, is_primary, ssl_status, verified_at")
        .in("hostname", lookupHostnames);

      if (domainError || !domainData || domainData.length === 0) {
        if (domainError) {
          console.error("Tenant domain lookup error:", domainError);
        }
        return null;
      }

      const routableDomains = (domainData as TenantDomainRow[]).filter(isTenantDomainRoutable);
      if (routableDomains.length === 0) return null;

      const domain = (routableDomains.find((entry) => entry.hostname === hostname)
        ?? routableDomains[0]) as TenantDomainRow;
      if (!domain.tenant_id) return null;

      const { data: tenantData, error: tenantError } = await db
        .from("tenants")
        .select("id, slug, name, owner_user_id, status, metadata")
        .eq("id", domain.tenant_id)
        .maybeSingle();

      if (tenantError || !tenantData) {
        if (tenantError) {
          console.error("Tenant lookup error:", tenantError);
        }
        return null;
      }

      const tenant = tenantData as TenantRow;
      if (tenant.status === "suspended" || tenant.status === "archived") {
        return null;
      }

      return {
        id: tenant.id,
        slug: tenant.slug ?? hostname,
        name: tenant.name ?? tenant.slug ?? hostname,
        ownerUserId: tenant.owner_user_id ?? null,
        status: tenant.status ?? null,
        hostname: domain.hostname ?? hostname,
        domainKind: domain.kind ?? null,
        isPrimary: Boolean(domain.is_primary),
        metadata: asRecord(tenant.metadata),
      };
    },
  );
}

export async function resolveTenantBySlug(
  slug?: string | null,
): Promise<TenantHostContext | null> {
  if (!slug) return null;
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["tenant-by-slug", normalized]),
    TENANT_RESOLUTION_TTL_MS,
    async () => {
      const db = getDemoAdminClient();
      if (!db) return null;

      const { data: tenantData, error: tenantError } = await db
        .from("tenants")
        .select("id, slug, name, owner_user_id, status, metadata")
        .eq("slug", normalized)
        .maybeSingle();

      if (tenantError || !tenantData) {
        if (tenantError) console.error("Tenant slug lookup error:", tenantError);
        return null;
      }

      const tenant = tenantData as TenantRow;
      if (tenant.status === "suspended" || tenant.status === "archived") return null;

      const { data: domainData } = await db
        .from("tenant_domains")
        .select("hostname, kind, is_primary, ssl_status, verified_at")
        .eq("tenant_id", tenant.id)
        .order("is_primary", { ascending: false });

      const domains = ((domainData ?? []) as TenantDomainRow[]).filter(isTenantDomainRoutable);
      const domain = domains.find((entry) => entry.is_primary) ?? domains[0] ?? null;

      return {
        id: tenant.id,
        slug: tenant.slug ?? normalized,
        name: tenant.name ?? tenant.slug ?? normalized,
        ownerUserId: tenant.owner_user_id ?? null,
        status: tenant.status ?? null,
        hostname: domain?.hostname ?? `${normalized}.coarray.com`,
        domainKind: domain?.kind ?? null,
        isPrimary: Boolean(domain?.is_primary),
        metadata: asRecord(tenant.metadata),
      };
    },
  );
}

function isTenantDomainRoutable(domain: TenantDomainRow) {
  if (domain.kind !== "custom") return true;
  return domain.ssl_status === "active" && typeof domain.verified_at === "string" && domain.verified_at.length > 0;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function rankTenantMemberRole(role: unknown) {
  switch (role) {
    case "owner":
      return 0;
    case "admin":
      return 1;
    case "editor":
      return 2;
    default:
      return 3;
  }
}

function sortableTimestamp(value: unknown) {
  if (typeof value !== "string" || !value) return Number.POSITIVE_INFINITY;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : Number.POSITIVE_INFINITY;
}

function compareTimestamps(left: unknown, right: unknown) {
  const leftValue = sortableTimestamp(left);
  const rightValue = sortableTimestamp(right);
  if (leftValue === rightValue) return 0;
  return leftValue < rightValue ? -1 : 1;
}

// Public intake and tenant-scoped automation sometimes need a concrete internal
// user even when a platform-managed tenant intentionally has no owner_user_id.
// In that case, prefer a tenant member with the strongest role; fall back to
// the tenant creator or the earliest platform admin so the tenant still has a
// deterministic review owner.
export async function resolveTenantPrimaryUserId(
  db: SupabaseClient,
  tenantId: string,
): Promise<string | null> {
  const { data: tenantData, error: tenantError } = await db
    .from("tenants")
    .select("owner_user_id, created_by")
    .eq("id", tenantId)
    .maybeSingle();

  if (tenantError) {
    console.error("Tenant primary user lookup error:", tenantError);
  }

  const tenant = (tenantData ?? null) as TenantRow | null;
  if (tenant?.owner_user_id) {
    return tenant.owner_user_id;
  }
  if (tenant?.created_by) {
    return tenant.created_by;
  }

  const { data: memberData, error: memberError } = await db
    .from("tenant_members")
    .select("user_id, role, joined_at, created_at")
    .eq("tenant_id", tenantId);

  if (memberError) {
    console.error("Tenant member lookup error:", memberError);
  }

  const members = ((memberData ?? []) as TenantMemberRow[])
    .filter((row): row is TenantMemberRow & { user_id: string } => typeof row.user_id === "string" && row.user_id.length > 0)
    .sort((left, right) => {
      const roleDelta = rankTenantMemberRole(left.role) - rankTenantMemberRole(right.role);
      if (roleDelta !== 0) return roleDelta;
      const joinedDelta = compareTimestamps(left.joined_at, right.joined_at);
      if (joinedDelta !== 0) return joinedDelta;
      return compareTimestamps(left.created_at, right.created_at);
    });
  if (members[0]?.user_id) {
    return members[0].user_id;
  }

  const { data: platformAdminData, error: platformAdminError } = await db
    .from("platform_admins")
    .select("user_id, created_at")
    .order("created_at", { ascending: true })
    .limit(1);

  if (platformAdminError) {
    console.error("Platform admin lookup error:", platformAdminError);
    return null;
  }

  const platformAdmin = ((platformAdminData ?? []) as PlatformAdminRow[])
    .find((row): row is PlatformAdminRow & { user_id: string } => typeof row.user_id === "string" && row.user_id.length > 0);

  return platformAdmin?.user_id ?? null;
}

function isOverrideEnabled() {
  // Dev-only escape hatch so a platform admin can browse any tenant through
  // a host that doesn't have a tenant_domains row (e.g. a single-host tunnel
  // or a bare localhost preview). Disabled in production.
  return process.env.NODE_ENV !== "production";
}

function readOverrideSlug(request: NextRequest): string | null {
  if (!isOverrideEnabled()) return null;
  const param = request.nextUrl.searchParams.get(TENANT_OVERRIDE_PARAM);
  if (param && param.trim()) return param.trim().toLowerCase();
  const cookie = request.cookies.get(TENANT_OVERRIDE_COOKIE)?.value;
  if (cookie && cookie.trim()) return cookie.trim().toLowerCase();
  return null;
}

export async function resolveTenantFromRequest(request: NextRequest) {
  const overrideSlug = readOverrideSlug(request);
  if (overrideSlug) {
    const viaOverride = await resolveTenantBySlug(overrideSlug);
    if (viaOverride) return viaOverride;
  }
  return resolveTenantByHostname(getHostnameFromRequest(request));
}

// Server-component / server-action variant: pulls the override from the
// next/headers cookie store since page guards don't have a NextRequest.
type CookieStoreLike = {
  get(name: string): { value?: string } | { value?: string } | undefined;
};

export async function resolveTenantFromHeaderStores(
  headers: HeaderReader,
  cookies?: CookieStoreLike,
) {
  if (isOverrideEnabled() && cookies) {
    const raw = cookies.get(TENANT_OVERRIDE_COOKIE);
    const slug = raw && typeof raw === "object" && "value" in raw ? raw.value : null;
    const normalized = slug && typeof slug === "string" ? slug.trim().toLowerCase() : null;
    if (normalized) {
      const viaOverride = await resolveTenantBySlug(normalized);
      if (viaOverride) return viaOverride;
    }
  }
  return resolveTenantByHostname(getHostnameFromHeaders(headers));
}

// Resolve the tenant a request targets, preferring hostname (authoritative
// when the user is on a tenant subdomain) and falling back to the workspace
// owner (for local dev where a tenant domain may not be configured). Returns
// null when neither strategy yields a tenant.
export async function resolveRequestTenantId(
  request: NextRequest,
  db: SupabaseClient,
  workspaceOwnerId: string | null,
): Promise<string | null> {
  const hostTenant = await resolveTenantFromRequest(request);
  if (hostTenant?.id) return hostTenant.id;

  if (!workspaceOwnerId) return null;

  const { data, error } = await db
    .from("tenants")
    .select("id")
    .eq("owner_user_id", workspaceOwnerId)
    .maybeSingle();

  if (error || !data?.id) return null;
  return data.id as string;
}

type TenantExternalPathMappingOptions = {
  tenantSlug?: string | null;
  runtimeFamily?: "hospitality" | "accelerator" | "immigration" | null;
};

export function mapTenantExternalPathToInternal(
  pathname: string,
  options?: TenantExternalPathMappingOptions,
) {
  const portalBasePath = resolveCanonicalPageBase(options?.runtimeFamily ?? "accelerator");

  if (pathname === "/dashboard/fleets" || pathname === "/fleets") return "/t/fleets";
  if (pathname === "/portal" || pathname.startsWith("/portal/")) {
    if (portalBasePath === "/portal") {
      return null;
    }
    return `${portalBasePath}${pathname.slice("/portal".length)}`;
  }

  const segments = pathname.split("/").filter(Boolean);
  const topLevelSegment = segments[0] ?? null;
  const secondSegment = segments[1] ?? null;
  const reservedSegments = new Set([
    "dashboard",
    "fleets",
    "portal",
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
  const reservedTenantChildSegments = new Set([
    "sample-portal",
    "widget-library",
  ]);

  if (topLevelSegment && reservedSegments.has(topLevelSegment)) {
    return null;
  }

  if (secondSegment && reservedTenantChildSegments.has(secondSegment)) {
    return null;
  }

  const normalizedTenantSlug = options?.tenantSlug?.trim().toLowerCase() ?? null;
  if (
    normalizedTenantSlug
    && topLevelSegment === normalizedTenantSlug
    && secondSegment
    && reservedSegments.has(secondSegment)
  ) {
    return null;
  }

  if (
    topLevelSegment
    && segments.length <= 2
  ) {
    return `${portalBasePath}${pathname}`;
  }

  return null;
}

export function isTenantDashboardPath(pathname: string) {
  return (
    pathname === "/"
    || pathname === "/dashboard"
    || pathname === "/dashboard/fleets"
    || pathname === "/fleets"
  );
}
