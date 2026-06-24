import type { PublicPortalBoundaryResolution } from "@/lib/portal/public-boundary";
import {
  resolvePortalAccessBySlug,
  resolvePortalAccessFromBoundary,
} from "@/lib/portal-system/access";

export function resolveImmigrationPublicAccessBySlug(args: {
  slug: string;
  token?: string | null;
  inviteToken?: string | null;
  hostname?: string | null;
}) {
  return resolvePortalAccessBySlug({
    ...args,
    expectedRuntimeFamily: "immigration",
  });
}

export function resolveImmigrationPublicAccessFromBoundary(args: {
  boundary: Extract<PublicPortalBoundaryResolution, { ok: true }>;
  token?: string | null;
  inviteToken?: string | null;
  pathname?: string | null;
  expectedRuntimeFamily?: "immigration" | null;
}) {
  return resolvePortalAccessFromBoundary({
    ...args,
    expectedRuntimeFamily: "immigration",
  });
}
