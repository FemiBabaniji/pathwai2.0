import { z } from "zod";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

export const ACCELERATOR_SOURCE_EVENT_SCHEMA = "accelerator.source_event";
export const ACCELERATOR_SOURCE_EVENT_VERSION = 1;
export const ACCELERATOR_SOURCE_CONNECTOR_REGISTRY_VERSION = 1;

export const ACCELERATOR_SOURCE_KINDS = [
  "airtable",
  "tally",
  "portal_upload",
  "document_workspace",
  "discord",
  "message",
  "manual",
  "portal_form",
  "portal_activity",
  "webhook",
  "csv",
  "mcp_import",
] as const;

export type AcceleratorSourceKind = typeof ACCELERATOR_SOURCE_KINDS[number];

export const ACCELERATOR_SOURCE_PAYLOAD_STORAGE_POLICIES = [
  "hash_ref_only",
  "redacted_summary",
  "coarray_managed_copy",
] as const;

export type AcceleratorSourcePayloadStoragePolicy = typeof ACCELERATOR_SOURCE_PAYLOAD_STORAGE_POLICIES[number];

export type AcceleratorExternalAuthorityRef = {
  externalSystemId: string;
  externalObjectId: string;
  objectClass?: string | null;
  sourceVersion?: string | null;
  authorityRuleSetId?: string | null;
  signature?: string | null;
};

export type AcceleratorSourceConnector = {
  connectorId: string;
  sourceKind: AcceleratorSourceKind;
  displayName: string;
  version: string;
  idempotencyKeys: readonly string[];
  normalizedEnvelopeSchema: string;
  authMode: "service" | "actor" | "signed_webhook" | "manual_operator";
};

export type AcceleratorSourceEvent = {
  schema: typeof ACCELERATOR_SOURCE_EVENT_SCHEMA;
  version: typeof ACCELERATOR_SOURCE_EVENT_VERSION;
  sourceEventId: string;
  sourceKind: AcceleratorSourceKind;
  sourceConnectorId: string;
  sourceConnectorVersion: string;
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  externalId: string | null;
  externalAuthorityRef?: AcceleratorExternalAuthorityRef | null;
  occurredAt: string;
  acceptedAt: string;
  payloadHash: string;
  customerRawPayloadHash?: string | null;
  idempotencyKey: string;
  rawPayloadRef: string | null;
  customerRawPayloadRef?: string | null;
  payloadStoragePolicy?: AcceleratorSourcePayloadStoragePolicy;
  redactedPayloadPreview?: Record<string, unknown> | null;
  normalizedPayload: Record<string, unknown>;
};

export type AcceleratorSourceEventStore = {
  recordSourceEvent: (event: AcceleratorSourceEvent) => Promise<void> | void;
  readSourceEvent?: (sourceEventId: string) => Promise<AcceleratorSourceEvent | null> | AcceleratorSourceEvent | null;
};

export const AcceleratorSourceKindSchema = z.enum(ACCELERATOR_SOURCE_KINDS);
export const AcceleratorSourcePayloadStoragePolicySchema = z.enum(ACCELERATOR_SOURCE_PAYLOAD_STORAGE_POLICIES);

export const AcceleratorExternalAuthorityRefSchema = z.object({
  externalSystemId: z.string().min(1),
  externalObjectId: z.string().min(1),
  objectClass: z.string().nullable().optional(),
  sourceVersion: z.string().nullable().optional(),
  authorityRuleSetId: z.string().nullable().optional(),
  signature: z.string().nullable().optional(),
});

export const AcceleratorNormalizedPayloadEnvelopeSchema = z.object({
  schema: z.literal("accelerator.source.normalized_payload"),
  version: z.literal(1),
  sourceKind: AcceleratorSourceKindSchema,
  sourceConnectorId: z.string().min(1),
  sourceConnectorVersion: z.string().min(1),
  payload: z.record(z.string(), z.unknown()),
});

export const AcceleratorSourceEventSchema = z.object({
  schema: z.literal(ACCELERATOR_SOURCE_EVENT_SCHEMA),
  version: z.literal(ACCELERATOR_SOURCE_EVENT_VERSION),
  sourceEventId: z.string().min(1),
  sourceKind: AcceleratorSourceKindSchema,
  sourceConnectorId: z.string().min(1),
  sourceConnectorVersion: z.string().min(1),
  tenantId: z.string().min(1),
  portalId: z.string().nullable(),
  dataPlaneId: z.string().nullable().optional(),
  runtimeScopeId: z.string().nullable().optional(),
  externalId: z.string().nullable(),
  externalAuthorityRef: AcceleratorExternalAuthorityRefSchema.nullable().optional(),
  occurredAt: z.string().min(1),
  acceptedAt: z.string().min(1),
  payloadHash: z.string().min(32),
  customerRawPayloadHash: z.string().min(32).nullable().optional(),
  idempotencyKey: z.string().min(1),
  rawPayloadRef: z.string().nullable(),
  customerRawPayloadRef: z.string().nullable().optional(),
  payloadStoragePolicy: AcceleratorSourcePayloadStoragePolicySchema.optional(),
  redactedPayloadPreview: z.record(z.string(), z.unknown()).nullable().optional(),
  normalizedPayload: z.record(z.string(), z.unknown()),
});

