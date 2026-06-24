import { performance } from "node:perf_hooks";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildPublicPortalApiPath,
  buildPublicPortalPagePath,
} from "@/lib/public-runtime/shared/routes";
import { resolvePublicPortalEngagementBySlug } from "./public-lookup";
import { loadPortalRuntimeDescriptorForTenantId, type PortalRuntimeDescriptor } from "./runtime-family";

export type PublicPortalBoundaryResolution =
  | {
      ok: true;
      descriptor: PortalRuntimeDescriptor;
      engagementId: string;
      tenantId: string | null;
      canonicalPagePath: string;
      canonicalApiPath: string;
      metrics: {
        engagementLookupMs: number;
        descriptorResolutionMs: number;
        totalMs: number;
        descriptorResolutionCount: 1;
      };
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

export async function resolvePublicPortalBoundaryBySlug(args: {
  db: SupabaseClient;
  slug: string;
  token?: string | null;
  inviteToken?: string | null;
  hostname?: string | null;
}): Promise<PublicPortalBoundaryResolution> {
  const startedAt = performance.now();
  const engagementLookup = await resolvePublicPortalEngagementBySlug({
    db: args.db,
    slug: args.slug,
    token: args.token,
    inviteToken: args.inviteToken,
    hostname: args.hostname,
  });
  const engagementLookupCompletedAt = performance.now();

  if (!engagementLookup.ok) {
    return engagementLookup;
  }

  const descriptorStartedAt = performance.now();
  const { data: descriptor, error } = await loadPortalRuntimeDescriptorForTenantId({
    db: args.db,
    tenantId: engagementLookup.engagement.tenantId,
  });
  const descriptorCompletedAt = performance.now();

  if (error || !descriptor) {
    return {
      ok: false,
      status: 500,
      error: error?.message || "Failed to resolve portal runtime family",
    };
  }

  return {
    ok: true,
    descriptor,
    engagementId: engagementLookup.engagement.id,
    tenantId: engagementLookup.engagement.tenantId,
    canonicalPagePath: buildPublicPortalPagePath({
      runtimeFamily: descriptor.runtimeFamily,
      slug: args.slug,
      token: args.token,
      invite: args.inviteToken,
    }),
    canonicalApiPath: buildPublicPortalApiPath({
      runtimeFamily: descriptor.runtimeFamily,
      slug: args.slug,
      token: args.token,
      invite: args.inviteToken,
    }),
    metrics: {
      engagementLookupMs: engagementLookupCompletedAt - startedAt,
      descriptorResolutionMs: descriptorCompletedAt - descriptorStartedAt,
      totalMs: descriptorCompletedAt - startedAt,
      descriptorResolutionCount: 1,
    },
  };
}
