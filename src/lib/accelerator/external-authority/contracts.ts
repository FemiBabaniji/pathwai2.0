import type {
  AcceleratorExternalAuthorityRef,
  AcceleratorSourceEvent,
  AcceleratorSourcePayloadStoragePolicy,
} from "@/lib/accelerator/object-system";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";

export const ACCELERATOR_EXTERNAL_AUTHORITY_SCHEMA = "accelerator.external_authority";
export const ACCELERATOR_EXTERNAL_AUTHORITY_VERSION = 1;

export type AcceleratorExternalAuthoritySystemKind =
  | "airtable"
  | "hubspot"
  | "salesforce"
  | "drive"
  | "sharepoint"
  | "object_store"
  | "warehouse"
  | "webhook"
  | "custom";

export type AcceleratorExternalObjectBinding = {
  schema: "accelerator.external_object_binding";
  version: 1;
  bindingId: string;
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  externalSystemId: string;
  externalSystemKind: AcceleratorExternalAuthoritySystemKind;
  externalObjectId: string;
  objectId: string;
  objectClass: string;
  sourceEventId: string;
  authorityRef: AcceleratorExternalAuthorityRef;
  fieldAuthorityRuleSetId: string;
  conflictPolicy: "external_wins" | "manual_review" | "coarray_can_write_with_ack";
  writebackPolicy: "proposal_required" | "auto_dispatch_allowed" | "writeback_blocked";
  lastSeenSourceEventId: string;
  lastSeenPayloadHash: string;
  boundAt: string;
};

export type AcceleratorExternalFieldAuthorityRule = {
  schema: "accelerator.external_field_authority_rule";
  version: 1;
  ruleId: string;
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  externalSystemId: string;
  objectClass: string;
  fieldPath: string;
  authority: "external_system" | "coarray_derived_cache" | "operator_review";
  sourcePriority: readonly string[];
  writebackAllowed: boolean;
  createdAt: string;
};

export type AcceleratorSourcePayloadRef = {
  schema: "accelerator.source_payload_ref";
  version: 1;
  payloadRefId: string;
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  sourceEventId: string;
  externalSystemId: string;
  externalObjectId: string;
  storagePolicy: AcceleratorSourcePayloadStoragePolicy;
  payloadHash: string;
  customerRawPayloadRef: string;
  redactedPayloadPreview: Record<string, unknown> | null;
  recordedAt: string;
};

export type AcceleratorExternalAuthorityStore = {
  recordExternalObjectBinding: (binding: AcceleratorExternalObjectBinding) => Promise<void> | void;
  listExternalObjectBindings: (scope: {
    tenantId: string;
    dataPlaneId?: string | null;
    runtimeScopeId?: string | null;
  }) => Promise<readonly AcceleratorExternalObjectBinding[]> | readonly AcceleratorExternalObjectBinding[];
  recordFieldAuthorityRule: (rule: AcceleratorExternalFieldAuthorityRule) => Promise<void> | void;
  listFieldAuthorityRules: (scope: {
    tenantId: string;
    dataPlaneId?: string | null;
    runtimeScopeId?: string | null;
  }) => Promise<readonly AcceleratorExternalFieldAuthorityRule[]> | readonly AcceleratorExternalFieldAuthorityRule[];
  recordSourcePayloadRef: (ref: AcceleratorSourcePayloadRef) => Promise<void> | void;
  listSourcePayloadRefs: (scope: {
    tenantId: string;
    dataPlaneId?: string | null;
    runtimeScopeId?: string | null;
  }) => Promise<readonly AcceleratorSourcePayloadRef[]> | readonly AcceleratorSourcePayloadRef[];
};

const SYSTEM_CANONICAL_PATCH_FIELDS = new Set([
  "sourceEventId",
  "externalObjectId",
  "externalAuthorityRef",
]);

export function assertHashRefOnlySourceEventBoundary(event: AcceleratorSourceEvent) {
  if (event.payloadStoragePolicy !== "hash_ref_only") return;
  if (!event.customerRawPayloadRef) {
    throw new Error("hash_ref_only source events require a customer raw payload ref.");
  }
  if (!event.externalAuthorityRef) {
    throw new Error("hash_ref_only source events require an external authority ref.");
  }
  const disallowedKeys = findDisallowedHashRefOnlyPayloadKeys(event.normalizedPayload);
  if (disallowedKeys.length > 0) {
    throw new Error(`hash_ref_only source events cannot store raw/canonical payload keys: ${disallowedKeys.join(", ")}`);
  }
}

