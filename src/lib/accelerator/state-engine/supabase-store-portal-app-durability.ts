import type { SupabaseClient } from "@supabase/supabase-js";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type {
  AcceleratorPortalMemberIntakeRequestRecord,
  AcceleratorPortalMemberIntakeSubmissionRecord,
  AcceleratorPortalMemberSetupSessionRecord,
} from "./member-intake-records";
import {
  toPortalAppArtifactRecord,
  toPortalMemberAccessJobRecord,
  toSharedWidgetSyncJobRecord,
  type JsonRecord,
} from "./supabase-store-mappers";
import type { AcceleratorStateEngineStore, Scope } from "./store";

export function portalAppDurabilityMethods(
  db: SupabaseClient,
): Pick<
  AcceleratorStateEngineStore,
  | "recordPortalAppArtifact"
  | "readPortalAppArtifact"
  | "listPortalAppArtifacts"
  | "recordPortalMemberAccessJob"
  | "listPortalMemberAccessJobs"
  | "recordPortalMemberSetupSession"
  | "listPortalMemberSetupSessions"
  | "recordPortalMemberIntakeRequest"
  | "claimPortalMemberIntakeRequest"
  | "listPortalMemberIntakeRequests"
  | "recordPortalMemberIntakeSubmission"
  | "listPortalMemberIntakeSubmissions"
  | "recordSharedWidgetSyncJob"
  | "listSharedWidgetSyncJobs"
