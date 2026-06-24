import {
  ACCELERATOR_OBJECT_PROJECTION_SCHEMA,
  ACCELERATOR_OBJECT_PROJECTION_VERSION,
  ACCELERATOR_PORTAL_OBJECT_SCHEMA,
  ACCELERATOR_PORTAL_OBJECT_VERSION,
  ACCELERATOR_SOURCE_EVENT_SCHEMA,
  ACCELERATOR_SOURCE_EVENT_VERSION,
  type AcceleratorObjectProjectionRecord,
  type AcceleratorPortalObject,
  type AcceleratorPortalObjectEvent,
  type AcceleratorSourceEvent,
} from "@/lib/accelerator/object-system";
import type {
  AcceleratorPortalAppArtifactRecord,
  AcceleratorPortalInstance,
  AcceleratorPortalMemberAccessJobRecord,
  AcceleratorProjectionOutboxItem,
  AcceleratorReleaseGraph,
  AcceleratorRuntimeStateTransition,
  AcceleratorSharedWidgetSyncJobRecord,
  PortalInstanceAccessPolicy,
} from "./contracts";

export type JsonRecord = Record<string, unknown>;

export function toPortalInstance(row: JsonRecord): AcceleratorPortalInstance {
  const accessPolicy = readPortalInstanceAccessPolicy(row);
  const appRuntime = readNullableRecord(row, "app_runtime_json") as AcceleratorPortalInstance["appRuntime"];
  return {
    schema: "accelerator.portal_instance",
    version: 1,
    portalInstanceId: readString(row, "portal_instance_id"),
    tenantId: readString(row, "tenant_id"),
    portalId: readString(row, "portal_id"),
    solutionId: readString(row, "solution_id"),
    solutionSlug: readString(row, "solution_slug"),
    blueprintId: readString(row, "blueprint_id"),
    blueprintReleaseId: readString(row, "blueprint_release_id"),
    runtimeState: readString(row, "runtime_state") as AcceleratorPortalInstance["runtimeState"],
    accessPolicy,
    selectedUserCount: readOptionalNumber(row, "selected_user_count") ?? accessPolicy.selectedUserIds.length,
    appRuntime: appRuntime ?? null,
    instantiatedBy: readNullableString(row, "instantiated_by"),
    instantiatedAt: readString(row, "instantiated_at"),
  };
}

export function toReleaseGraph(row: JsonRecord): AcceleratorReleaseGraph {
  return {
    schema: "accelerator.release_graph",
    version: 1,
    releaseGraphId: readString(row, "release_graph_id"),
    tenantId: readString(row, "tenant_id"),
    portalId: readNullableString(row, "portal_id"),
    dataPlaneId: readNullableString(row, "data_plane_id"),
    runtimeScopeId: readNullableString(row, "runtime_scope_id"),
    releaseId: readString(row, "release_id"),
    nodes: readArray(row, "nodes_json") as AcceleratorReleaseGraph["nodes"],
    boundAt: readString(row, "bound_at"),
  };
}

export function toRuntimeTransition(row: JsonRecord): AcceleratorRuntimeStateTransition {
  return {
    schema: "accelerator.runtime_state_transition",
    version: 1,
    transitionId: readString(row, "transition_id"),
    tenantId: readString(row, "tenant_id"),
    portalId: readNullableString(row, "portal_id"),
    dataPlaneId: readNullableString(row, "data_plane_id"),
    runtimeScopeId: readNullableString(row, "runtime_scope_id"),
    releaseId: readString(row, "release_id"),
    transitionType: readString(row, "transition_type") as AcceleratorRuntimeStateTransition["transitionType"],
    sourceEventId: readNullableString(row, "source_event_id"),
    objectId: readNullableString(row, "object_id"),
    primitiveRunId: readNullableString(row, "primitive_run_id"),
    occurredAt: readString(row, "occurred_at"),
    metadata: readRecord(row, "metadata"),
  };
}

