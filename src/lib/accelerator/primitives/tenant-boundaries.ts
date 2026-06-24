import { hashAcceleratorPrimitiveValue } from "./stable-hash";

export type AcceleratorPrimitiveRouteFamily = "portal" | "operator" | "worker" | "mcp" | "api" | "cron";

export type AcceleratorPrimitiveTenantHostScope = {
  tenantId: string;
  host: string | null;
  routeFamily: AcceleratorPrimitiveRouteFamily;
  portalSlug: string | null;
  inviteTokenHash: string | null;
  cookiePartitionKey: string;
};

export function normalizePrimitiveTenantHost(value: string | null | undefined) {
  if (!value) return null;
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "")
    || null;
}

export function hashPrimitiveInviteToken(value: string | null | undefined) {
  const normalized = value?.trim();
  return normalized ? `invite:${hashAcceleratorPrimitiveValue(normalized).slice(0, 24)}` : null;
}

export function buildPrimitiveTenantHostScope(args: {
  tenantId: string;
  host?: string | null;
  routeFamily: AcceleratorPrimitiveRouteFamily;
  portalSlug?: string | null;
  inviteToken?: string | null;
  inviteTokenHash?: string | null;
}): AcceleratorPrimitiveTenantHostScope {
  const host = normalizePrimitiveTenantHost(args.host ?? null);
  return {
    tenantId: args.tenantId,
    host,
    routeFamily: args.routeFamily,
    portalSlug: args.portalSlug?.trim().toLowerCase() || null,
    inviteTokenHash: args.inviteTokenHash ?? hashPrimitiveInviteToken(args.inviteToken ?? null),
    cookiePartitionKey: [
      "primitive-cookie",
      host ?? "hostless",
      args.tenantId,
      args.portalSlug?.trim().toLowerCase() || "global",
    ].join(":"),
  };
}

export function assertPrimitiveTenantHostCookieBoundary(args: {
  expected: AcceleratorPrimitiveTenantHostScope;
  actual: AcceleratorPrimitiveTenantHostScope;
}) {
  if (args.expected.tenantId !== args.actual.tenantId) {
    return { allowed: false as const, reason: "tenant_mismatch" };
  }

  if (args.expected.host && args.actual.host && args.expected.host !== args.actual.host) {
    return { allowed: false as const, reason: "host_mismatch" };
  }

  if (args.expected.portalSlug && args.actual.portalSlug && args.expected.portalSlug !== args.actual.portalSlug) {
    return { allowed: false as const, reason: "portal_slug_mismatch" };
  }

  if (args.expected.inviteTokenHash && args.actual.inviteTokenHash
    && args.expected.inviteTokenHash !== args.actual.inviteTokenHash) {
    return { allowed: false as const, reason: "invite_token_mismatch" };
  }

  if (args.expected.cookiePartitionKey !== args.actual.cookiePartitionKey) {
    return { allowed: false as const, reason: "cookie_partition_mismatch" };
  }

  return { allowed: true as const, reason: null };
}
