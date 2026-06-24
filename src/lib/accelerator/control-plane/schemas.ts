import { z } from "zod";
import { AcceleratorPlatformOperationPrimitiveSchemas } from "./platform-operation-schemas";

const ScopeSchema = z.object({
  tenantId: z.string().min(1),
  portalId: z.string().min(1),
  releaseId: z.string().min(1),
});

const MetadataSchema = z.record(z.string(), z.unknown());

const ReleaseGraphNodeSchema = z.object({
  nodeId: z.string().min(1),
  nodeType: z.string().min(1),
  ref: z.string().min(1),
  version: z.string().min(1),
  metadata: MetadataSchema.default({}),
});

const RequestBlockSchema = z.object({
  blockId: z.string().min(1),
  blockType: z.enum(["question", "upload", "embedded_request", "acknowledgement"]),
  prompt: z.string().min(1),
  required: z.boolean(),
  evidenceKey: z.string().nullable().default(null),
});

const RequestChannelSchema = z.enum(["email", "portal_notification", "slack", "discord", "webhook"]);
const DocumentLayerFieldValueSchema = z.object({
  fieldPath: z.string().min(1),
  value: z.unknown(),
  displayValue: z.string().min(1).nullable().default(null),
  confidence: z.number().min(0).max(1).nullable().default(null),
  sourceDocumentId: z.string().min(1).nullable().default(null),
  sourceLabel: z.string().min(1).nullable().default(null),
});

