import {
  buildAcceleratorPortalObjectCandidate,
  buildAcceleratorSourceEvent,
  persistAcceleratorSourceEvent,
  type AcceleratorPortalObject,
  type AcceleratorPortalObjectClass,
  type AcceleratorSourceEvent,
  type AcceleratorSourceEventStore,
  type AcceleratorSourceKind,
} from "@/lib/accelerator/object-system";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

export const ACCELERATOR_PORTAL_SOURCE_MAPPING_SCHEMA = "accelerator.portal_source_mapping";
export const ACCELERATOR_PORTAL_SOURCE_MAPPING_VERSION = 1;

export type PortalSourceFieldMapping = {
  parentInstanceId?: string;
  parentWidgetId?: string;
  questionBlockIdentity?: string;
  questionContractHash?: string;
  questionCopyKey?: string;
  questionSurface?: "compact" | "sidebar" | "workspace";
  sourceField: string;
  objectField: string;
  required: boolean;
  identity: boolean;
};

export type PortalSourceMapping = {
  schema: typeof ACCELERATOR_PORTAL_SOURCE_MAPPING_SCHEMA;
  version: typeof ACCELERATOR_PORTAL_SOURCE_MAPPING_VERSION;
  mappingId: string;
  tenantId: string;
  portalId: string | null;
  sourceKind: AcceleratorSourceKind;
  objectClass: AcceleratorPortalObjectClass;
  fieldMappings: readonly PortalSourceFieldMapping[];
  mappingScope: string | null;
  requireSourceEventBeforeObjectWrite: true;
};

export type MappedPortalObjectResult = {
  sourceEvent: AcceleratorSourceEvent;
  object: AcceleratorPortalObject;
  mappedFields: Record<string, unknown>;
};

export function buildPortalSourceMapping(args: {
  tenantId: string;
  portalId?: string | null;
  sourceKind: AcceleratorSourceKind;
  objectClass: AcceleratorPortalObjectClass;
  fieldMappings?: readonly PortalSourceFieldMapping[];
  mappingScope?: string | null;
}): PortalSourceMapping {
  const fieldMappings = args.fieldMappings ?? defaultFieldMappings(args.sourceKind);
  const mappingHash = hashAcceleratorPrimitiveValue({
    tenantId: args.tenantId,
    portalId: args.portalId ?? null,
    sourceKind: args.sourceKind,
    objectClass: args.objectClass,
    fieldMappings,
    mappingScope: args.mappingScope ?? null,
  });

  return {
    schema: ACCELERATOR_PORTAL_SOURCE_MAPPING_SCHEMA,
    version: ACCELERATOR_PORTAL_SOURCE_MAPPING_VERSION,
    mappingId: `portal_source_mapping_${mappingHash.slice(0, 24)}`,
    tenantId: args.tenantId,
    portalId: args.portalId ?? null,
    sourceKind: args.sourceKind,
    objectClass: args.objectClass,
    fieldMappings,
    mappingScope: args.mappingScope ?? null,
    requireSourceEventBeforeObjectWrite: true,
  };
}

export async function instantiateMappedPortalObject(args: {
  mapping: PortalSourceMapping;
  payload: Record<string, unknown>;
  externalId?: string | null;
  sourceEventStore: AcceleratorSourceEventStore;
  acceptedAt?: string | null;
}): Promise<MappedPortalObjectResult> {
  const mappedFields = mapPortalSourceFields(args.mapping, args.payload);
  const sourceEvent = buildAcceleratorSourceEvent({
    sourceKind: args.mapping.sourceKind,
    tenantId: args.mapping.tenantId,
    portalId: args.mapping.portalId,
    externalId: args.externalId ?? readExternalId(args.payload),
    acceptedAt: args.acceptedAt ?? null,
    normalizedPayload: mappedFields,
  });

  await persistAcceleratorSourceEvent(args.sourceEventStore, sourceEvent);

  return {
    sourceEvent,
    object: buildAcceleratorPortalObjectCandidate({
      sourceEvent,
      objectClass: args.mapping.objectClass,
      canonicalFields: mappedFields,
    }),
    mappedFields,
  };
}

export function mapPortalSourceFields(
  mapping: PortalSourceMapping,
  payload: Record<string, unknown>,
) {
  return mapping.fieldMappings.reduce<Record<string, unknown>>((mapped, field) => {
    const value = payload[field.sourceField];
    if (field.required && (value === null || typeof value === "undefined" || value === "")) {
      throw new Error(`Required source field ${field.sourceField} is missing.`);
    }
    if (typeof value !== "undefined") mapped[field.objectField] = value;
    return mapped;
  }, {});
}

export function hashPortalSourceMappings(mappings: readonly PortalSourceMapping[]) {
  return hashAcceleratorPrimitiveValue(mappings);
}

function defaultFieldMappings(sourceKind: AcceleratorSourceKind): PortalSourceFieldMapping[] {
  const idField = sourceKind === "airtable" ? "recordId" : "externalId";
  return [
    { sourceField: idField, objectField: sourceKind === "airtable" ? "airtableRecordId" : "externalWebhookId", required: false, identity: true },
    { sourceField: "email", objectField: "email", required: true, identity: true },
    { sourceField: "domain", objectField: "domain", required: false, identity: true },
    { sourceField: "name", objectField: "name", required: false, identity: false },
    { sourceField: "company", objectField: "company", required: false, identity: false },
  ];
}

function readExternalId(payload: Record<string, unknown>) {
  const externalId = payload.recordId ?? payload.responseId ?? payload.externalId;
  return typeof externalId === "string" ? externalId : null;
}
