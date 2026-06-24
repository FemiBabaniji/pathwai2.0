import type { SupabaseClient } from "@supabase/supabase-js";
import type { FounderDocumentClassification } from "@/lib/immigration/founder-document-classification";
import type { PublicRuntimeDocumentPolicyState } from "@/lib/public-runtime/contracts/document-policy-state";
import { recordPublicPortalObservabilityEvent } from "@/lib/public-runtime/shared/observability";

type PortalDocumentAuditDb = Pick<SupabaseClient, "from" | "rpc">;

export type ImmigrationDocumentGovernanceEventKind =
  | "access_granted"
  | "access_denied"
  | "upload_saved"
  | "process_completed"
  | "process_failed"
  | "deleted";

type GovernanceEventInput = {
  db: PortalDocumentAuditDb;
  eventKind: ImmigrationDocumentGovernanceEventKind;
  tenantId: string;
  portalId: string;
  portalSlug: string;
  actorId?: string | null;
  actorType: string;
  resourceId: string;
  storagePath?: string | null;
  pathname: string;
  canonicalPath: string;
  purpose: string;
  statusCode: number;
  allowed: boolean;
  reason?: string | null;
  documentClassification?: FounderDocumentClassification | null;
  policy?: PublicRuntimeDocumentPolicyState | null;
  accessMode?: string | null;
  durationMs?: number | null;
  budgetMs?: number | null;
  budgetStatus?: "within_budget" | "breached" | null;
  jobId?: string | null;
  idempotencyKey?: string | null;
  attemptNumber?: number | null;
  replayOfJobId?: string | null;
  replayReason?: string | null;
  extra?: Record<string, unknown>;
};

function mapObservabilityEvent(kind: ImmigrationDocumentGovernanceEventKind) {
  switch (kind) {
    case "access_granted":
      return "public_portal_document_access_granted" as const;
    case "access_denied":
      return "public_portal_document_access_denied" as const;
    case "upload_saved":
      return "public_portal_document_uploaded" as const;
    case "process_completed":
    case "process_failed":
      return "public_portal_document_processed" as const;
    case "deleted":
      return "public_portal_document_deleted" as const;
  }
}

function mapOperation(kind: ImmigrationDocumentGovernanceEventKind) {
  switch (kind) {
    case "access_granted":
    case "access_denied":
      return "access";
    case "upload_saved":
      return "upload";
    case "process_completed":
    case "process_failed":
      return "processing";
    case "deleted":
      return "delete";
  }
}

function mapEngagementEventType(kind: ImmigrationDocumentGovernanceEventKind) {
  switch (kind) {
    case "access_granted":
      return "portal_document_accessed";
    case "access_denied":
      return "portal_document_access_denied";
    case "upload_saved":
      return "portal_document_uploaded";
    case "process_completed":
      return "portal_document_processed";
    case "process_failed":
      return "portal_document_processing_failed";
    case "deleted":
      return "portal_document_deleted";
  }
}

