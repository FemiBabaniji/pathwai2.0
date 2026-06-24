import type { SupabaseClient } from "@supabase/supabase-js";
import {
  readFounderPublishedRuntimeRecord,
  loadFounderPublishedRuntimeRowByEngagementId,
} from "@/lib/founder/published-runtime-repository";
import type {
  PublishedImmigrationWorkspaceRuntime,
} from "@/lib/public-runtime/contracts/published-runtime";
import {
  parseImmigrationWorkspacePublishedDescriptor,
} from "@/lib/immigration/workspace/published-snapshot";

export async function loadPublishedImmigrationPortalRuntimeByEngagementId(args: {
  db: SupabaseClient;
  engagementId: string;
}): Promise<{ data: PublishedImmigrationWorkspaceRuntime | null; error: { message: string } | null }> {
  const founderRowResult = await loadFounderPublishedRuntimeRowByEngagementId(args);
  if (founderRowResult.error) {
    return {
      data: null,
      error: { message: founderRowResult.error.message || "Failed to load immigration published runtime" },
    };
  }

  const founderRuntimeRecord = readFounderPublishedRuntimeRecord(founderRowResult.data);
  const immigrationDescriptor = founderRuntimeRecord
    ? parseImmigrationWorkspacePublishedDescriptor(founderRuntimeRecord.snapshot)
    : null;

  if (immigrationDescriptor && founderRowResult.data) {
    const portalTemplateVersionId = typeof founderRowResult.data.portal_template_version_id === "string"
      ? founderRowResult.data.portal_template_version_id
      : null;
    const tenantId = typeof founderRowResult.data.tenant_id === "string"
      ? founderRowResult.data.tenant_id
      : null;
    const publishedAt = immigrationDescriptor.publishedAt ?? founderRuntimeRecord?.publishedRuntimeUpdatedAt ?? null;

    return {
      data: {
        runtimeFamily: "immigration",
        portalInstance: {
          id: `founder:${args.engagementId}`,
          tenantId: tenantId ?? "",
          engagementId: args.engagementId,
          lifecycleRecordId: "",
          portalTemplateVersionId: portalTemplateVersionId ?? immigrationDescriptor.template.versionId ?? "",
          status: "published",
          currentVersion: typeof immigrationDescriptor.template.version === "number" ? immigrationDescriptor.template.version : 1,
          snapshot: immigrationDescriptor,
          lastProjectedAt: publishedAt,
          createdAt: publishedAt,
          updatedAt: publishedAt,
        },
        lifecycleRecord: null,
        rawSnapshot: immigrationDescriptor,
        publishedSnapshot: immigrationDescriptor,
        publishedRooms: null,
      },
      error: null,
    };
  }

  return {
    data: null,
    error: null,
  };
}
