import type { PublicPortalBoundaryResolution } from "@/lib/portal/public-boundary";
import {
  resolveAcceleratorPortalAccessBySlug,
  resolveAcceleratorPortalAccessFromBoundary,
} from "@/lib/portal/accelerator-access";

export function resolvePortalAccessBySlug(args: {
  slug: string;
  token?: string | null;
  inviteToken?: string | null;
  hostname?: string | null;
  expectedRuntimeFamily?: "accelerator" | "immigration" | null;
}) {
  return resolveAcceleratorPortalAccessBySlug(args);
}

export function resolvePortalAccessFromBoundary(args: {
  boundary: Extract<PublicPortalBoundaryResolution, { ok: true }>;
  token?: string | null;
  inviteToken?: string | null;
  pathname?: string | null;
  expectedRuntimeFamily?: "accelerator" | "immigration" | null;
}) {
  return resolveAcceleratorPortalAccessFromBoundary(args);
}
