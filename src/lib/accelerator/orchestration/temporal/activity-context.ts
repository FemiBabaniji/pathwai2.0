import { Context } from "@temporalio/activity";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type { AcceleratorDocumentIngestionTemporalInput } from "./contracts";

export type AcceleratorTemporalSecurityContext = {
  tenantId: string;
  portalId: string;
  actorId: string;
  actorClass: "worker";
  sourceEventId: string;
  primitiveReleaseId: string;
  requestedSurface: "worker";
  accessPolicyVersion: string;
  relationshipModelVersion: string;
};

export type AcceleratorTemporalLoadedResourceContext = AcceleratorDocumentIngestionTemporalInput & {
  schema: "accelerator.temporal.loaded_resource_context";
  version: 1;
  workflowId: string;
  workflowRunId: string | null;
  workflowRunRecordId: string;
  activityAttempt: number;
  authoritative: boolean;
  tenantStatus: string | null;
  tenantSlug: string | null;
  portalSlug: string | null;
  sourcePayloadHash: string | null;
  securityContext: AcceleratorTemporalSecurityContext;
  workerActor: {
    actorId: string;
    actorClass: "worker";
    requestedSurface: "worker";
  };
};

export type AcceleratorTemporalContextMode = {
  allowInputOnlyContext?: boolean;
};

export async function loadResourceThroughPrimitiveDbContext(args: {
  db: SupabaseClient | null;
  input: AcceleratorDocumentIngestionTemporalInput;
  mode?: AcceleratorTemporalContextMode;
}) {
  assertDocumentWorkflowInput(args.input);
  const info = readActivityInfo();
  const workflowId = info?.workflowExecution.workflowId ?? buildFallbackWorkflowId(args.input);
  const workflowRunId = info?.workflowExecution.runId ?? null;

  if (!args.db) {
    if (!args.mode?.allowInputOnlyContext) {
      throw new Error("Document ingestion Temporal activity requires a service-role DB context.");
    }
    return buildLoadedContext({ input: args.input, workflowId, workflowRunId, authoritative: null });
  }

  const authoritative = await readAuthoritativeContext(args.db, args.input);
  return buildLoadedContext({ input: args.input, workflowId, workflowRunId, authoritative });
}