export const ACCELERATOR_SOURCE_CONNECTORS: readonly AcceleratorSourceConnector[] = [{
  connectorId: "source_connector.airtable",
  sourceKind: "airtable",
  displayName: "Airtable",
  version: "2026-05-16.1",
  idempotencyKeys: ["tenantId", "baseId", "tableId", "recordId", "payloadHash"],
  normalizedEnvelopeSchema: "accelerator.source.airtable.normalized_payload",
  authMode: "service",
}, {
  connectorId: "source_connector.tally",
  sourceKind: "tally",
  displayName: "Tally",
  version: "2026-05-16.1",
  idempotencyKeys: ["tenantId", "formId", "responseId", "payloadHash"],
  normalizedEnvelopeSchema: "accelerator.source.tally.normalized_payload",
  authMode: "signed_webhook",
}, {
  connectorId: "source_connector.portal_upload",
  sourceKind: "portal_upload",
  displayName: "Portal upload",
  version: "2026-05-16.1",
  idempotencyKeys: ["tenantId", "portalId", "documentId", "payloadHash"],
  normalizedEnvelopeSchema: "accelerator.source.portal_upload.normalized_payload",
  authMode: "actor",
}, {
  connectorId: "source_connector.document_workspace",
  sourceKind: "document_workspace",
  displayName: "Document workspace",
  version: "2026-05-16.1",
  idempotencyKeys: ["tenantId", "portalId", "documentId", "contentHash"],
  normalizedEnvelopeSchema: "accelerator.source.document_workspace.normalized_payload",
  authMode: "service",
}, {
  connectorId: "source_connector.discord",
  sourceKind: "discord",
  displayName: "Discord",
  version: "2026-05-16.1",
  idempotencyKeys: ["tenantId", "guildId", "messageId", "payloadHash"],
  normalizedEnvelopeSchema: "accelerator.source.discord.normalized_payload",
  authMode: "service",
}, {
  connectorId: "source_connector.message",
  sourceKind: "message",
  displayName: "Message",
  version: "2026-05-16.1",
  idempotencyKeys: ["tenantId", "portalId", "messageId", "payloadHash"],
  normalizedEnvelopeSchema: "accelerator.source.message.normalized_payload",
  authMode: "service",
}, {
  connectorId: "source_connector.manual",
  sourceKind: "manual",
  displayName: "Manual operator",
  version: "2026-05-16.1",
  idempotencyKeys: ["tenantId", "operatorId", "payloadHash"],
  normalizedEnvelopeSchema: "accelerator.source.manual.normalized_payload",
  authMode: "manual_operator",
}, {
  connectorId: "source_connector.portal_form",
  sourceKind: "portal_form",
  displayName: "Portal form",
  version: "2026-05-16.1",
  idempotencyKeys: ["tenantId", "portalId", "formId", "submissionId", "payloadHash"],
  normalizedEnvelopeSchema: "accelerator.source.portal_form.normalized_payload",
  authMode: "actor",
}, {
  connectorId: "source_connector.portal_activity",
  sourceKind: "portal_activity",
  displayName: "Portal activity",
  version: "2026-05-16.1",
  idempotencyKeys: ["tenantId", "portalId", "actorId", "activityId", "payloadHash"],
  normalizedEnvelopeSchema: "accelerator.source.portal_activity.normalized_payload",
  authMode: "actor",
}, {
  connectorId: "source_connector.webhook",
  sourceKind: "webhook",
  displayName: "Webhook",
  version: "2026-05-16.1",
  idempotencyKeys: ["tenantId", "webhookId", "externalEventId", "payloadHash"],
  normalizedEnvelopeSchema: "accelerator.source.webhook.normalized_payload",
  authMode: "signed_webhook",
}, {
  connectorId: "source_connector.csv",
  sourceKind: "csv",
  displayName: "CSV import",
  version: "2026-05-16.1",
  idempotencyKeys: ["tenantId", "importId", "rowNumber", "payloadHash"],
  normalizedEnvelopeSchema: "accelerator.source.csv.normalized_payload",
  authMode: "manual_operator",
}, {
  connectorId: "source_connector.mcp_import",
  sourceKind: "mcp_import",
  displayName: "MCP import",
  version: "2026-05-16.1",
  idempotencyKeys: ["tenantId", "mcpServerId", "resourceUri", "payloadHash"],
  normalizedEnvelopeSchema: "accelerator.source.mcp_import.normalized_payload",
  authMode: "service",
}];

