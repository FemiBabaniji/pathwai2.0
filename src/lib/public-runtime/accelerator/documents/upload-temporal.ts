import type { AcceleratorResourceCard } from "@/components/accelerator/sections/types";
import {
  getAcceleratorTemporalClient,
  startAndAwaitAcceleratorDocumentIngestionTemporalWorkflow,
  startAcceleratorDocumentIngestionTemporalWorkflow,
  type AcceleratorDocumentIngestionTemporalInput,
  type AcceleratorTemporalClientLike,
} from "@/lib/accelerator/orchestration/temporal/client";
import { buildAcceleratorPrimitiveRelease } from "@/lib/accelerator/primitives";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type { PortalServiceRoleDb } from "@/lib/portal/service-role-boundary";

export type AcceleratorDocumentUploadTemporalMode = "disabled" | "required";

export class AcceleratorDocumentUploadTemporalStartError extends Error {
  retryable = true;
  status = 503;

  constructor(message: string, options?: { cause?: unknown }) {
    super(message);
    this.name = "AcceleratorDocumentUploadTemporalStartError";
    if (options && "cause" in options) {
      (this as Error & { cause?: unknown }).cause = options.cause;
    }
  }
}

export type StartAcceleratorDocumentUploadTemporalWorkflowArgs = {
  actorId: string;
  contentHash: string | null;
  db: PortalServiceRoleDb;
  documentAssetId?: string | null;
  fileRef: string;
  managedObjectId?: string | null;
  memberId?: string | null;
  mode?: AcceleratorDocumentUploadTemporalMode;
  sourceConnectorId?: string | null;
  waitForResult?: boolean;
  processingFileRef: string;
  resource: AcceleratorResourceCard;
  tenantId: string;
  portalId: string;
  updatedAt: string;
  upload: {
    fileName: string;
    mimeType?: string | null;
    storagePath: string;
  };
  temporalClient?: AcceleratorTemporalClientLike | null;
};

export async function startAcceleratorDocumentUploadTemporalWorkflow(
  args: StartAcceleratorDocumentUploadTemporalWorkflowArgs,
) {
  const mode = args.mode ?? resolveAcceleratorDocumentUploadTemporalMode();
  if (mode === "disabled") return null;

  const input = buildAcceleratorDocumentUploadTemporalInput(args);
  await persistAcceleratorDocumentUploadSourceEvent(args, input);

  try {
    const client = args.temporalClient ?? await getAcceleratorTemporalClient();
    return args.waitForResult
      ? await startAndAwaitAcceleratorDocumentIngestionTemporalWorkflow({ client, input })
      : await startAcceleratorDocumentIngestionTemporalWorkflow({ client, input });
  } catch (error) {
    throw new AcceleratorDocumentUploadTemporalStartError(
      "Document uploaded, but the Temporal document ingestion workflow did not start.",
      { cause: error },
    );
  }
}

export function resolveAcceleratorDocumentUploadTemporalMode(
  env: Record<string, string | undefined> = process.env,
): AcceleratorDocumentUploadTemporalMode {
  const value = (
    env.ACCELERATOR_DOCUMENT_UPLOAD_TEMPORAL_MODE
    ?? env.ACCELERATOR_TEMPORAL_DOCUMENT_INGESTION_MODE
    ?? ""
  ).trim().toLowerCase();

  if (["0", "false", "off", "disabled"].includes(value)) return "disabled";
  if (["1", "true", "on", "enabled", "required"].includes(value)) return "required";
  return env.NODE_ENV === "production" ? "required" : "disabled";
}

export function isAcceleratorDocumentUploadTemporalStartError(
  error: unknown,
): error is AcceleratorDocumentUploadTemporalStartError {
  return error instanceof AcceleratorDocumentUploadTemporalStartError;
}