export function buildDeterministicTemporalRecordUuid(value: unknown) {
  const hex = hashAcceleratorPrimitiveValue(value).replace(/[^a-f0-9]/gi, "").padEnd(32, "0").slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function heartbeatTemporalActivity(details: Record<string, unknown>) {
  try {
    Context.current().heartbeat(details);
  } catch {
    // Unit tests and direct smoke calls run outside a Temporal Activity context.
  }
}

function buildLoadedContext(args: {
  input: AcceleratorDocumentIngestionTemporalInput;
  workflowId: string;
  workflowRunId: string | null;
  authoritative: AuthoritativeContext | null;
}) {
  const payload = args.authoritative?.normalizedPayload ?? {};
  const input = {
    ...args.input,
    processingFileRef: args.input.processingFileRef ?? readStringFromRecord(payload, "processingFileRef"),
    label: args.input.label ?? readStringFromRecord(payload, "fileName") ?? readStringFromRecord(payload, "resourceLabel"),
    contentType: args.input.contentType ?? readStringFromRecord(payload, "contentType"),
    contentHash: args.input.contentHash ?? readStringFromRecord(payload, "contentHash"),
    documentAssetId: args.input.documentAssetId ?? readStringFromRecord(payload, "documentAssetId"),
    managedObjectId: args.input.managedObjectId ?? readStringFromRecord(payload, "managedObjectId"),
    memberId: args.input.memberId ?? readStringFromRecord(payload, "memberId"),
    sourceDocumentId: args.input.sourceDocumentId ?? readStringFromRecord(payload, "sourceDocumentId"),
    storagePath: args.input.storagePath ?? readStringFromRecord(payload, "storagePath"),
    accessPolicySnapshot: args.input.accessPolicySnapshot ?? readRecordFromRecord(payload, "accessPolicySnapshot"),
  };
  const workerActor = {
    actorId: input.actorId ?? "accelerator-temporal-worker",
    actorClass: "worker" as const,
    requestedSurface: "worker" as const,
  };

  return {
    schema: "accelerator.temporal.loaded_resource_context",
    version: 1,
    ...input,
    workflowId: args.workflowId,
    workflowRunId: args.workflowRunId,
    workflowRunRecordId: buildDeterministicTemporalRecordUuid({
      kind: "accelerator_temporal_workflow_run",
      workflowId: args.workflowId,
    }),
    activityAttempt: readActivityInfo()?.attempt ?? 1,
    authoritative: Boolean(args.authoritative),
    tenantStatus: args.authoritative?.tenantStatus ?? null,
    tenantSlug: args.authoritative?.tenantSlug ?? null,
    portalSlug: args.authoritative?.portalSlug ?? null,
    sourcePayloadHash: args.authoritative?.sourcePayloadHash ?? null,
    securityContext: {
      tenantId: input.tenantId,
      portalId: input.portalId,
      actorId: workerActor.actorId,
      actorClass: "worker",
      sourceEventId: input.sourceEventId,
      primitiveReleaseId: input.primitiveReleaseId,
      requestedSurface: "worker",
      accessPolicyVersion: "accelerator.policy.2026-05-16",
      relationshipModelVersion: "accelerator.relationships.2026-05-16",
    },
    workerActor,
  } satisfies AcceleratorTemporalLoadedResourceContext;
}

type AuthoritativeContext = {
  normalizedPayload: Record<string, unknown> | null;
  tenantStatus: string | null;
  tenantSlug: string | null;
  portalSlug: string | null;
  sourcePayloadHash: string | null;
};

async function readAuthoritativeContext(
  db: SupabaseClient,
  input: AcceleratorDocumentIngestionTemporalInput,
): Promise<AuthoritativeContext> {
  const tenant = await readRequiredRow(db
    .from("tenants")
    .select("id,slug,status")
    .eq("id", input.tenantId)
    .maybeSingle(), "tenant", input.tenantId);
  const portal = await readRequiredRow(db
    .from("engagements")
    .select("id,tenant_id,slug,name")
    .eq("id", input.portalId)
    .eq("tenant_id", input.tenantId)
    .maybeSingle(), "portal", input.portalId);
  const sourceEvent = await readRequiredRow(db
    .from("accelerator_source_events")
    .select("source_event_id,tenant_id,portal_id,payload_hash,normalized_payload")
    .eq("source_event_id", input.sourceEventId)
    .eq("tenant_id", input.tenantId)
    .eq("portal_id", input.portalId)
    .maybeSingle(), "source event", input.sourceEventId);

  return {
    normalizedPayload: readRecordField(sourceEvent, "normalized_payload"),
    tenantStatus: readStringField(tenant, "status"),
    tenantSlug: readStringField(tenant, "slug"),
    portalSlug: readStringField(portal, "slug"),
    sourcePayloadHash: readStringField(sourceEvent, "payload_hash"),
  };
}

async function readRequiredRow(
  query: PromiseLike<{ data?: unknown; error?: unknown }>,
  label: string,
  id: string,
) {
  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to reload authoritative ${label} for Temporal activity: ${readErrorMessage(error)}`);
  }
  if (!data) {
    throw new Error(`Temporal document ingestion cannot run without authoritative ${label}: ${id}`);
  }
  return data;
}

function readRecordField(row: unknown, field: string) {
  if (!row || typeof row !== "object" || !(field in row)) return null;
  const value = (row as Record<string, unknown>)[field];
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readStringField(row: unknown, field: string) {
  if (!row || typeof row !== "object" || !(field in row)) return null;
  const value = (row as Record<string, unknown>)[field];
  return typeof value === "string" ? value : null;
}

function readStringFromRecord(row: Record<string, unknown>, field: string) {
  const value = row[field];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecordFromRecord(row: Record<string, unknown>, field: string) {
  const value = row[field];
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function assertDocumentWorkflowInput(input: AcceleratorDocumentIngestionTemporalInput) {
  const requiredKeys: Array<keyof AcceleratorDocumentIngestionTemporalInput> = [
    "tenantId",
    "portalId",
    "sourceEventId",
    "entityId",
    "fileRef",
    "primitiveReleaseId",
    "inputHash",
  ];
  const missing = requiredKeys
    .filter((key) => typeof input[key] !== "string" || input[key].trim().length === 0);
  if (missing.length > 0) {
    throw new Error(`Document ingestion Temporal activity missing security or scope input: ${missing.join(", ")}`);
  }
}

function readActivityInfo() {
  try {
    return Context.current().info;
  } catch {
    return null;
  }
}

function buildFallbackWorkflowId(input: AcceleratorDocumentIngestionTemporalInput) {
  return `activity-direct:${hashAcceleratorPrimitiveValue(input).slice(0, 24)}`;
}

function readErrorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : "unknown Supabase error";
}