export function assertExternalFieldAuthorityForCanonicalPatch(args: {
  rules: readonly AcceleratorExternalFieldAuthorityRule[];
  sourceEvent: AcceleratorSourceEvent;
  objectClass: string;
  patch: Record<string, unknown>;
}) {
  const authorityRef = args.sourceEvent.externalAuthorityRef;
  if (!authorityRef || args.rules.length === 0) return;
  for (const fieldPath of Object.keys(args.patch)) {
    if (SYSTEM_CANONICAL_PATCH_FIELDS.has(fieldPath)) continue;
    const rule = findFieldAuthorityRule(args.rules, {
      externalSystemId: authorityRef.externalSystemId,
      objectClass: args.objectClass,
      fieldPath,
    });
    if (!rule) {
      throw new Error(`External field ${fieldPath} has no authority rule for ${args.objectClass}.`);
    }
    if (rule.authority === "operator_review") {
      throw new Error(`External field ${fieldPath} requires operator review before object patching.`);
    }
    if (rule.authority === "coarray_derived_cache") {
      throw new Error(`External field ${fieldPath} is owned by CoArray derived cache and cannot be patched from the external source.`);
    }
  }
}

export function assertWritebackPatchAllowedByFieldAuthority(args: {
  rules: readonly AcceleratorExternalFieldAuthorityRule[];
  targetSystemId: string;
  objectClass?: string | null;
  proposedPatch: Record<string, unknown>;
}) {
  if (args.rules.length === 0) {
    throw new Error("External writeback proposals require loaded field authority rules.");
  }
  for (const fieldPath of Object.keys(args.proposedPatch)) {
    const rule = findFieldAuthorityRule(args.rules, {
      externalSystemId: args.targetSystemId,
      objectClass: args.objectClass ?? null,
      fieldPath,
    });
    if (!rule) {
      throw new Error(`Writeback field ${fieldPath} has no field authority rule.`);
    }
    if (!rule.writebackAllowed) {
      throw new Error(`Writeback field ${fieldPath} is blocked by field authority.`);
    }
  }
}

export function assertCoarrayDerivedPatchAllowedByFieldAuthority(args: {
  rules: readonly AcceleratorExternalFieldAuthorityRule[];
  targetSystemId: string;
  objectClass: string;
  patch: Record<string, unknown>;
}) {
  if (args.rules.length === 0) return;
  for (const fieldPath of Object.keys(args.patch)) {
    if (SYSTEM_CANONICAL_PATCH_FIELDS.has(fieldPath)) continue;
    const rule = findFieldAuthorityRule(args.rules, {
      externalSystemId: args.targetSystemId,
      objectClass: args.objectClass,
      fieldPath,
    });
    if (!rule) {
      throw new Error(`CoArray patch field ${fieldPath} has no field authority rule.`);
    }
    if (rule.authority !== "coarray_derived_cache") {
      throw new Error(`CoArray patch field ${fieldPath} is not owned by the derived cache.`);
    }
  }
}

export function buildExternalObjectBinding(args: {
  sourceEvent: AcceleratorSourceEvent;
  objectId: string;
  objectClass: string;
  externalSystemKind: AcceleratorExternalAuthoritySystemKind;
  fieldAuthorityRuleSetId: string;
  conflictPolicy?: AcceleratorExternalObjectBinding["conflictPolicy"];
  writebackPolicy?: AcceleratorExternalObjectBinding["writebackPolicy"];
  boundAt?: string | null;
}): AcceleratorExternalObjectBinding {
  assertHashRefOnlySourceEventBoundary(args.sourceEvent);
  const authorityRef = args.sourceEvent.externalAuthorityRef;
  if (!authorityRef) throw new Error("External object binding requires a source-event external authority ref.");
  if (!args.sourceEvent.dataPlaneId || !args.sourceEvent.runtimeScopeId) {
    throw new Error("External object binding requires dataPlaneId and runtimeScopeId.");
  }
  const boundAt = args.boundAt ?? new Date().toISOString();
  const bindingId = `external_object_binding_${hashAcceleratorPrimitiveValue({
    tenantId: args.sourceEvent.tenantId,
    dataPlaneId: args.sourceEvent.dataPlaneId,
    runtimeScopeId: args.sourceEvent.runtimeScopeId,
    externalSystemId: authorityRef.externalSystemId,
    externalObjectId: authorityRef.externalObjectId,
    objectId: args.objectId,
  }).slice(0, 32)}`;

  return {
    schema: "accelerator.external_object_binding",
    version: 1,
    bindingId,
    tenantId: args.sourceEvent.tenantId,
    dataPlaneId: args.sourceEvent.dataPlaneId,
    runtimeScopeId: args.sourceEvent.runtimeScopeId,
    externalSystemId: authorityRef.externalSystemId,
    externalSystemKind: args.externalSystemKind,
    externalObjectId: authorityRef.externalObjectId,
    objectId: args.objectId,
    objectClass: args.objectClass,
    sourceEventId: args.sourceEvent.sourceEventId,
    authorityRef,
    fieldAuthorityRuleSetId: args.fieldAuthorityRuleSetId,
    conflictPolicy: args.conflictPolicy ?? "external_wins",
    writebackPolicy: args.writebackPolicy ?? "proposal_required",
    lastSeenSourceEventId: args.sourceEvent.sourceEventId,
    lastSeenPayloadHash: args.sourceEvent.payloadHash,
    boundAt,
  };
}