export async function recordImmigrationDocumentGovernanceEvent(args: GovernanceEventInput) {
  recordPublicPortalObservabilityEvent({
    event: mapObservabilityEvent(args.eventKind),
    message: `Immigration document ${args.eventKind.replaceAll("_", " ")}`,
    pathname: args.pathname,
    routeFamily: "immigration",
    runtimeFamily: "immigration",
    tenantId: args.tenantId,
    portalId: args.portalId,
    actorId: args.actorId ?? null,
    resourceId: args.resourceId,
    portalSlug: args.portalSlug,
    canonicalPath: args.canonicalPath,
    canonicalApiPath: args.canonicalPath,
    statusCode: args.statusCode,
    accessMode: args.accessMode ?? null,
    reason: args.reason ?? null,
    component: "public-runtime.immigration.documents",
    extra: {
      allowed: args.allowed,
      purpose: args.purpose,
      storagePath: args.storagePath ?? null,
      documentClassification: args.documentClassification ?? null,
      sensitivity: args.policy?.sensitivity ?? null,
      scanStatus: args.policy?.scanStatus ?? null,
      retentionPolicy: args.policy?.retentionPolicy ?? null,
      retentionExpiresAt: args.policy?.retentionExpiresAt ?? null,
      accessPolicy: args.policy?.accessPolicy ?? null,
      operation: mapOperation(args.eventKind),
      durationMs: args.durationMs ?? null,
      budgetMs: args.budgetMs ?? null,
      budgetStatus: args.budgetStatus ?? null,
      jobId: args.jobId ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
      attemptNumber: args.attemptNumber ?? null,
      replayOfJobId: args.replayOfJobId ?? null,
      replayReason: args.replayReason ?? null,
      ...(args.extra ?? {}),
    },
  });

  const immutableAuditInsert = await args.db
    .from("portal_document_audit_events")
    .insert({
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      runtime_family: "immigration",
      route_family: "immigration",
      event_kind: args.eventKind,
      purpose: args.purpose,
      actor_id: args.actorId ?? null,
      actor_type: args.actorType,
      resource_id: args.resourceId,
      storage_path: args.storagePath ?? null,
      allowed: args.allowed,
      status_code: args.statusCode,
      reason: args.reason ?? null,
      document_classification: args.documentClassification ?? null,
      sensitivity: args.policy?.sensitivity ?? null,
      scan_status: args.policy?.scanStatus ?? null,
      retention_policy: args.policy?.retentionPolicy ?? null,
      retention_expires_at: args.policy?.retentionExpiresAt ?? null,
      access_policy: args.policy?.accessPolicy ?? null,
      metadata_json: {
        pathname: args.pathname,
        canonicalPath: args.canonicalPath,
        accessMode: args.accessMode ?? null,
        operation: mapOperation(args.eventKind),
        durationMs: args.durationMs ?? null,
        budgetMs: args.budgetMs ?? null,
        budgetStatus: args.budgetStatus ?? null,
        jobId: args.jobId ?? null,
        idempotencyKey: args.idempotencyKey ?? null,
        attemptNumber: args.attemptNumber ?? null,
        replayOfJobId: args.replayOfJobId ?? null,
        replayReason: args.replayReason ?? null,
        ...(args.extra ?? {}),
      },
    });

  if (immutableAuditInsert.error) {
    throw new Error(immutableAuditInsert.error.message || "Failed to record immutable portal document audit event.");
  }

  const eventInsert = await args.db.rpc("insert_engagement_event", {
    p_engagement_id: args.portalId,
    p_event_type: mapEngagementEventType(args.eventKind),
    p_payload: {
      runtimeFamily: "immigration",
      routeFamily: "immigration",
      purpose: args.purpose,
      resourceId: args.resourceId,
      storagePath: args.storagePath ?? null,
      allowed: args.allowed,
      statusCode: args.statusCode,
      reason: args.reason ?? null,
      accessMode: args.accessMode ?? null,
      documentClassification: args.documentClassification ?? null,
      sensitivity: args.policy?.sensitivity ?? null,
      scanStatus: args.policy?.scanStatus ?? null,
      retentionPolicy: args.policy?.retentionPolicy ?? null,
      retentionExpiresAt: args.policy?.retentionExpiresAt ?? null,
      accessPolicy: args.policy?.accessPolicy ?? null,
      pathname: args.pathname,
      canonicalPath: args.canonicalPath,
      operation: mapOperation(args.eventKind),
      durationMs: args.durationMs ?? null,
      budgetMs: args.budgetMs ?? null,
      budgetStatus: args.budgetStatus ?? null,
      jobId: args.jobId ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
      attemptNumber: args.attemptNumber ?? null,
      replayOfJobId: args.replayOfJobId ?? null,
      replayReason: args.replayReason ?? null,
      ...(args.extra ?? {}),
    },
    p_actor_id: args.actorId ?? null,
    p_actor_type: args.actorType,
    p_automation_account_id: null,
  });

  if (eventInsert.error) {
    throw new Error(eventInsert.error.message || "Failed to record portal document engagement event.");
  }
}