export function toSourceEvent(row: JsonRecord): AcceleratorSourceEvent {
  return {
    schema: ACCELERATOR_SOURCE_EVENT_SCHEMA,
    version: ACCELERATOR_SOURCE_EVENT_VERSION,
    sourceEventId: readString(row, "source_event_id"),
    sourceKind: readString(row, "source_kind") as AcceleratorSourceEvent["sourceKind"],
    sourceConnectorId: readString(row, "source_connector_id"),
    sourceConnectorVersion: readString(row, "source_connector_version"),
    tenantId: readString(row, "tenant_id"),
    portalId: readNullableString(row, "portal_id"),
    dataPlaneId: readNullableString(row, "data_plane_id"),
    runtimeScopeId: readNullableString(row, "runtime_scope_id"),
    externalId: readNullableString(row, "external_id"),
    externalAuthorityRef: readNullableRecord(row, "external_authority_ref") as AcceleratorSourceEvent["externalAuthorityRef"],
    occurredAt: readString(row, "occurred_at"),
    acceptedAt: readString(row, "accepted_at"),
    payloadHash: readString(row, "payload_hash"),
    customerRawPayloadHash: readNullableString(row, "customer_raw_payload_hash"),
    idempotencyKey: readString(row, "idempotency_key"),
    rawPayloadRef: readNullableString(row, "raw_payload_ref"),
    customerRawPayloadRef: readNullableString(row, "customer_raw_payload_ref"),
    payloadStoragePolicy: (readNullableString(row, "payload_storage_policy") ?? "coarray_managed_copy") as AcceleratorSourceEvent["payloadStoragePolicy"],
    redactedPayloadPreview: readNullableRecord(row, "redacted_payload_preview"),
    normalizedPayload: readRecord(row, "normalized_payload"),
  };
}

export function toPortalObject(row: JsonRecord): AcceleratorPortalObject {
  return {
    schema: ACCELERATOR_PORTAL_OBJECT_SCHEMA,
    versionSchema: ACCELERATOR_PORTAL_OBJECT_VERSION,
    objectId: readString(row, "object_id"),
    tenantId: readString(row, "tenant_id"),
    portalId: readNullableString(row, "portal_id"),
    dataPlaneId: readNullableString(row, "data_plane_id"),
    runtimeScopeId: readNullableString(row, "runtime_scope_id"),
    objectClass: readString(row, "object_class") as AcceleratorPortalObject["objectClass"],
    lifecycleState: readString(row, "lifecycle_state") as AcceleratorPortalObject["lifecycleState"],
    sourceIdentities: readArray(row, "source_identities") as AcceleratorPortalObject["sourceIdentities"],
    externalAuthorityRef: readNullableRecord(row, "external_authority_ref") as AcceleratorPortalObject["externalAuthorityRef"],
    canonicalFields: readRecord(row, "canonical_fields"),
    derivedFields: readRecord(row, "derived_fields"),
    version: readNumber(row, "version"),
    headHash: readString(row, "head_hash"),
  };
}

export function toPortalObjectEvent(row: JsonRecord): AcceleratorPortalObjectEvent {
  return {
    objectEventId: readString(row, "object_event_id"),
    eventType: readString(row, "event_type") as AcceleratorPortalObjectEvent["eventType"],
    tenantId: readString(row, "tenant_id"),
    portalId: readNullableString(row, "portal_id"),
    dataPlaneId: readNullableString(row, "data_plane_id"),
    runtimeScopeId: readNullableString(row, "runtime_scope_id"),
    objectId: readString(row, "object_id"),
    objectClass: readString(row, "object_class") as AcceleratorPortalObjectEvent["objectClass"],
    sourceEventId: readString(row, "source_event_id"),
    primitiveRunId: readNullableString(row, "primitive_run_id"),
    releaseId: readString(row, "release_id"),
    previousHeadHash: readNullableString(row, "previous_head_hash"),
    nextHeadHash: readString(row, "next_head_hash"),
    occurredAt: readString(row, "occurred_at"),
    patch: readRecord(row, "patch"),
  };
}

