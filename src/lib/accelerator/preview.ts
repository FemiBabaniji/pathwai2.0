import { buildTenantPortalPath } from "@/lib/accelerator/portal-routes";

function isExpired(value?: string | null) {
  if (!value) return false;
  const expiresAt = new Date(value).getTime();
  if (Number.isNaN(expiresAt)) return false;
  return expiresAt < Date.now();
}

export function resolveAcceleratorPortalShareToken(args: {
  shareToken?: string | null;
  shareTokenExpiresAt?: string | null;
  shareTokenRevokedAt?: string | null;
}) {
  if (!args.shareToken) return null;
  if (args.shareTokenRevokedAt) return null;
  if (isExpired(args.shareTokenExpiresAt)) return null;
  return args.shareToken;
}

export function buildAcceleratorPortalHref(args: {
  portalSlug: string;
  shareToken?: string | null;
  shareTokenExpiresAt?: string | null;
  shareTokenRevokedAt?: string | null;
}) {
  const activeShareToken = resolveAcceleratorPortalShareToken(args);
  return buildTenantPortalPath({
    slug: args.portalSlug,
    token: activeShareToken,
  });
}
