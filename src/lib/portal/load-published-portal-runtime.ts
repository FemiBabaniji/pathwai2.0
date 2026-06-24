import type { SupabaseClient } from "@supabase/supabase-js";
import {
  loadPublishedAcceleratorPortalRuntimeByEngagementId,
  loadPublishedFounderPortalRuntimeByEngagementId,
} from "./load-published-founder-runtime";
import { loadPublishedImmigrationPortalRuntimeByEngagementId } from "@/lib/immigration/published-runtime";
import { resolveHybridPublishedPortalRooms } from "./published-room-snapshot";

type HospitalityPortalInstanceRow = {
  id: string;
  tenant_id: string;
  engagement_id: string;
  lifecycle_record_id?: string | null;
  portal_template_version_id?: string | null;
  status: string;
  current_version?: number | null;
  published_snapshot_json?: unknown;
  created_at?: string | null;
  updated_at?: string | null;
};

type HospitalityLifecycleRecordRow = Record<string, unknown> & {
  id: string;
};

type HospitalityPublishedPortalRuntime = {
  runtimeFamily: "hospitality";
  portalInstance: {
    id: string;
    tenantId: string;
    engagementId: string;
    lifecycleRecordId: string;
    portalTemplateVersionId: string;
    status: string;
    currentVersion: number;
    snapshot: Record<string, unknown>;
    lastProjectedAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
  };
  lifecycleRecord: HospitalityLifecycleRecordRow | null;
  rawSnapshot: Record<string, unknown>;
  publishedSnapshot: Record<string, unknown>;
  publishedRooms: Awaited<ReturnType<typeof resolveHybridPublishedPortalRooms>>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeHospitalityPublishedSnapshot(value: unknown) {
  if (!isRecord(value)) {
    return null;
  }

  const publishedRevenueRoom = isRecord(value.publishedRevenueRoom)
    ? value.publishedRevenueRoom
    : isRecord(value.revenueRoom)
      ? value.revenueRoom
      : null;
  const publishedRevenueRoomPresentation = isRecord(value.publishedRevenueRoomPresentation)
    ? value.publishedRevenueRoomPresentation
    : isRecord(value.revenueRoomPresentation)
      ? value.revenueRoomPresentation
      : null;

  return {
    ...value,
    runtimeFamily: "hospitality" as const,
    ...(publishedRevenueRoom ? { publishedRevenueRoom } : null),
    ...(publishedRevenueRoomPresentation ? { publishedRevenueRoomPresentation } : null),
  };
}

export async function listPublishedPortalEngagementIds(args: {
  db: SupabaseClient;
  engagementIds: readonly string[];
}): Promise<{ data: ReadonlySet<string>; error: { message: string } | null }> {
  if (args.engagementIds.length === 0) {
    return {
      data: new Set<string>(),
      error: null,
    };
  }

  const { data, error } = await args.db
    .from("portal_instances")
    .select("engagement_id")
    .eq("status", "published")
    .in("engagement_id", [...args.engagementIds]);

  if (error) {
    return {
      data: new Set<string>(),
      error: { message: error.message || "Failed to list published portal engagements" },
    };
  }

  return {
    data: new Set(
      (data ?? [])
        .map((row) => readString((row as { engagement_id?: unknown }).engagement_id))
        .filter((engagementId): engagementId is string => Boolean(engagementId)),
    ),
    error: null,
  };
}

export async function loadPublishedHospitalityPortalRuntimeByEngagementId(args: {
  db: SupabaseClient;
  engagementId: string;
  includeLifecycleRecord?: boolean;
  includeRooms?: boolean;
}): Promise<{ data: HospitalityPublishedPortalRuntime | null; error: { message: string } | null }> {
  const { data, error } = await args.db
    .from("portal_instances")
    .select("id, tenant_id, engagement_id, lifecycle_record_id, portal_template_version_id, status, current_version, published_snapshot_json, created_at, updated_at")
    .eq("engagement_id", args.engagementId)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    return {
      data: null,
      error: { message: error.message || "Failed to load published portal runtime" },
    };
  }

  const portalInstance = (data ?? null) as HospitalityPortalInstanceRow | null;
  if (!portalInstance) {
    return {
      data: null,
      error: null,
    };
  }

  const publishedSnapshot = normalizeHospitalityPublishedSnapshot(portalInstance.published_snapshot_json);
  if (!publishedSnapshot) {
    return {
      data: null,
      error: null,
    };
  }

  const lifecycleRecord = args.includeLifecycleRecord && readString(portalInstance.lifecycle_record_id)
    ? await args.db
        .from("lifecycle_records")
        .select("*")
        .eq("id", portalInstance.lifecycle_record_id)
        .maybeSingle()
    : { data: null, error: null };

  if (lifecycleRecord.error) {
    return {
      data: null,
      error: { message: lifecycleRecord.error.message || "Failed to load lifecycle record" },
    };
  }

  const publishedRooms = args.includeRooms
    ? await resolveHybridPublishedPortalRooms(args.db, publishedSnapshot)
    : null;
  const publishedAt = readString(publishedSnapshot.publishedAt)
    ?? readString(portalInstance.updated_at)
    ?? null;

  return {
    data: {
      runtimeFamily: "hospitality",
      portalInstance: {
        id: portalInstance.id,
        tenantId: portalInstance.tenant_id,
        engagementId: portalInstance.engagement_id,
        lifecycleRecordId: readString(portalInstance.lifecycle_record_id) ?? "",
        portalTemplateVersionId: readString(portalInstance.portal_template_version_id) ?? "",
        status: portalInstance.status,
        currentVersion: typeof portalInstance.current_version === "number" ? portalInstance.current_version : 1,
        snapshot: publishedSnapshot,
        lastProjectedAt: publishedAt,
        createdAt: readString(portalInstance.created_at) ?? publishedAt,
        updatedAt: readString(portalInstance.updated_at) ?? publishedAt,
      },
      lifecycleRecord: (lifecycleRecord.data ?? null) as HospitalityLifecycleRecordRow | null,
      rawSnapshot: publishedSnapshot,
      publishedSnapshot,
      publishedRooms,
    },
    error: null,
  };
}

export async function loadPublishedPortalRuntimeByEngagementId(args: {
  db: SupabaseClient;
  engagementId: string;
  includeLifecycleRecord?: boolean;
  includeRooms?: boolean;
}) {
  const hospitalityRuntime = await loadPublishedHospitalityPortalRuntimeByEngagementId(args);
  if (hospitalityRuntime.error || hospitalityRuntime.data) {
    return hospitalityRuntime;
  }

  const founderRuntime = await loadPublishedFounderPortalRuntimeByEngagementId(args);
  if (founderRuntime.error || founderRuntime.data) {
    return founderRuntime;
  }

  return loadPublishedImmigrationPortalRuntimeByEngagementId(args);
}

export {
  loadPublishedAcceleratorPortalRuntimeByEngagementId,
  loadPublishedFounderPortalRuntimeByEngagementId,
  loadPublishedImmigrationPortalRuntimeByEngagementId,
};