export function toProjectionOutboxItem(row: JsonRecord): AcceleratorProjectionOutboxItem {
  return {
    schema: "accelerator.projection_outbox_item",
    version: 1,
    outboxItemId: readString(row, "outbox_item_id"),
    tenantId: readString(row, "tenant_id"),
    portalId: readNullableString(row, "portal_id"),
    dataPlaneId: readNullableString(row, "data_plane_id"),
    runtimeScopeId: readNullableString(row, "runtime_scope_id"),
    projectionTargetId: readNullableString(row, "projection_target_id"),
    projectionTargetKind: readNullableString(row, "projection_target_kind") as AcceleratorProjectionOutboxItem["projectionTargetKind"],
    releaseId: readString(row, "release_id"),
    sourceEventId: readString(row, "source_event_id"),
    objectId: readString(row, "object_id"),
    primitiveRunId: readString(row, "primitive_run_id"),
    businessFunctionId: readString(row, "business_function_id"),
    effect: readRecord(row, "effect_json") as AcceleratorProjectionOutboxItem["effect"],
    status: readString(row, "status") as AcceleratorProjectionOutboxItem["status"],
    createdAt: readString(row, "created_at"),
    materializedAt: readNullableString(row, "materialized_at"),
  };
}

export function toObjectProjection(row: JsonRecord): AcceleratorObjectProjectionRecord {
  return {
    schema: ACCELERATOR_OBJECT_PROJECTION_SCHEMA,
    version: ACCELERATOR_OBJECT_PROJECTION_VERSION,
    projectionId: readString(row, "projection_id"),
    channel: readString(row, "channel") as AcceleratorObjectProjectionRecord["channel"],
    tenantId: readString(row, "tenant_id"),
    portalId: readNullableString(row, "portal_id"),
    dataPlaneId: readNullableString(row, "data_plane_id"),
    runtimeScopeId: readNullableString(row, "runtime_scope_id"),
    projectionTargetId: readNullableString(row, "projection_target_id"),
    projectionTargetKind: readNullableString(row, "projection_target_kind"),
    sourceEventId: readString(row, "source_event_id"),
    objectId: readString(row, "object_id"),
    primitiveRunId: readString(row, "primitive_run_id"),
    releaseId: readString(row, "release_id"),
    status: readString(row, "status") as AcceleratorObjectProjectionRecord["status"],
    freshnessAt: readString(row, "freshness_at"),
    staleAt: readNullableString(row, "stale_at"),
    failedAt: readNullableString(row, "failed_at"),
    staleReason: readNullableString(row, "stale_reason"),
    outputRef: readNullableString(row, "output_ref"),
  };
}

export function toPortalAppArtifactRecord(row: JsonRecord): AcceleratorPortalAppArtifactRecord {
  return {
    schema: "accelerator.portal_app_artifact_record",
    version: 1,
    artifactId: readString(row, "artifact_id"),
    packageId: readString(row, "package_id"),
    appId: readString(row, "app_id"),
    tenantId: readString(row, "tenant_id"),
    portalId: readString(row, "portal_id"),
    releaseId: readString(row, "release_id"),
    archiveKind: readString(row, "archive_kind") as AcceleratorPortalAppArtifactRecord["archiveKind"],
    bundleHash: readString(row, "bundle_hash"),
    storageStatus: readString(row, "storage_status") as AcceleratorPortalAppArtifactRecord["storageStatus"],
    storageProvider: readString(row, "storage_provider") as AcceleratorPortalAppArtifactRecord["storageProvider"],
    objectStoreBucket: readString(row, "object_store_bucket"),
    objectStoreKey: readString(row, "object_store_key"),
    objectStoreUri: readString(row, "object_store_uri"),
    archiveMediaType: readString(row, "archive_media_type") as AcceleratorPortalAppArtifactRecord["archiveMediaType"],
    archiveByteLength: readNumber(row, "archive_byte_length"),
    archiveSha256: readString(row, "archive_sha256"),
    archivePromotedAt: readString(row, "archive_promoted_at"),
    rollbackPointer: readNullableString(row, "rollback_pointer"),
    files: readArray(row, "files_json") as AcceleratorPortalAppArtifactRecord["files"],
    installPlan: readRecord(row, "install_plan_json"),
    backupRestoreManifest: readRecord(row, "backup_restore_manifest_json"),
    createdAt: readString(row, "created_at"),
  };
}