export const AcceleratorControlPlanePrimitiveSchemas = {
  ...AcceleratorPlatformOperationPrimitiveSchemas,
  "accelerator.release.bind_graph.input": ScopeSchema.extend({
    releaseGraphId: z.string().min(1).optional(),
    graphHash: z.string().min(1),
    manifestHash: z.string().min(1),
    nodes: z.array(ReleaseGraphNodeSchema).min(1),
    compatibility: MetadataSchema.default({}),
  }),
  "accelerator.release.bind_graph.output": ScopeSchema.extend({
    releaseGraphId: z.string().min(1),
    graphHash: z.string().min(1),
    manifestHash: z.string().min(1),
    nodeCount: z.number().int().nonnegative(),
    boundAt: z.string().min(1),
  }),
  "accelerator.projection.materialize_outbox.input": ScopeSchema.extend({
    outboxBatchId: z.string().min(1).nullable().optional(),
    limit: z.number().int().positive().max(500).optional(),
  }),
  "accelerator.projection.materialize_outbox.output": ScopeSchema.extend({
    materializedCount: z.number().int().nonnegative(),
    projectionIds: z.array(z.string()),
    transitionIds: z.array(z.string()),
    freshnessAt: z.string().min(1),
  }),
  "accelerator.snapshot.read_runtime.input": ScopeSchema.extend({
    redactionMode: z.enum(["redacted", "full"]).default("redacted"),
  }),
  "accelerator.snapshot.read_runtime.output": ScopeSchema.extend({
    objectCount: z.number().int().nonnegative(),
    sourceEventCount: z.number().int().nonnegative(),
    projectionCount: z.number().int().nonnegative(),
    transitionCount: z.number().int().nonnegative(),
  }),
  "accelerator.lineage.read_timeline.input": ScopeSchema.extend({
    objectId: z.string().min(1).nullable().optional(),
    requestId: z.string().min(1).nullable().optional(),
    since: z.string().min(1).nullable().optional(),
    until: z.string().min(1).nullable().optional(),
    redactionMode: z.enum(["redacted", "full"]).default("redacted"),
  }),
  "accelerator.lineage.read_timeline.output": ScopeSchema.extend({
    eventCount: z.number().int().nonnegative(),
    events: z.array(z.object({
      eventId: z.string().min(1),
      occurredAt: z.string().min(1),
      source: z.string().min(1),
      parentLatch: z.string().nullable(),
      childLatch: z.string().nullable(),
      releaseId: z.string().min(1),
      actorId: z.string().nullable(),
      summary: z.string().min(1),
    })),
  }),
  "accelerator.request.create.input": ScopeSchema.extend({
    objectId: z.string().min(1),
    requesterId: z.string().nullable().default(null),
    ownerId: z.string().nullable().default(null),
    dueAt: z.string().nullable().default(null),
    blocks: z.array(RequestBlockSchema).min(1),
    policy: MetadataSchema.default({}),
  }),
  "accelerator.request.create.output": ScopeSchema.extend({
    requestId: z.string().min(1),
    status: z.literal("created"),
    blockCount: z.number().int().positive(),
    createdAt: z.string().min(1),
  }),
  "accelerator.request.dispatch.input": ScopeSchema.extend({
    requestId: z.string().min(1),
    channel: RequestChannelSchema,
    recipient: z.string().min(1),
    scheduledAt: z.string().nullable().default(null),
  }),
  "accelerator.request.dispatch.output": ScopeSchema.extend({
    requestId: z.string().min(1),
    dispatchId: z.string().min(1),
    status: z.enum(["queued", "sent"]),
    channel: RequestChannelSchema,
    dispatchedAt: z.string().nullable(),
  }),
  "accelerator.request.capture_response.input": ScopeSchema.extend({
    requestId: z.string().min(1),
    responseId: z.string().min(1).optional(),
    sourceKind: z.enum(["portal_form", "portal_upload", "webhook", "message", "manual"]),
    respondentId: z.string().nullable().default(null),
    payload: MetadataSchema,
    rawPayloadRef: z.string().nullable().default(null),
  }),
  "accelerator.request.capture_response.output": ScopeSchema.extend({
    requestId: z.string().min(1),
    responseId: z.string().min(1),
    sourceEventId: z.string().min(1),
    capturedAt: z.string().min(1),
  }),
  "accelerator.request.evaluate_completion.input": ScopeSchema.extend({
    requestId: z.string().min(1),
    freshnessAt: z.string().nullable().default(null),
    policy: MetadataSchema.default({}),
  }),
  "accelerator.request.evaluate_completion.output": ScopeSchema.extend({
    requestId: z.string().min(1),
    status: z.enum(["partially_completed", "completed", "stale", "operator_review_required"]),
    missingBlockIds: z.array(z.string()),
    staleEvidenceKeys: z.array(z.string()),
    nextAction: z.enum(["none", "nudge", "operator_review"]),
    evaluatedAt: z.string().min(1),
  }),
  "accelerator.ingest.document_form_prefill.input": ScopeSchema.extend({
    documentId: z.string().min(1).nullable().default(null),
    requestId: z.string().min(1).nullable().default(null),
    personId: z.string().min(1).nullable().default(null),
    fileRef: z.string().min(1).nullable().default(null),
    storagePath: z.string().min(1).nullable().default(null),
    fileName: z.string().min(1),
    contentType: z.string().min(1).nullable().default(null),
    documentTypeHint: z.string().min(1).nullable().default(null),
    uploadedVia: z.enum(["client", "operator", "system"]).default("client"),
    extractionPolicy: z.object({
      mode: z.enum(["extract_only", "extract_and_prefill", "prefill_from_existing"]).default("extract_and_prefill"),
      targetFormIds: z.array(z.string().min(1)).default([]),
      fieldPaths: z.array(z.string().min(1)).default([]),
    }).default({
      fieldPaths: [],
      mode: "extract_and_prefill",
      targetFormIds: [],
    }),
  }),
  "accelerator.ingest.document_form_prefill.output": ScopeSchema.extend({
    documentId: z.string().min(1),
    requestId: z.string().min(1).nullable(),
    status: z.enum(["ready", "needs_review", "unsupported", "failed"]),
    fieldValueCount: z.number().int().nonnegative(),
    prefillSuggestionCount: z.number().int().nonnegative(),
    extractedFields: z.array(DocumentLayerFieldValueSchema),
    reviewState: z.enum(["unreviewed", "client_confirmed", "operator_confirmed"]).default("unreviewed"),
    processedAt: z.string().min(1),
  }),
} as const;

export function getAcceleratorControlPlaneZodSchema(schemaName: string) {
  return AcceleratorControlPlanePrimitiveSchemas[
    schemaName as keyof typeof AcceleratorControlPlanePrimitiveSchemas
  ] ?? null;
}
