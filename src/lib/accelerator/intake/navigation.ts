import type { AcceleratorPublicRouteStyle } from "@/lib/accelerator/productization";
import { buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import {
  buildTenantHostUrl,
  resolveRuntimeTenantHost,
  splitHostAndPort,
} from "@/lib/tenant/url";

function normalizeOrigin(value?: string | null) {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function buildFounderIntakePortalPath(args: {
  portalSlug?: string | null;
  portalToken?: string | null;
}) {
  if (!args.portalSlug) return null;
  return buildTenantPortalPath({
    slug: args.portalSlug,
    token: args.portalToken,
  });
}

export function resolveFounderIntakeSuccessHref(args: {
  portalUrl?: string | null;
  portalSlug?: string | null;
  portalToken?: string | null;
  currentOrigin?: string | null;
}) {
  const fallbackPath = buildFounderIntakePortalPath(args);
  if (!args.portalUrl) {
    return fallbackPath;
  }

  try {
    const resolved = new URL(args.portalUrl, args.currentOrigin ?? "http://localhost");
    const currentOrigin = normalizeOrigin(args.currentOrigin);
    if (currentOrigin && resolved.origin !== currentOrigin && fallbackPath) {
      return fallbackPath;
    }
    return currentOrigin && resolved.origin === currentOrigin
      ? `${resolved.pathname}${resolved.search}${resolved.hash}`
      : resolved.toString();
  } catch {
    return fallbackPath ?? args.portalUrl;
  }
}

export function resolveFounderIntakeCanonicalUrl(args: {
  publicRouteStyle?: AcceleratorPublicRouteStyle | null;
  tenantHostname?: string | null;
  currentHost?: string | null;
  pathname: string;
}) {
  if (args.publicRouteStyle !== "default_host" || !args.tenantHostname) {
    return null;
  }

  const targetHost = resolveRuntimeTenantHost(args.tenantHostname, args.currentHost);
  const currentHost = splitHostAndPort(args.currentHost).hostname.toLowerCase();
  const normalizedTarget = splitHostAndPort(targetHost).hostname.toLowerCase();

  if (currentHost === normalizedTarget) {
    return null;
  }

  return buildTenantHostUrl(args.tenantHostname, args.pathname, args.currentHost);
}