export function listAcceleratorSourceConnectors() {
  return [...ACCELERATOR_SOURCE_CONNECTORS];
}

export function getAcceleratorSourceConnector(sourceKind: AcceleratorSourceKind) {
  return ACCELERATOR_SOURCE_CONNECTORS.find((connector) => connector.sourceKind === sourceKind) ?? null;
}

export function buildAcceleratorSourceEvent(args: {
  sourceKind: AcceleratorSourceKind;
  tenantId: string;
  portalId?: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  externalId?: string | null;
  externalAuthorityRef?: AcceleratorExternalAuthorityRef | null;
  occurredAt?: string | null;
  acceptedAt?: string | null;
  rawPayloadRef?: string | null;
  customerRawPayloadRef?: string | null;
  customerRawPayloadHash?: string | null;
  payloadStoragePolicy?: AcceleratorSourcePayloadStoragePolicy | null;
  redactedPayloadPreview?: Record<string, unknown> | null;
  normalizedPayload?: Record<string, unknown> | null;
  sourceEventId?: string | null;
}): AcceleratorSourceEvent {
  const connector = getAcceleratorSourceConnector(args.sourceKind);
  if (!connector) throw new Error(`Unknown accelerator source connector: ${args.sourceKind}`);

  const acceptedAt = args.acceptedAt ?? new Date().toISOString();
  const normalizedPayload = args.normalizedPayload ?? {};
  const customerRawPayloadRef = args.customerRawPayloadRef ?? args.rawPayloadRef ?? null;
  const payloadStoragePolicy = args.payloadStoragePolicy ?? "coarray_managed_copy";
  const payloadHash = hashAcceleratorPrimitiveValue({
    sourceKind: args.sourceKind,
    externalId: args.externalId ?? null,
    externalAuthorityRef: args.externalAuthorityRef ?? null,
    rawPayloadRef: args.rawPayloadRef ?? null,
    customerRawPayloadRef,
    payloadStoragePolicy,
    redactedPayloadPreview: args.redactedPayloadPreview ?? null,
    normalizedPayload,
  });
  const idempotencyKey = buildAcceleratorSourceEventIdempotencyKey({
    tenantId: args.tenantId,
    portalId: args.portalId ?? null,
    dataPlaneId: args.dataPlaneId ?? null,
    runtimeScopeId: args.runtimeScopeId ?? null,
    sourceKind: args.sourceKind,
    externalId: args.externalId ?? null,
    payloadHash,
    connectorVersion: connector.version,
  });

  return AcceleratorSourceEventSchema.parse({
    schema: ACCELERATOR_SOURCE_EVENT_SCHEMA,
    version: ACCELERATOR_SOURCE_EVENT_VERSION,
    sourceEventId: args.sourceEventId ?? `source_event_${idempotencyKey.slice(0, 32)}`,
    sourceKind: args.sourceKind,
    sourceConnectorId: connector.connectorId,
    sourceConnectorVersion: connector.version,
    tenantId: args.tenantId,
    portalId: args.portalId ?? null,
    dataPlaneId: args.dataPlaneId ?? null,
    runtimeScopeId: args.runtimeScopeId ?? null,
    externalId: args.externalId ?? null,
    externalAuthorityRef: args.externalAuthorityRef ?? null,
    occurredAt: args.occurredAt ?? acceptedAt,
    acceptedAt,
    payloadHash,
    customerRawPayloadHash: args.customerRawPayloadHash ?? null,
    idempotencyKey,
    rawPayloadRef: args.rawPayloadRef ?? null,
    customerRawPayloadRef,
    payloadStoragePolicy,
    redactedPayloadPreview: args.redactedPayloadPreview ?? null,
    normalizedPayload,
  });
}

export function buildAcceleratorSourceEventIdempotencyKey(args: {
  tenantId: string;
  portalId: string | null;
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
  sourceKind: AcceleratorSourceKind;
  externalId: string | null;
  payloadHash: string;
  connectorVersion: string;
}) {
  return hashAcceleratorPrimitiveValue(args);
}

export async function persistAcceleratorSourceEvent(
  store: AcceleratorSourceEventStore,
  event: AcceleratorSourceEvent,
) {
  await store.recordSourceEvent(event);
  return event;
}