> {
  return {
    recordPortalAppArtifact: async (artifact) => {
      const existing = await mapOne(
        await db.from("accelerator_portal_app_artifacts").select("*").eq("artifact_id", artifact.artifactId).maybeSingle(),
        toPortalAppArtifactRecord,
        "read existing portal app artifact",
      );
      if (existing) {
        if (hashPortalAppArtifactImmutableFields(existing) !== hashPortalAppArtifactImmutableFields(artifact)) {
          throw new Error("record portal app artifact failed: immutable artifact record already exists with different content");
        }
        return;
      }
      await writeQuery(db.from("accelerator_portal_app_artifacts").insert({
        artifact_id: artifact.artifactId,
        package_id: artifact.packageId,
        tenant_id: artifact.tenantId,
        portal_id: requirePortalId(artifact.portalId, "record portal app artifact"),
        release_id: artifact.releaseId,
        app_id: artifact.appId,
        archive_kind: artifact.archiveKind,
        bundle_hash: artifact.bundleHash,
        storage_status: artifact.storageStatus,
        storage_provider: artifact.storageProvider,
        object_store_bucket: artifact.objectStoreBucket,
        object_store_key: artifact.objectStoreKey,
        object_store_uri: artifact.objectStoreUri,
        archive_media_type: artifact.archiveMediaType,
        archive_byte_length: artifact.archiveByteLength,
        archive_sha256: artifact.archiveSha256,
        archive_promoted_at: artifact.archivePromotedAt,
        rollback_pointer: artifact.rollbackPointer,
        files_json: artifact.files,
        install_plan_json: artifact.installPlan,
        backup_restore_manifest_json: artifact.backupRestoreManifest,
        created_at: artifact.createdAt,
      }), "record portal app artifact");
    },
    readPortalAppArtifact: async (artifactId) => mapOne(
      await db.from("accelerator_portal_app_artifacts").select("*").eq("artifact_id", artifactId).maybeSingle(),
      toPortalAppArtifactRecord,
      "read portal app artifact",
    ),
    listPortalAppArtifacts: async (scope) => mapMany(
      await scopedQuery(db, "accelerator_portal_app_artifacts", scope).order("created_at", { ascending: true }),
      toPortalAppArtifactRecord,
      "list portal app artifacts",
    ),
    recordPortalMemberAccessJob: (job) => writeQuery(db.from("accelerator_portal_member_access_jobs").upsert({
      access_job_id: job.accessJobId,
      tenant_id: job.tenantId,
      portal_id: requirePortalId(job.portalId, "record member access job"),
      release_id: job.releaseId,
      app_id: job.appId,
      job_kind: job.jobKind,
      target_user_id: job.targetUserId,
      email: job.email,
      idempotency_key: job.idempotencyKey,
      status: job.status,
      payload_json: job.payload,
      created_at: job.createdAt,
      completed_at: job.completedAt,
    }), "record member access job"),
    listPortalMemberAccessJobs: async (scope) => mapMany(
      await scopedQuery(db, "accelerator_portal_member_access_jobs", scope).order("created_at", { ascending: true }),
      toPortalMemberAccessJobRecord,
      "list member access jobs",
    ),
    recordPortalMemberSetupSession: (session) => writeQuery(db.from("accelerator_portal_member_setup_sessions").upsert({
      setup_session_id: session.setupSessionId,
      tenant_id: session.tenantId,
      portal_id: requirePortalId(session.portalId, "record member setup session"),
      release_id: session.releaseId,
      app_id: session.appId,
      target_user_id: session.targetUserId,
      intake_plan_id: session.intakePlanId,
      questionnaire_id: session.questionnaireId,
      status: session.status,
      created_at: session.createdAt,
    }), "record member setup session"),
    listPortalMemberSetupSessions: async (scope) => mapMany(
      await scopedQuery(db, "accelerator_portal_member_setup_sessions", scope).order("created_at", { ascending: true }),
      toMemberSetupSession,
      "list member setup sessions",
    ),
    recordPortalMemberIntakeRequest: (request) => writeQuery(db.from("accelerator_portal_member_intake_requests").upsert({
      intake_request_id: request.intakeRequestId,
      setup_session_id: request.setupSessionId,
      tenant_id: request.tenantId,
      portal_id: requirePortalId(request.portalId, "record member intake request"),
      release_id: request.releaseId,
      app_id: request.appId,
      target_user_id: request.targetUserId,
      intake_plan_id: request.intakePlanId,
      questionnaire_id: request.questionnaireId,
      questionnaire_slug: request.questionnaireSlug,
      block_string_hash: request.blockStringHash,
      request_block_ids_json: request.requestBlockIds,
      contract_ids_json: request.contractIds,
      source_mapping_ids_json: request.sourceMappingIds,
      active_submission_id: request.activeSubmissionId,
      status: request.status,
      created_at: request.createdAt,
    }), "record member intake request"),
    claimPortalMemberIntakeRequest: async (intakeRequestId, activeSubmissionId) => mapOne(
      await db.from("accelerator_portal_member_intake_requests")
        .update({ active_submission_id: activeSubmissionId, status: "submitting" })
        .eq("intake_request_id", intakeRequestId)
        .eq("status", "open")
        .select("*")
        .maybeSingle(),
      toMemberIntakeRequest,
      "claim member intake request",
    ),
    listPortalMemberIntakeRequests: async (scope) => mapMany(
      await scopedQuery(db, "accelerator_portal_member_intake_requests", scope).order("created_at", { ascending: true }),
      toMemberIntakeRequest,
      "list member intake requests",
    ),
    recordPortalMemberIntakeSubmission: (submission) => writeQuery(db.from("accelerator_portal_member_intake_submissions").upsert({
      intake_submission_id: submission.intakeSubmissionId,
      intake_request_id: submission.intakeRequestId,
      tenant_id: submission.tenantId,
      portal_id: requirePortalId(submission.portalId, "record member intake submission"),
      release_id: submission.releaseId,
      app_id: submission.appId,
      target_user_id: submission.targetUserId,
      source_event_ids_json: submission.sourceEventIds,
      widget_projection_keys_json: submission.widgetProjectionKeys,
      workflow_ids_json: submission.workflowIds,
      submitted_at: submission.submittedAt,
    }), "record member intake submission"),
    listPortalMemberIntakeSubmissions: async (scope) => mapMany(
      await scopedQuery(db, "accelerator_portal_member_intake_submissions", scope).order("submitted_at", { ascending: true }),
      toMemberIntakeSubmission,
      "list member intake submissions",
    ),
    recordSharedWidgetSyncJob: (job) => writeQuery(db.from("accelerator_shared_widget_sync_jobs").upsert({
      sync_job_id: job.syncJobId,
      tenant_id: job.tenantId,
      portal_id: requirePortalId(job.portalId, "record shared widget sync job"),
      release_id: job.releaseId,
      app_id: job.appId,
      widget_id: job.widgetId,
      instance_id: job.instanceId,
      idempotency_key: job.idempotencyKey,
      audience_filter_required: job.audienceFilterRequired,
      source_roots_json: job.sourceRoots,
      routes_json: job.routes,
      status: job.status,
      created_at: job.createdAt,
      completed_at: job.completedAt,
    }), "record shared widget sync job"),
    listSharedWidgetSyncJobs: async (scope) => mapMany(
      await scopedQuery(db, "accelerator_shared_widget_sync_jobs", scope).order("created_at", { ascending: true }),
      toSharedWidgetSyncJobRecord,
      "list shared widget sync jobs",
    ),
  };
}

function toMemberSetupSession(row: JsonRecord): AcceleratorPortalMemberSetupSessionRecord {
  return {
    schema: "accelerator.portal_member_setup_session_record",
    version: 1,
    setupSessionId: readString(row, "setup_session_id"),
    tenantId: readString(row, "tenant_id"),
    portalId: readString(row, "portal_id"),
    releaseId: readString(row, "release_id"),
    appId: readString(row, "app_id"),
    targetUserId: readString(row, "target_user_id"),
    intakePlanId: readNullableString(row, "intake_plan_id"),
    questionnaireId: readNullableString(row, "questionnaire_id"),
    status: readString(row, "status") as AcceleratorPortalMemberSetupSessionRecord["status"],
    createdAt: readString(row, "created_at"),
  };
}

