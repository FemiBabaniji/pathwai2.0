import type { SupabaseClient } from "@supabase/supabase-js";
import {
  loadFounderPublishedRuntimeRowByEngagementId,
  readFounderPublishedRuntimeRecord,
} from "@/lib/founder/published-runtime-repository";
import type { PublishedFounderPortalRuntime } from "@/lib/public-runtime/contracts/published-runtime";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { recordPublicPortalObservabilityEvent } from "@/lib/public-runtime/shared/observability";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";

const FOUNDER_PUBLISHED_RUNTIME_TTL_MS = 15 * 1000;

function buildFounderPortalRuntimeFromSnapshot(args: {
  engagementId: string;
  tenantId?: string | null;
  portalTemplateVersionId?: string | null;
  publishedRuntimeUpdatedAt?: string | null;
  snapshot: PublishedFounderPortalRuntime["publishedSnapshot"];
}): PublishedFounderPortalRuntime {
  const portalTemplateVersionId =
    (typeof args.portalTemplateVersionId === "string" ? args.portalTemplateVersionId : null)
    ?? (typeof args.snapshot.template?.versionId === "string" ? args.snapshot.template.versionId : "");
  const publishedRuntimeUpdatedAt =
    (typeof args.snapshot.publishedAt === "string" ? args.snapshot.publishedAt : null)
    ?? (typeof args.publishedRuntimeUpdatedAt === "string" ? args.publishedRuntimeUpdatedAt : null);

  return {
    runtimeFamily: args.snapshot.runtimeFamily,
    portalInstance: {
      id: `founder:${args.engagementId}`,
      tenantId: args.tenantId ?? "",
      engagementId: args.engagementId,
      lifecycleRecordId: "",
      portalTemplateVersionId,
      status: "published",
      currentVersion: typeof args.snapshot.template?.version === "number" ? args.snapshot.template.version : 1,
      snapshot: args.snapshot,
      lastProjectedAt: publishedRuntimeUpdatedAt,
      createdAt: publishedRuntimeUpdatedAt,
      updatedAt: publishedRuntimeUpdatedAt,
    },
    lifecycleRecord: null,
    rawSnapshot: args.snapshot,
    publishedSnapshot: args.snapshot,
    publishedRooms: null,
  };
}

export async function loadPublishedFounderPortalRuntimeByEngagementId(args: {
  db: SupabaseClient;
  engagementId: string;
  includeLifecycleRecord?: boolean;
  includeRooms?: boolean;
}): Promise<{ data: PublishedFounderPortalRuntime | null; error: { message: string } | null }> {
  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["founder-published-runtime", args.engagementId]),
    FOUNDER_PUBLISHED_RUNTIME_TTL_MS,
    async () => {
      const founderRowResult = await loadFounderPublishedRuntimeRowByEngagementId(args);
      if (founderRowResult.error) {
        return {
          data: null,
          error: { message: founderRowResult.error.message || "Failed to load founder published runtime" },
        };
      }

      const founderRuntimeRecord = readFounderPublishedRuntimeRecord(founderRowResult.data);
      if (!founderRuntimeRecord) {
        return { data: null, error: null };
      }

      const acceleratorSnapshot = parseAcceleratorPublishedSnapshot(founderRuntimeRecord.snapshot);
      if (!acceleratorSnapshot) {
        return { data: null, error: null };
      }

      if (acceleratorSnapshot.runtimeFamily !== founderRuntimeRecord.runtimeFamily) {
        recordPublicPortalObservabilityEvent({
          component: "public-runtime.loader",
          event: "public_portal_descriptor_mismatch",
          message: "Founder published runtime metadata did not match the parsed founder snapshot family",
          routeFamily: founderRuntimeRecord.runtimeFamily,
          runtimeFamily: founderRuntimeRecord.runtimeFamily,
          tenantId: founderRuntimeRecord.tenantId,
          portalId: args.engagementId,
          portalSlug: args.engagementId,
          statusCode: 500,
          reason: "founder_published_runtime_family_mismatch",
          detail: `Persisted runtime family ${founderRuntimeRecord.runtimeFamily} did not match parsed snapshot family ${acceleratorSnapshot.runtimeFamily}.`,
        });
        return {
          data: null,
          error: {
            message: "Founder published runtime metadata did not match the persisted founder snapshot family",
          },
        };
      }

      return {
        data: buildFounderPortalRuntimeFromSnapshot({
          engagementId: args.engagementId,
          tenantId: founderRuntimeRecord.tenantId,
          portalTemplateVersionId: founderRuntimeRecord.portalTemplateVersionId,
          publishedRuntimeUpdatedAt: founderRuntimeRecord.publishedRuntimeUpdatedAt,
          snapshot: acceleratorSnapshot,
        }),
        error: null,
      };
    },
  );
}

export async function loadPublishedAcceleratorPortalRuntimeByEngagementId(args: {
  db: SupabaseClient;
  engagementId: string;
}): Promise<{ data: PublishedFounderPortalRuntime<"accelerator"> | null; error: { message: string } | null }> {
  const founderRuntime = await loadPublishedFounderPortalRuntimeByEngagementId(args);
  if (founderRuntime.error || !founderRuntime.data) {
    return founderRuntime as {
      data: PublishedFounderPortalRuntime<"accelerator"> | null;
      error: { message: string } | null;
    };
  }

  return founderRuntime.data.runtimeFamily === "accelerator"
    ? {
        data: founderRuntime.data as PublishedFounderPortalRuntime<"accelerator">,
        error: null,
      }
    : {
        data: null,
        error: null,
      };
}