export function toPortalMemberAccessJobRecord(row: JsonRecord): AcceleratorPortalMemberAccessJobRecord {
  return {
    schema: "accelerator.portal_member_access_job_record",
    version: 1,
    accessJobId: readString(row, "access_job_id"),
    tenantId: readString(row, "tenant_id"),
    portalId: readString(row, "portal_id"),
    releaseId: readString(row, "release_id"),
    appId: readString(row, "app_id"),
    jobKind: readString(row, "job_kind") as AcceleratorPortalMemberAccessJobRecord["jobKind"],
    targetUserId: readString(row, "target_user_id"),
    email: readNullableString(row, "email"),
    idempotencyKey: readString(row, "idempotency_key"),
    status: readString(row, "status") as AcceleratorPortalMemberAccessJobRecord["status"],
    payload: readRecord(row, "payload_json"),
    createdAt: readString(row, "created_at"),
    completedAt: readNullableString(row, "completed_at"),
  };
}

export function toSharedWidgetSyncJobRecord(row: JsonRecord): AcceleratorSharedWidgetSyncJobRecord {
  return {
    schema: "accelerator.shared_widget_sync_job_record",
    version: 1,
    syncJobId: readString(row, "sync_job_id"),
    tenantId: readString(row, "tenant_id"),
    portalId: readString(row, "portal_id"),
    releaseId: readString(row, "release_id"),
    appId: readString(row, "app_id"),
    widgetId: readString(row, "widget_id"),
    instanceId: readString(row, "instance_id"),
    idempotencyKey: readString(row, "idempotency_key"),
    audienceFilterRequired: readBoolean(row, "audience_filter_required"),
    sourceRoots: readArray(row, "source_roots_json").filter((value): value is string => typeof value === "string"),
    routes: readArray(row, "routes_json").filter((value): value is string => typeof value === "string"),
    status: readString(row, "status") as AcceleratorSharedWidgetSyncJobRecord["status"],
    createdAt: readString(row, "created_at"),
    completedAt: readNullableString(row, "completed_at"),
  };
}

function readString(row: JsonRecord, field: string) {
  const value = row[field];
  if (typeof value !== "string") throw new Error(`Expected string column ${field}.`);
  return value;
}

function readNullableString(row: JsonRecord, field: string) {
  const value = row[field];
  return typeof value === "string" ? value : null;
}

function readNumber(row: JsonRecord, field: string) {
  const value = row[field];
  if (typeof value !== "number") throw new Error(`Expected number column ${field}.`);
  return value;
}

function readOptionalNumber(row: JsonRecord, field: string) {
  const value = row[field];
  return typeof value === "number" ? value : null;
}

function readBoolean(row: JsonRecord, field: string) {
  const value = row[field];
  if (typeof value !== "boolean") throw new Error(`Expected boolean column ${field}.`);
  return value;
}

function readRecord(row: JsonRecord, field: string) {
  const value = row[field];
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readNullableRecord(row: JsonRecord, field: string) {
  const value = row[field];
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readArray(row: JsonRecord, field: string) {
  const value = row[field];
  return Array.isArray(value) ? value : [];
}

function readPortalInstanceAccessPolicy(row: JsonRecord): PortalInstanceAccessPolicy {
  const record = readRecord(row, "access_policy_json");
  const mode = record.mode === "selected_users" || record.mode === "tenant_members"
    ? record.mode
    : "relationship_tuples";
  const selectedUserIds = Array.isArray(record.selectedUserIds)
    ? record.selectedUserIds.filter((value): value is string => typeof value === "string")
    : [];
  const requiredRelationship = readRelationship(record.requiredRelationship);
  return {
    schema: "accelerator.portal_instance_access_policy",
    version: 1,
    mode,
    loginSurface: "member_portal",
    allowTenantAdmins: typeof record.allowTenantAdmins === "boolean" ? record.allowTenantAdmins : true,
    selectedUserIds,
    requiredRelationship,
    createdFrom: record.createdFrom === "operator_selection" || record.createdFrom === "template_default"
      ? record.createdFrom
      : "runtime_default",
  };
}

function readRelationship(value: unknown): PortalInstanceAccessPolicy["requiredRelationship"] {
  const record = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  return {
    relation: record.relation === "can_write" ? "can_write" : "can_read",
    objectType: record.objectType === "portal" ? "portal" : "portal_object",
  };
}