function toMemberIntakeRequest(row: JsonRecord): AcceleratorPortalMemberIntakeRequestRecord {
  return {
    schema: "accelerator.portal_member_intake_request_record",
    version: 1,
    intakeRequestId: readString(row, "intake_request_id"),
    setupSessionId: readString(row, "setup_session_id"),
    tenantId: readString(row, "tenant_id"),
    portalId: readString(row, "portal_id"),
    releaseId: readString(row, "release_id"),
    appId: readString(row, "app_id"),
    targetUserId: readString(row, "target_user_id"),
    intakePlanId: readString(row, "intake_plan_id"),
    questionnaireId: readString(row, "questionnaire_id"),
    questionnaireSlug: readString(row, "questionnaire_slug"),
    blockStringHash: readString(row, "block_string_hash"),
    requestBlockIds: readStringArray(row, "request_block_ids_json"),
    contractIds: readStringArray(row, "contract_ids_json"),
    sourceMappingIds: readStringArray(row, "source_mapping_ids_json"),
    activeSubmissionId: readNullableString(row, "active_submission_id"),
    status: readString(row, "status") as AcceleratorPortalMemberIntakeRequestRecord["status"],
    createdAt: readString(row, "created_at"),
  };
}

function toMemberIntakeSubmission(row: JsonRecord): AcceleratorPortalMemberIntakeSubmissionRecord {
  return {
    schema: "accelerator.portal_member_intake_submission_record",
    version: 1,
    intakeSubmissionId: readString(row, "intake_submission_id"),
    intakeRequestId: readString(row, "intake_request_id"),
    tenantId: readString(row, "tenant_id"),
    portalId: readString(row, "portal_id"),
    releaseId: readString(row, "release_id"),
    appId: readString(row, "app_id"),
    targetUserId: readString(row, "target_user_id"),
    sourceEventIds: readStringArray(row, "source_event_ids_json"),
    widgetProjectionKeys: readStringArray(row, "widget_projection_keys_json"),
    workflowIds: readStringArray(row, "workflow_ids_json"),
    submittedAt: readString(row, "submitted_at"),
  };
}

async function writeQuery(query: PromiseLike<{ error: unknown }>, label: string) {
  const { error } = await query;
  if (error) throw new Error(`${label} failed: ${readErrorMessage(error)}`);
}

function mapOne<T>(response: { data?: unknown; error?: unknown }, mapper: (row: JsonRecord) => T, label: string) {
  if (response.error) throw new Error(`${label} failed: ${readErrorMessage(response.error)}`);
  return response.data ? mapper(response.data as JsonRecord) : null;
}

function mapMany<T>(response: { data?: unknown; error?: unknown }, mapper: (row: JsonRecord) => T, label: string) {
  if (response.error) throw new Error(`${label} failed: ${readErrorMessage(response.error)}`);
  const rows = Array.isArray(response.data) ? response.data : [];
  return rows.map((row) => mapper(row as JsonRecord));
}

function scopedQuery(db: SupabaseClient, table: string, scope: Scope) {
  let query = db.from(table).select("*")
    .eq("tenant_id", scope.tenantId)
    .eq("portal_id", requirePortalId(scope.portalId, `query ${table}`));
  if (scope.releaseId) query = query.eq("release_id", scope.releaseId);
  return query;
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

function readStringArray(row: JsonRecord, field: string) {
  const value = row[field];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function requirePortalId(portalId: string | null, label: string) {
  if (!portalId) throw new Error(`${label} requires a portal id for Supabase persistence.`);
  return portalId;
}

function hashPortalAppArtifactImmutableFields(artifact: {
  artifactId: string;
  packageId: string;
  appId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  archiveKind: string;
  bundleHash: string;
  storageStatus: string;
  storageProvider: string;
  objectStoreBucket: string;
  objectStoreKey: string;
  objectStoreUri: string;
  archiveMediaType: string;
  archiveByteLength: number;
  archiveSha256: string;
  archivePromotedAt: string;
  rollbackPointer: string | null;
  files: readonly Record<string, unknown>[];
  installPlan: Record<string, unknown>;
  backupRestoreManifest: Record<string, unknown>;
}) {
  return hashAcceleratorPrimitiveValue({
    archiveByteLength: artifact.archiveByteLength,
    archiveKind: artifact.archiveKind,
    archiveMediaType: artifact.archiveMediaType,
    archivePromotedAt: artifact.archivePromotedAt,
    archiveSha256: artifact.archiveSha256,
    artifactId: artifact.artifactId,
    backupRestoreManifest: artifact.backupRestoreManifest,
    bundleHash: artifact.bundleHash,
    files: artifact.files,
    installPlan: artifact.installPlan,
    objectStoreBucket: artifact.objectStoreBucket,
    objectStoreKey: artifact.objectStoreKey,
    objectStoreUri: artifact.objectStoreUri,
    packageId: artifact.packageId,
    rollbackPointer: artifact.rollbackPointer,
    storageProvider: artifact.storageProvider,
    storageStatus: artifact.storageStatus,
  });
}

function readErrorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : "unknown Supabase error";
}