export function buildSourcePayloadRef(args: {
  sourceEvent: AcceleratorSourceEvent;
  recordedAt?: string | null;
}): AcceleratorSourcePayloadRef {
  assertHashRefOnlySourceEventBoundary(args.sourceEvent);
  if (!args.sourceEvent.dataPlaneId || !args.sourceEvent.runtimeScopeId || !args.sourceEvent.externalAuthorityRef) {
    throw new Error("Source payload refs require data plane, runtime scope, and external authority.");
  }
  if (!args.sourceEvent.customerRawPayloadRef) {
    throw new Error("Source payload refs require customer raw payload refs.");
  }
  return {
    schema: "accelerator.source_payload_ref",
    version: 1,
    payloadRefId: `source_payload_ref_${hashAcceleratorPrimitiveValue({
      sourceEventId: args.sourceEvent.sourceEventId,
      payloadHash: args.sourceEvent.payloadHash,
      customerRawPayloadRef: args.sourceEvent.customerRawPayloadRef,
    }).slice(0, 32)}`,
    tenantId: args.sourceEvent.tenantId,
    dataPlaneId: args.sourceEvent.dataPlaneId,
    runtimeScopeId: args.sourceEvent.runtimeScopeId,
    sourceEventId: args.sourceEvent.sourceEventId,
    externalSystemId: args.sourceEvent.externalAuthorityRef.externalSystemId,
    externalObjectId: args.sourceEvent.externalAuthorityRef.externalObjectId,
    storagePolicy: args.sourceEvent.payloadStoragePolicy ?? "hash_ref_only",
    payloadHash: args.sourceEvent.customerRawPayloadHash ?? args.sourceEvent.payloadHash,
    customerRawPayloadRef: args.sourceEvent.customerRawPayloadRef,
    redactedPayloadPreview: args.sourceEvent.redactedPayloadPreview ?? null,
    recordedAt: args.recordedAt ?? new Date().toISOString(),
  };
}

export function createInMemoryExternalAuthorityStore(): AcceleratorExternalAuthorityStore {
  const bindings = new Map<string, AcceleratorExternalObjectBinding>();
  const rules = new Map<string, AcceleratorExternalFieldAuthorityRule>();
  const payloadRefs = new Map<string, AcceleratorSourcePayloadRef>();

  return {
    recordExternalObjectBinding: (binding) => {
      bindings.set(binding.bindingId, binding);
    },
    listExternalObjectBindings: (scope) => [...bindings.values()].filter((binding) => matchesScope(binding, scope)),
    recordFieldAuthorityRule: (rule) => {
      rules.set(rule.ruleId, rule);
    },
    listFieldAuthorityRules: (scope) => [...rules.values()].filter((rule) => matchesScope(rule, scope)),
    recordSourcePayloadRef: (ref) => {
      payloadRefs.set(ref.payloadRefId, ref);
    },
    listSourcePayloadRefs: (scope) => [...payloadRefs.values()].filter((ref) => matchesScope(ref, scope)),
  };
}

function findDisallowedHashRefOnlyPayloadKeys(payload: Record<string, unknown>) {
  const allowedMinimizedKeys = new Set([
    "emailHash",
    "domainHash",
    "mipadHonoreeId",
    "eventSlug",
    "speakerProfileId",
    "nominationId",
    "sponsorClientId",
    "portalParticipantId",
    "documentContentHash",
    "questionnaireResponseId",
    "externalWebhookId",
  ]);
  const disallowed = new Set([
    "rawPayload",
    "raw_payload",
    "canonicalRecord",
    "canonical_record",
    "fullRecord",
    "full_record",
    "documentText",
    "document_text",
    "fileBytes",
    "file_bytes",
    "body",
    "html",
    "transcript",
  ]);
  const failures: string[] = [];
  for (const [key, value] of Object.entries(payload)) {
    if (disallowed.has(key) || !allowedMinimizedKeys.has(key)) {
      failures.push(key);
      continue;
    }
    if (typeof value === "string" && value.length > 512) {
      failures.push(`${key}:too_large`);
      continue;
    }
    if (value !== null && typeof value === "object") {
      failures.push(`${key}:nested_payload`);
    }
  }
  return failures;
}

function findFieldAuthorityRule(
  rules: readonly AcceleratorExternalFieldAuthorityRule[],
  matcher: {
    externalSystemId: string;
    objectClass: string | null;
    fieldPath: string;
  },
) {
  return rules.find((rule) => (
    rule.externalSystemId === matcher.externalSystemId
    && (!matcher.objectClass || rule.objectClass === matcher.objectClass)
    && rule.fieldPath === matcher.fieldPath
  )) ?? null;
}

function matchesScope(
  value: { tenantId: string; dataPlaneId?: string | null; runtimeScopeId?: string | null },
  scope: { tenantId: string; dataPlaneId?: string | null; runtimeScopeId?: string | null },
) {
  return value.tenantId === scope.tenantId
    && (scope.dataPlaneId === undefined || value.dataPlaneId === scope.dataPlaneId)
    && (scope.runtimeScopeId === undefined || value.runtimeScopeId === scope.runtimeScopeId);
}