function buildAcceleratorDocumentUploadTemporalInput(
  args: StartAcceleratorDocumentUploadTemporalWorkflowArgs,
): AcceleratorDocumentIngestionTemporalInput {
  const sourceEventId = buildDocumentUploadSourceEventId(args);
  return {
    tenantId: args.tenantId,
    portalId: args.portalId,
    sourceEventId,
    entityId: args.documentAssetId
      ? `document_asset:${args.documentAssetId}`
      : `document_asset:${hashAcceleratorPrimitiveValue(args.upload.storagePath).slice(0, 24)}`,
    fileRef: args.fileRef,
    processingFileRef: args.processingFileRef,
    label: args.resource.label,
    contentType: args.upload.mimeType ?? null,
    contentHash: args.contentHash,
    documentAssetId: args.documentAssetId ?? null,
    managedObjectId: args.managedObjectId ?? null,
    memberId: args.memberId ?? null,
    storagePath: args.upload.storagePath,
    accessPolicySnapshot: buildDocumentUploadAccessPolicySnapshot(args),
    primitiveReleaseId: buildAcceleratorPrimitiveRelease({ runtimeFamily: "accelerator" }).releaseId,
    inputHash: buildDocumentUploadTemporalInputHash(args),
    actorId: args.actorId,
  };
}

async function persistAcceleratorDocumentUploadSourceEvent(
  args: StartAcceleratorDocumentUploadTemporalWorkflowArgs,
  input: AcceleratorDocumentIngestionTemporalInput,
) {
  const { error } = await args.db.from("accelerator_source_events").upsert({
    source_event_id: input.sourceEventId,
    tenant_id: args.tenantId,
    portal_id: args.portalId,
    source_kind: "document_upload",
    source_connector_id: args.sourceConnectorId ?? "founder_document_upload",
    source_connector_version: "2026-05-16.1",
    external_id: args.documentAssetId ?? args.upload.storagePath,
    occurred_at: args.updatedAt,
    accepted_at: args.updatedAt,
    payload_hash: input.inputHash,
    idempotency_key: input.sourceEventId,
    raw_payload_ref: `storage:${args.upload.storagePath}`,
    normalized_payload: {
      schema: "accelerator.document_upload.source_event",
      version: 1,
      fileRef: args.fileRef,
      processingFileRef: args.processingFileRef,
      durablePayloadRef: `storage:${args.upload.storagePath}`,
      storagePath: args.upload.storagePath,
      fileName: args.upload.fileName,
      contentType: args.upload.mimeType ?? null,
      contentHash: args.contentHash,
      documentAssetId: args.documentAssetId ?? null,
      managedObjectId: args.managedObjectId ?? null,
      memberId: args.memberId ?? null,
      resourceLabel: args.resource.label,
      portalGroup: args.resource.portalGroup ?? null,
      accessPolicySnapshot: buildDocumentUploadAccessPolicySnapshot(args),
    },
  });

  if (error) {
    throw new AcceleratorDocumentUploadTemporalStartError(
      `Document uploaded, but its source event could not be recorded: ${readErrorMessage(error)}`,
      { cause: error },
    );
  }
}

function buildDocumentUploadSourceEventId(args: StartAcceleratorDocumentUploadTemporalWorkflowArgs) {
  return `document-upload:${hashAcceleratorPrimitiveValue({
    contentHash: args.contentHash,
    documentAssetId: args.documentAssetId ?? null,
    managedObjectId: args.managedObjectId ?? null,
    memberId: args.memberId ?? null,
    portalId: args.portalId,
  }).slice(0, 32)}`;
}

function buildDocumentUploadTemporalInputHash(args: StartAcceleratorDocumentUploadTemporalWorkflowArgs) {
  return hashAcceleratorPrimitiveValue({
    contentHash: args.contentHash,
    documentAssetId: args.documentAssetId ?? null,
    managedObjectId: args.managedObjectId ?? null,
    memberId: args.memberId ?? null,
  });
}

function buildDocumentUploadAccessPolicySnapshot(args: StartAcceleratorDocumentUploadTemporalWorkflowArgs) {
  return {
    schema: "coarray.document_context.access_policy_snapshot",
    version: 1,
    scope: args.managedObjectId ? "managed_object" : args.memberId ? "member" : "portal",
    managedObjectId: args.managedObjectId ?? null,
    memberId: args.memberId ?? null,
  };
}

function readErrorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : "unknown database error";
}
